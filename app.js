(() => {
'use strict';
const KEY='stark_financial_os_v3_core';
const $=id=>document.getElementById(id);
const dateToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const monthToday=()=>dateToday().slice(0,7);
const fmt=n=>'฿'+(Number(n)||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const uid=()=>globalThis.crypto?.randomUUID?crypto.randomUUID():`stark-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const MONTHS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const ASSET_TYPES=[
 {id:'cash',label:'เงินสด / เงินฝาก',color:'#20B486'},
 {id:'investment',label:'หุ้น / กองทุน',color:'#6688D8'},
 {id:'gold',label:'ทองคำ',color:'#D7A84B'},
 {id:'property',label:'อสังหาริมทรัพย์',color:'#8B79C9'},
 {id:'insurance',label:'ประกัน / เงินออม',color:'#51A4A0'},
 {id:'vehicle',label:'ยานพาหนะ',color:'#D98572'},
 {id:'other',label:'อื่น ๆ / ยังไม่จัดประเภท',color:'#9AA3AE'}
];
const blank=()=>({schemaVersion:3,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],updatedAt:new Date().toISOString()});
function normalize(s){
 const base=blank();
 return {...base,...s,
  transactions:Array.isArray(s.transactions)?s.transactions:[],
  budgets:s.budgets&&typeof s.budgets==='object'?s.budgets:{},
  assets:Array.isArray(s.assets)?s.assets:[],
  plannedExpenses:Array.isArray(s.plannedExpenses)?s.plannedExpenses:[],
  completedSchedules:Array.isArray(s.completedSchedules)?s.completedSchedules:[]
 };
}
let state=blank(),selectedMonth=monthToday(),pendingScheduleLink=null;
try{
 const raw=localStorage.getItem(KEY);
 if(raw){const parsed=JSON.parse(raw);if(parsed&&parsed.schemaVersion===3&&Array.isArray(parsed.transactions)){state=normalize(parsed)}else{localStorage.setItem(KEY+'_recovery',raw);state=blank()}}
}catch(err){state=blank()}
function save(){state.updatedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){toast('บันทึกไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม กรุณาดาวน์โหลด Backup');return false}}
function toast(s){const el=$('toast');el.textContent=s;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function actual(t){return String(t.status||'ACTUAL').toUpperCase()==='ACTUAL'}
function monthTx(m=selectedMonth){return state.transactions.filter(t=>t.date?.slice(0,7)===m)}
function sum(list,fn){return list.filter(fn).reduce((s,t)=>s+Number(t.amount||0),0)}
function isCashExpense(t){return t.type==='expense'&&t.method!=='card'}
function isCardExpense(t){return t.type==='expense'&&t.method==='card'}
function totals(m=selectedMonth){
 const list=monthTx(m).filter(actual);
 const income=sum(list,t=>t.type==='income'),cash=sum(list,isCashExpense),card=sum(list,isCardExpense),payment=sum(list,t=>t.type==='payment'),saving=sum(list,t=>t.type==='saving');
 return {income,cash,card,payment,saving,expense:cash+card,net:income-cash-payment-saving,transactions:list};
}
function budgets(m=selectedMonth){const b=state.budgets[m]||{};return {cash:Array.isArray(b.cash)?b.cash:[],card:Array.isArray(b.card)?b.card:[]}}
function budgetSum(channel,m=selectedMonth){return budgets(m)[channel].reduce((s,x)=>s+Number(x.amount||0),0)}
function categoryActual(channel,name,m=selectedMonth){return sum(monthTx(m).filter(actual),t=>t.type==='expense'&&t.category===name&&(channel==='card'?t.method==='card':t.method!=='card'))}
function scheduleKey(id,m){return `${id}|${m}`}
function monthEnd(month){const [y,mm]=month.split('-').map(Number);return new Date(y,mm,0).getDate()}
function occurrencesForMonth(month){
 const [year,mon]=month.split('-').map(Number),dayMax=monthEnd(month),out=[];
 for(const p of state.plannedExpenses){
  if(p.status==='cancelled')continue;
  const start=new Date(`${p.date}T12:00:00`);if(Number.isNaN(start.getTime()))continue;
  const end=p.until?new Date(`${p.until}T12:00:00`):null;
  let occDate=null;
  if((p.repeat||'once')==='once'){if(p.date.slice(0,7)===month)occDate=p.date}
  else if(start<=new Date(year,mon,dayMax,23,59,59)){
   if(p.repeat==='monthly'){const dd=Math.min(start.getDate(),dayMax);occDate=`${month}-${String(dd).padStart(2,'0')}`}
   else if(p.repeat==='yearly'&&start.getMonth()===mon-1&&year>=start.getFullYear()){const dd=Math.min(start.getDate(),dayMax);occDate=`${month}-${String(dd).padStart(2,'0')}`}
  }
  if(occDate&&end&&new Date(`${occDate}T12:00:00`)>end)occDate=null;
  if(!occDate)continue;
  const key=scheduleKey(p.id,month);
  if(state.completedSchedules.includes(key))continue;
  out.push({...p,occurrenceDate:occDate,occurrenceMonth:month,key});
 }
 return out.sort((a,b)=>a.occurrenceDate.localeCompare(b.occurrenceDate));
}
function forecast(m=selectedMonth){
 const a=totals(m),scheduled=occurrencesForMonth(m);
 const plannedCash=scheduled.filter(x=>x.method!=='card').reduce((s,x)=>s+Number(x.amount||0),0);
 const plannedCard=scheduled.filter(x=>x.method==='card').reduce((s,x)=>s+Number(x.amount||0),0);
 return {actual:a,scheduled,plannedCash,plannedCard,cash:a.cash+plannedCash,card:a.card+plannedCard,total:a.expense+plannedCash+plannedCard};
}
function setText(id,value){const e=$(id);if(e)e.textContent=value}
function icon(name){
 const paths={
 home:'<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 forecast:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18M7 14h3M7 17h7"/>',
 wealth:'<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/>',
 moon:'<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>'
 };
 return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||''}</svg>`;
}
function go(page){
 document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===page));
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 if(page==='activityPage')renderTransactions();
 if(page==='forecastPage')renderForecast();
 if(page==='wealthPage')renderWealth();
 if(page==='homePage')renderHome();
 window.scrollTo({top:0,behavior:'smooth'});
}
function assetTotals(){
 const assets=state.assets.filter(x=>x.kind==='asset').reduce((s,x)=>s+Number(x.value||0),0);
 const debts=state.assets.filter(x=>x.kind==='debt').reduce((s,x)=>s+Number(x.value||0),0);
 return {assets,debts,net:assets-debts};
}
function distribution(){
 const rows=ASSET_TYPES.map(t=>({...t,value:state.assets.filter(x=>x.kind==='asset'&&(x.category||'other')===t.id).reduce((s,x)=>s+Number(x.value||0),0)})).filter(x=>x.value>0);
 return rows;
}
function donutStyle(rows){
 const total=rows.reduce((s,x)=>s+x.value,0);
 if(!total)return 'conic-gradient(var(--line) 0 100%)';
 let pos=0;const parts=rows.map(r=>{const start=pos;pos+=r.value/total*100;return `${r.color} ${start}% ${pos}%`});
 return `conic-gradient(${parts.join(',')})`;
}
function renderDonut(donutId,legendId,totalId,rows,totalValue){
 const donut=$(donutId);if(donut)donut.style.background=donutStyle(rows);
 if(totalId)setText(totalId,fmt(totalValue));
 const total=rows.reduce((s,x)=>s+x.value,0),legend=$(legendId);
 if(!legend)return;
 legend.innerHTML=rows.map(r=>`<div class="legend-row"><span class="legend-name"><i style="background:${r.color}"></i>${esc(r.label)}</span><b>${total?Math.round(r.value/total*100):0}%</b></div>`).join('')||'<div class="empty compact-empty">ยังไม่มีข้อมูลแยกตามประเภท</div>';
}
function renderTrend(){
 const points=[];
 const [y,m]=selectedMonth.split('-').map(Number);
 for(let i=5;i>=0;i--){
  const d=new Date(y,m-1-i,1),key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,t=totals(key);
  points.push({month:key,label:MONTHS[d.getMonth()],income:t.income,expense:t.expense});
 }
 const max=Math.max(1,...points.flatMap(p=>[p.income,p.expense]));
 $('incomeExpenseChart').innerHTML=points.map(p=>`<div class="trend-col"><div class="trend-bars"><i class="bar-income" style="height:${Math.max(2,p.income/max*100)}%"></i><i class="bar-expense" style="height:${Math.max(2,p.expense/max*100)}%"></i></div><small>${p.label}</small></div>`).join('');
}
function renderExpenseMix(){
 const rows=monthTx().filter(actual).filter(t=>t.type==='expense');
 const total=rows.reduce((s,t)=>s+Number(t.amount||0),0),map=new Map();
 rows.forEach(t=>map.set(t.category,(map.get(t.category)||0)+Number(t.amount||0)));
 const items=[...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
 $('expenseMix').innerHTML=items.map(([name,val],i)=>`<div class="mix-row"><div class="mix-top"><span>${esc(name)}</span><b>${fmt(val)}</b></div><div class="mix-track"><i style="width:${total?val/total*100:0}%;background:${['#20B486','#6688D8','#D7A84B','#8B79C9','#D98572'][i]}"></i></div></div>`).join('')||'<div class="empty compact-empty">ยังไม่มีรายจ่าย ACTUAL ในเดือนนี้</div>';
}
function renderRecent(){
 const items=[...monthTx().filter(actual)].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
 $('recentList').innerHTML=items.map(t=>txRow(t,false)).join('')||'<div class="empty compact-empty">ยังไม่มีรายการในเดือนนี้</div>';
}
function renderHome(){
 const t=totals(),f=forecast(),wealth=assetTotals(),dist=distribution();
 $('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;
 setText('monthLabel',new Date(selectedMonth+'-01T12:00:00').toLocaleDateString('th-TH',{month:'long',year:'numeric'}).toUpperCase());
 setText('netFlow',fmt(t.net));setText('heroFoot',`รายรับ ${fmt(t.income)} · เงินสด/บัญชี ${fmt(t.cash)} · ชำระบัตร ${fmt(t.payment)} · ออม/ลงทุน ${fmt(t.saving)}`);
 setText('incomeTotal',fmt(t.income));setText('expenseTotal',fmt(t.expense));setText('cashActual',fmt(t.cash));setText('cardActual',fmt(t.card));
 renderTrend();renderExpenseMix();
 renderDonut('homeAssetDonut','homeAssetLegend','homeAssetTotal',dist,wealth.assets);
 setText('homeNetWorth',fmt(wealth.net));setText('homeForecastTotal',fmt(f.total));setText('homeForecastCount',`${f.scheduled.length} รายการ`);
 renderRecent();
}
function txRow(t,actions=true){
 const labels={income:'รายรับ',expense:t.method==='card'?'บัตรเครดิต':'เงินสด / บัญชี',payment:'ชำระบัตร',saving:'ออม / ลงทุน',transfer:'โอนเงิน'};
 const signs=t.type==='income'?'+':'−',status=t.status||'ACTUAL';
 return `<article class="tx-row"><div class="tx-symbol ${esc(t.type)}">${t.type==='income'?'+':t.type==='expense'?'−':t.type==='payment'?'↘':t.type==='saving'?'↗':'⇄'}</div><div class="tx-main"><b>${esc(t.category||'รายการ')}</b><small>${esc(t.date)} · ${labels[t.type]||''}${t.note?' · '+esc(t.note):''}</small>${status!=='ACTUAL'?`<small class="status ${status.toLowerCase()}">${status}</small>`:''}</div><div class="tx-right"><b class="${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${signs}${fmt(t.amount)}</b>${actions?`<div class="row-actions"><button class="mini-link" data-edit-tx="${esc(t.id)}">แก้ไข</button><button class="mini-link danger-text" data-void-tx="${esc(t.id)}">${status==='VOID'?'ยกเลิกแล้ว':'VOID'}</button></div>`:''}</div></article>`;
}
function renderTransactions(){
 const q=$('searchInput').value.trim().toLowerCase(),type=$('typeFilter').value,status=$('statusFilter').value;
 const items=[...state.transactions].filter(t=>(!q||`${t.category} ${t.note||''} ${t.amount}`.toLowerCase().includes(q))&&(type==='all'||t.type===type)&&(status==='all'||(t.status||'ACTUAL')===status)).sort((a,b)=>b.date.localeCompare(a.date));
 $('transactionList').innerHTML=items.map(t=>txRow(t,true)).join('')||'<div class="empty">ไม่พบรายการที่ตรงกับเงื่อนไข</div>';
}
function renderBudgetCategories(channel,m,f){
 const list=budgets(m)[channel],host=$(channel==='cash'?'cashCategories':'cardCategories');
 host.innerHTML=list.map((b,i)=>{
  const actualValue=categoryActual(channel,b.name,m),planned=f.scheduled.filter(x=>(channel==='card'?x.method==='card':x.method!=='card')&&x.name===b.name).reduce((s,x)=>s+Number(x.amount||0),0);
  const projected=actualValue+planned,remain=Number(b.amount)-projected,pct=Number(b.amount)>0?Math.min(100,projected/Number(b.amount)*100):0,over=remain<0;
  return `<div class="category-row"><div class="category-top"><div><b>${esc(b.name)}</b><small>Actual ${fmt(actualValue)} · Planned ${fmt(planned)}</small></div><div class="category-right"><b class="${over?'negative':''}">${fmt(Math.abs(remain))}</b><small>${over?'เกินงบ':'คงเหลือ'}</small></div></div><div class="track ${channel==='card'?'blue':''}"><i class="${over?'over':''}" style="width:${pct}%"></i></div><button class="mini-link danger-text" data-remove-budget="${channel}:${i}">ลบหมวดงบ</button></div>`;
 }).join('')||'<div class="empty compact-empty">ยังไม่มีงบในช่องทางนี้</div>';
}
function renderForecast(){
 const m=selectedMonth,f=forecast(m),bCash=budgetSum('cash',m),bCard=budgetSum('card',m),cashGap=bCash-f.cash,cardGap=bCard-f.card;
 $('budgetMonth').value=m;
 setText('forecastTotal',fmt(f.total));setText('forecastCash',fmt(f.cash));setText('forecastCard',fmt(f.card));
 setText('cashBudgetSummary',fmt(bCash));setText('cardBudgetSummary',fmt(bCard));
 setText('cashUsedLabel',fmt(f.cash));setText('cardUsedLabel',fmt(f.card));
 setText('cashGapLabel',`${cashGap<0?'เกินงบ':'คงเหลือ'} ${fmt(Math.abs(cashGap))}`);
 setText('cardGapLabel',`${cardGap<0?'เกินงบ':'คงเหลือ'} ${fmt(Math.abs(cardGap))}`);
 $('cashBudgetBar').style.width=(bCash?Math.min(100,f.cash/bCash*100):0)+'%';$('cashBudgetBar').classList.toggle('over',cashGap<0);
 $('cardBudgetBar').style.width=(bCard?Math.min(100,f.card/bCard*100):0)+'%';$('cardBudgetBar').classList.toggle('over',cardGap<0);
 renderBudgetCategories('cash',m,f);renderBudgetCategories('card',m,f);
 setText('scheduleCount',`${f.scheduled.length} รายการ · รวม ${fmt(f.plannedCash+f.plannedCard)}`);
 $('plannedList').innerHTML=f.scheduled.map(p=>`<article class="planned-row"><div class="plan-date"><b>${Number(p.occurrenceDate.slice(-2))}</b><small>${MONTHS[Number(p.occurrenceDate.slice(5,7))-1]}</small></div><div class="plan-main"><b>${esc(p.name)}</b><small>${p.method==='card'?'Credit Card':p.method==='bank'?'Bank':'Cash'} · ${p.repeat==='monthly'?'ทุกเดือน':p.repeat==='yearly'?'ทุกปี':'ครั้งเดียว'}</small>${p.note?`<small>${esc(p.note)}</small>`:''}</div><div class="plan-value"><b>${fmt(p.amount)}</b><div><button class="mini-link" data-record-plan="${esc(p.id)}" data-occ-month="${esc(m)}">บันทึกจริง</button><button class="mini-link" data-edit-plan="${esc(p.id)}">แก้ไข</button><button class="mini-link danger-text" data-cancel-plan="${esc(p.id)}">ยกเลิก</button></div></div></article>`).join('')||'<div class="empty compact-empty">ไม่มีแผนรายจ่ายคงเหลือในเดือนนี้ · กด “เพิ่มแผน” เพื่อเริ่ม Forecast</div>';
}
function renderWealth(){
 const w=assetTotals(),dist=distribution();
 setText('assetTotal',fmt(w.assets));setText('debtTotal',fmt(w.debts));setText('netWorth',fmt(w.net));setText('assetCount',`${state.assets.length} ITEMS`);
 renderDonut('assetDonut','assetLegend','assetDonutTotal',dist,w.assets);
 $('assetList').innerHTML=state.assets.map(a=>{const cat=ASSET_TYPES.find(x=>x.id===(a.category||'other'))||ASSET_TYPES[6];return `<article class="tx-row"><span class="asset-dot" style="background:${cat.color}"></span><div class="tx-main"><b>${esc(a.name)}</b><small>${a.kind==='debt'?'หนี้สิน':cat.label}</small></div><div class="tx-right"><b class="${a.kind==='debt'?'negative':''}">${fmt(a.value)}</b><div class="row-actions"><button class="mini-link" data-edit-asset="${esc(a.id)}">แก้ไข</button><button class="mini-link danger-text" data-delete-asset="${esc(a.id)}">ลบ</button></div></div></article>`}).join('')||'<div class="empty compact-empty">ยังไม่มีข้อมูลสินทรัพย์ · กดเพิ่มข้อมูลเพื่อเริ่มต้น</div>';
}
function renderSettings(){setText('storageInfo',`Storage Key: ${KEY} · Schema 3 · ${state.transactions.length} ธุรกรรม · ${state.plannedExpenses.length} แผนรายจ่าย · ${state.assets.length} สินทรัพย์/หนี้สิน`)}
function renderAll(){renderHome();renderTransactions();renderForecast();renderWealth();renderSettings()}

function syncTxFields(){const type=$('txType').value;$('methodWrap').hidden=type!=='expense';$('categoryWrap').hidden=type==='payment';if(type==='payment')$('txCategory').value='ชำระบัตรเครดิต'}
function openTx(t=null,link=null){
 $('txForm').reset();pendingScheduleLink=link;
 $('txId').value=t?.id||'';$('txType').value=t?.type||'expense';$('txAmount').value=t?.amount??link?.amount??'';$('txDate').value=t?.date||link?.date||dateToday();$('txStatus').value=t?.status||'ACTUAL';$('txCategory').value=t?.category||link?.name||'';$('txMethod').value=t?.method||link?.method||'cash';$('txNote').value=t?.note||link?.note||'';
 $('dialogTitle').textContent=t?'แก้ไขรายการ':'เพิ่มรายการ';syncTxFields();$('txDialog').showModal();
}
function openBudget(channel){$('budgetForm').reset();$('budgetMethod').value=channel;$('budgetDialog').showModal()}
function openPlan(p=null){$('planForm').reset();$('planId').value=p?.id||'';$('planDialogTitle').textContent=p?'แก้ไขแผนรายจ่าย':'เพิ่มแผนรายจ่าย';$('planName').value=p?.name||'';$('planAmount').value=p?.amount??'';$('planDate').value=p?.date||`${selectedMonth}-01`;$('planMethod').value=p?.method||'cash';$('planRepeat').value=p?.repeat||'once';$('planUntil').value=p?.until||'';$('planNote').value=p?.note||'';$('planUntilWrap').hidden=$('planRepeat').value==='once';$('planDialog').showModal()}
function openAsset(a=null){$('assetForm').reset();$('assetId').value=a?.id||'';$('assetDialogTitle').textContent=a?'แก้ไขข้อมูล':'เพิ่มสินทรัพย์ / หนี้สิน';$('assetKind').value=a?.kind||'asset';$('assetCategory').value=a?.category||'other';$('assetName').value=a?.name||'';$('assetValue').value=a?.value??'';$('assetDialog').showModal()}
function validateImport(x){
 if(!x||x.schemaVersion!==3||!Array.isArray(x.transactions)||!x.budgets||typeof x.budgets!=='object'||!Array.isArray(x.assets))throw Error('รูปแบบ Backup ไม่ถูกต้องหรือไม่ใช่ STARK V3');
 const ids=new Set();for(const t of x.transactions){if(!t.id||ids.has(t.id)||!Number.isFinite(+t.amount)||+t.amount<=0||!t.date)throw Error('พบธุรกรรมที่ไม่ถูกต้องหรือ ID ซ้ำ');ids.add(t.id)}
 if(x.plannedExpenses!==undefined&&!Array.isArray(x.plannedExpenses))throw Error('รูปแบบแผนรายจ่ายไม่ถูกต้อง');
 if(x.completedSchedules!==undefined&&!Array.isArray(x.completedSchedules))throw Error('ข้อมูลสถานะ Forecast ไม่ถูกต้อง');
}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`STARK-3.1-Backup-${dateToday()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('สร้าง Backup แล้ว')}
function formatMonthShort(m){return MONTHS[Number(m.slice(5,7))-1]+' '+m.slice(2,4)}
function initIcons(){
 $('navHomeIcon').innerHTML=icon('home');$('navActivityIcon').innerHTML=icon('list');$('navAddIcon').innerHTML=icon('plus');$('navForecastIcon').innerHTML=icon('forecast');$('navWealthIcon').innerHTML=icon('wealth');$('themeIcon').innerHTML=icon(document.body.classList.contains('dark')?'sun':'moon');
}
function close(id){$(id).close()}
function plannedDateForMonth(p,m){const day=Math.min(Number(p.date.slice(-2)),monthEnd(m));return `${m}-${String(day).padStart(2,'0')}`}
function init(){
 initIcons();
 $('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;
 document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
 document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
 $('monthPick').onchange=e=>{selectedMonth=e.target.value||monthToday();renderAll()};
 $('budgetMonth').onchange=e=>{selectedMonth=e.target.value||monthToday();renderAll()};
 $('addBtn').onclick=$('navAdd').onclick=()=>openTx();
 $('closeDialog').onclick=()=>$('txDialog').close();$('closeBudget').onclick=()=>$('budgetDialog').close();$('closePlan').onclick=()=>$('planDialog').close();$('closeAsset').onclick=()=>$('assetDialog').close();
 $('txType').onchange=syncTxFields;
 $('txForm').onsubmit=e=>{
  e.preventDefault();const amount=Number($('txAmount').value),date=$('txDate').value,id=$('txId').value;
  if(!Number.isFinite(amount)||amount<=0||!date)return toast('กรุณาตรวจสอบจำนวนเงินและวันที่');
  const type=$('txType').value,category=type==='payment'?'ชำระบัตรเครดิต':$('txCategory').value.trim();
  if(!category)return toast('กรุณากรอกหมวดหมู่');
  const previous=id?state.transactions.find(x=>x.id===id):null;
  const item={id:id||uid(),type,amount,date,status:$('txStatus').value,category,method:type==='expense'?$('txMethod').value:'cash',note:$('txNote').value.trim()};
  if(pendingScheduleLink&&item.status==='ACTUAL'){
   item.scheduleId=pendingScheduleLink.id;item.scheduleMonth=pendingScheduleLink.month;
   state.completedSchedules=[...new Set(state.completedSchedules.concat(scheduleKey(pendingScheduleLink.id,pendingScheduleLink.month)))];
  } else if(previous?.scheduleId&&previous?.scheduleMonth){
   item.scheduleId=previous.scheduleId;item.scheduleMonth=item.status==='ACTUAL'?date.slice(0,7):previous.scheduleMonth;
   state.completedSchedules=state.completedSchedules.filter(x=>x!==scheduleKey(previous.scheduleId,previous.scheduleMonth));
   if(item.status==='ACTUAL')state.completedSchedules=[...new Set(state.completedSchedules.concat(scheduleKey(item.scheduleId,item.scheduleMonth)))];
  }
  if(id){const at=state.transactions.findIndex(x=>x.id===id);if(at>=0)state.transactions[at]=item;else state.transactions.push(item)}else state.transactions.push(item);
  if(save()){$('txDialog').close();pendingScheduleLink=null;renderAll();toast(id?'แก้ไขรายการแล้ว':'บันทึกรายการแล้ว')}
 };
 $('budgetForm').onsubmit=e=>{e.preventDefault();const ch=$('budgetMethod').value,name=$('budgetName').value.trim(),amount=Number($('budgetAmount').value);if(!name||!Number.isFinite(amount)||amount<0)return toast('กรุณาตรวจสอบข้อมูลงบ');const b=budgets();if(b[ch].some(x=>x.name.toLowerCase()===name.toLowerCase()))return toast('มีหมวดนี้ในช่องทางนี้แล้ว');b[ch].push({id:uid(),name,amount});state.budgets[selectedMonth]=b;if(save()){$('budgetDialog').close();renderAll();toast('บันทึกงบแล้ว')}};
 $('planRepeat').onchange=()=>$('planUntilWrap').hidden=$('planRepeat').value==='once';
 $('planForm').onsubmit=e=>{e.preventDefault();const id=$('planId').value,name=$('planName').value.trim(),amount=Number($('planAmount').value),date=$('planDate').value,repeat=$('planRepeat').value;if(!name||!Number.isFinite(amount)||amount<=0||!date)return toast('กรุณาตรวจสอบแผนรายจ่าย');const p={id:id||uid(),name,amount,date,method:$('planMethod').value,repeat,until:$('planUntil').value,note:$('planNote').value.trim(),status:'active'};if(id){const i=state.plannedExpenses.findIndex(x=>x.id===id);if(i>=0)state.plannedExpenses[i]=p}else state.plannedExpenses.push(p);if(save()){$('planDialog').close();renderAll();toast('บันทึกแผนรายจ่ายแล้ว')}};
 $('assetForm').onsubmit=e=>{e.preventDefault();const id=$('assetId').value,kind=$('assetKind').value,category=$('assetCategory').value,name=$('assetName').value.trim(),value=Number($('assetValue').value);if(!name||!Number.isFinite(value)||value<0)return toast('กรุณาตรวจสอบข้อมูลสินทรัพย์');const item={id:id||uid(),kind,category,name,value};if(id){const i=state.assets.findIndex(x=>x.id===id);if(i>=0)state.assets[i]=item}else state.assets.push(item);if(save()){$('assetDialog').close();renderAll();toast('บันทึกข้อมูลแล้ว')}};
 $('transactionList').addEventListener('click',e=>{
  const edit=e.target.closest('[data-edit-tx]'),voidBtn=e.target.closest('[data-void-tx]');
  if(edit){const t=state.transactions.find(x=>x.id===edit.dataset.editTx);if(t)openTx(t)}
  if(voidBtn){const t=state.transactions.find(x=>x.id===voidBtn.dataset.voidTx);if(t&&confirm('เปลี่ยนสถานะรายการเป็น VOID? รายการจะยังอยู่ในประวัติ')){t.status='VOID';if(t.scheduleId&&t.scheduleMonth)state.completedSchedules=state.completedSchedules.filter(x=>x!==scheduleKey(t.scheduleId,t.scheduleMonth));save();renderAll()}}
 });
 $('plannedList').addEventListener('click',e=>{
  const rec=e.target.closest('[data-record-plan]'),edit=e.target.closest('[data-edit-plan]'),cancel=e.target.closest('[data-cancel-plan]');
  if(rec){const p=state.plannedExpenses.find(x=>x.id===rec.dataset.recordPlan);if(p)openTx(null,{...p,date:p.repeat==='once'?p.date:plannedDateForMonth(p,rec.dataset.occMonth),month:rec.dataset.occMonth})}
  if(edit){const p=state.plannedExpenses.find(x=>x.id===edit.dataset.editPlan);if(p)openPlan(p)}
  if(cancel){const p=state.plannedExpenses.find(x=>x.id===cancel.dataset.cancelPlan);if(p&&confirm('ยกเลิกแผนนี้หรือไม่?')){p.status='cancelled';save();renderAll()}}
 });
 $('cashCategories').addEventListener('click',removeBudgetHandler);$('cardCategories').addEventListener('click',removeBudgetHandler);
 function removeBudgetHandler(e){const b=e.target.closest('[data-remove-budget]');if(!b)return;const [channel,index]=b.dataset.removeBudget.split(':');if(confirm('ลบหมวดงบนี้หรือไม่?')){budgets()[channel].splice(Number(index),1);save();renderAll()}}
 $('assetList').addEventListener('click',e=>{
  const edit=e.target.closest('[data-edit-asset]'),del=e.target.closest('[data-delete-asset]');
  if(edit){const a=state.assets.find(x=>x.id===edit.dataset.editAsset);if(a)openAsset(a)}
  if(del&&confirm('ลบข้อมูลสินทรัพย์นี้หรือไม่?')){state.assets=state.assets.filter(x=>x.id!==del.dataset.deleteAsset);save();renderAll()}
 });
 $('addCashBudget').onclick=()=>openBudget('cash');$('addCardBudget').onclick=()=>openBudget('card');$('addPlannedExpense').onclick=()=>openPlan();$('addAsset').onclick=()=>openAsset();
 $('searchInput').oninput=renderTransactions;$('typeFilter').onchange=renderTransactions;$('statusFilter').onchange=renderTransactions;
 $('exportBtn').onclick=exportData;
 $('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const x=JSON.parse(await file.text());validateImport(x);if(!confirm('นำเข้า Backup และแทนที่ข้อมูล STARK V3 ปัจจุบันหรือไม่? แนะนำให้ Export ก่อน'))return;state=normalize(x);if(save()){renderAll();toast('นำเข้าข้อมูลแล้ว')}}catch(err){toast(err.message)}e.target.value=''};
 $('resetBtn').onclick=()=>{if(confirm('ล้างข้อมูล STARK V3 ทั้งหมดในอุปกรณ์นี้? แนะนำ Export Backup ก่อน')){const backup=localStorage.getItem(KEY);if(backup)localStorage.setItem(KEY+'_pre_reset_'+Date.now(),backup);state=blank();save();renderAll()}};
 $('themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem(KEY+'_theme',document.body.classList.contains('dark')?'dark':'light');$('themeIcon').innerHTML=icon(document.body.classList.contains('dark')?'sun':'moon')};
 if(localStorage.getItem(KEY+'_theme')==='dark')document.body.classList.add('dark');
 initIcons();renderAll();
}
function plannedDateForMonth(p,m){const day=Math.min(Number(p.date.slice(-2)),monthEnd(m));return `${m}-${String(day).padStart(2,'0')}`}
init();
})();