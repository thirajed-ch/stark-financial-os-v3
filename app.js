(() => {
'use strict';
const KEY='stark_financial_os_v3_core';
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const monthNow=()=>today().slice(0,7);
const money=n=>'฿'+(Number(n)||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const uid=()=>crypto.randomUUID?.()||`tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const blank=()=>({schemaVersion:3,transactions:[],budgets:{},assets:[],updatedAt:new Date().toISOString()});
let state;
try{state=JSON.parse(localStorage.getItem(KEY))||blank();if(state.schemaVersion!==3)state=blank()}catch{state=blank()}
let selectedMonth=monthNow();
function save(){state.updatedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{toast('บันทึกไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม');return false}}
function toast(s){const e=$('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2400)}
function actual(t){return (t.status||'ACTUAL')==='ACTUAL'}
function inMonth(t,m=selectedMonth){return t.date?.slice(0,7)===m}
function txs(m=selectedMonth){return state.transactions.filter(t=>inMonth(t,m))}
function sum(list,fn){return list.filter(fn).reduce((s,t)=>s+Number(t.amount||0),0)}
function expense(t){return t.type==='expense'}
function cashExpense(t){return expense(t)&&t.method!=='card'}
function cardExpense(t){return expense(t)&&t.method==='card'}
function totals(m=selectedMonth){
 const list=txs(m).filter(actual);
 const income=sum(list,t=>t.type==='income'),cash=sum(list,cashExpense),card=sum(list,cardExpense),payment=sum(list,t=>t.type==='payment'),saving=sum(list,t=>t.type==='saving');
 return {income,cash,card,payment,saving,expense:cash+card,net:income-cash-payment-saving};
}
function budgets(m=selectedMonth){return state.budgets[m]||{cash:[],card:[]}}
function budgetSum(method,m=selectedMonth){return budgets(m)[method].reduce((s,b)=>s+Number(b.amount||0),0)}
function categoryActual(method,name,m=selectedMonth){return sum(txs(m).filter(actual),t=>expense(t)&&t.category===name&&(method==='card'?t.method==='card':t.method!=='card'))}
function render(){
 const t=totals();$('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;
 $('monthLabel').textContent=new Date(selectedMonth+'-01T00:00:00').toLocaleDateString('th-TH',{month:'long',year:'numeric'});
 $('netFlow').textContent=money(t.net);$('heroFoot').textContent=`รายรับ ${money(t.income)} · เงินสด/บัญชี ${money(t.cash)} · ชำระบัตร ${money(t.payment)} · ออม/ลงทุน ${money(t.saving)}`;
 $('incomeTotal').textContent=money(t.income);$('expenseTotal').textContent=money(t.expense);$('cashActual').textContent=money(t.cash);$('cardActual').textContent=money(t.card);
 const cb=budgetSum('cash'),kb=budgetSum('card');
 $('cashRemain').textContent=money(cb-t.cash);$('cardRemain').textContent=money(kb-t.card);
 $('cashBar').style.width=(cb?Math.min(100,t.cash/cb*100):0)+'%';$('cardBar').style.width=(kb?Math.min(100,t.card/kb*100):0)+'%';
 $('cashBudgetSummary').textContent=money(cb);$('cardBudgetSummary').textContent=money(kb);$('cashUsedLabel').textContent=money(t.cash);$('cardUsedLabel').textContent=money(t.card);
 $('cashBudgetBar').style.width=(cb?Math.min(100,t.cash/cb*100):0)+'%';$('cardBudgetBar').style.width=(kb?Math.min(100,t.card/kb*100):0)+'%';
 renderCategories('cash');renderCategories('card');renderTransactions();renderRecent();renderAssets();
 $('storageInfo').textContent=`Storage Key: ${KEY} · Schema 3 · อัปเดตล่าสุด ${new Date(state.updatedAt).toLocaleString('th-TH')}`;
}
function renderCategories(method){
 const list=budgets()[method],host=$(method==='cash'?'cashCategories':'cardCategories');
 host.innerHTML=list.map((b,i)=>{const spent=categoryActual(method,b.name),remain=Number(b.amount)-spent,pct=b.amount?Math.min(100,spent/Number(b.amount)*100):0;return `<div class="category-row"><div class="category-top"><div><b>${esc(b.name)}</b><small>ใช้จริง ${money(spent)}</small></div><div class="category-right"><b>${money(remain)}</b><small>${remain<0?'เกินงบ':'คงเหลือ'}</small></div></div><div class="track ${method==='card'?'blue':''}"><i style="width:${pct}%"></i></div><button class="mini-link" data-remove-budget="${method}:${i}">ลบหมวด</button></div>`}).join('')||'<div class="empty">ยังไม่มีงบในช่องทางนี้</div>';
}
function renderTransactions(){
 const q=$('searchInput').value.trim().toLowerCase(),type=$('typeFilter').value,status=$('statusFilter').value;
 const list=[...state.transactions].filter(t=>(!q||`${t.category} ${t.note||''} ${t.amount}`.toLowerCase().includes(q))&&(type==='all'||t.type===type)&&(status==='all'||(t.status||'ACTUAL')===status)).sort((a,b)=>b.date.localeCompare(a.date));
 $('transactionList').innerHTML=list.map(t=>`<article class="tx-row"><div class="tx-symbol ${t.type}">${t.type==='income'?'+':t.type==='expense'?'−':t.type==='payment'?'↘':t.type==='saving'?'↗':'⇄'}</div><div class="tx-main"><b>${esc(t.category)}</b><small>${esc(t.date)} · ${methodLabel(t)} ${t.note?'· '+esc(t.note):''}</small><small class="status ${String(t.status||'ACTUAL').toLowerCase()}">${t.status||'ACTUAL'}</small></div><div class="tx-right"><b>${t.type==='income'?'+':'−'}${money(t.amount)}</b><button class="mini-link" data-edit="${t.id}">แก้ไข</button><button class="mini-link danger-text" data-void="${t.id}">ยกเลิก</button></div></article>`).join('')||'<div class="empty">ไม่พบรายการ</div>';
}
function renderRecent(){
 const list=[...txs()].filter(actual).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
 $('recentList').innerHTML=list.map(t=>`<article class="tx-row"><div class="tx-symbol ${t.type}">${t.type==='income'?'+':'−'}</div><div class="tx-main"><b>${esc(t.category)}</b><small>${esc(t.date)} · ${methodLabel(t)}</small></div><div class="tx-right"><b>${t.type==='income'?'+':'−'}${money(t.amount)}</b></div></article>`).join('')||'<div class="empty">ยังไม่มีรายการในเดือนนี้</div>';
}
function renderAssets(){
 const a=state.assets.filter(x=>x.kind==='asset').reduce((s,x)=>s+Number(x.value),0),d=state.assets.filter(x=>x.kind==='debt').reduce((s,x)=>s+Number(x.value),0);
 $('assetTotal').textContent=money(a);$('debtTotal').textContent=money(d);$('netWorth').textContent=money(a-d);
 $('assetList').innerHTML=state.assets.map(x=>`<article class="tx-row"><div class="tx-symbol ${x.kind}">${x.kind==='asset'?'◫':'−'}</div><div class="tx-main"><b>${esc(x.name)}</b><small>${x.kind==='asset'?'สินทรัพย์':'หนี้สิน'}</small></div><div class="tx-right"><b>${money(x.value)}</b><button class="mini-link danger-text" data-delete-asset="${x.id}">ลบ</button></div></article>`).join('')||'<div class="empty">ยังไม่มีข้อมูลสินทรัพย์</div>';
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function methodLabel(t){if(t.type==='expense')return t.method==='card'?'บัตรเครดิต':t.method==='bank'?'บัญชีธนาคาร':'เงินสด';if(t.type==='payment')return 'ชำระบัตร';if(t.type==='saving')return 'ออม / ลงทุน';if(t.type==='transfer')return 'โอนเงิน';return 'รายรับ'}
function openTx(t){
 $('txForm').reset();$('txId').value=t?.id||'';$('txType').value=t?.type||'expense';$('txAmount').value=t?.amount||'';$('txDate').value=t?.date||today();$('txStatus').value=t?.status||'ACTUAL';$('txCategory').value=t?.category||'';$('txMethod').value=t?.method||'cash';$('txNote').value=t?.note||'';$('dialogTitle').textContent=t?'แก้ไขรายการ':'เพิ่มรายการ';$('txDialog').showModal();syncTxFields();
}
function syncTxFields(){const type=$('txType').value;$('methodWrap').hidden=type!=='expense';$('categoryWrap').hidden=type==='payment';if(type==='payment')$('txCategory').value='ชำระบัตรเครดิต';}
function addBudget(method){$('budgetForm').reset();$('budgetMethod').value=method;$('budgetDialog').showModal()}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`STARK-3.0-Backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('สร้าง Backup แล้ว')}
function validateImport(x){if(!x||x.schemaVersion!==3||!Array.isArray(x.transactions)||!x.budgets||!Array.isArray(x.assets))throw Error('รูปแบบ Backup ไม่ถูกต้องหรือไม่ใช่ STARK 3.0');const ids=new Set();for(const t of x.transactions){if(!t.id||ids.has(t.id)||!Number.isFinite(+t.amount)||+t.amount<=0||!t.date)throw Error('พบรายการที่ไม่ถูกต้องหรือ ID ซ้ำ');ids.add(t.id)}for(const [m,b] of Object.entries(x.budgets)){if(!/^\d{4}-\d{2}$/.test(m)||!Array.isArray(b.cash)||!Array.isArray(b.card))throw Error('ข้อมูลงบประมาณไม่ถูกต้อง')}}
function go(page){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===page));document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.page===page));if(page==='activityPage')renderTransactions();if(page==='assetsPage')renderAssets();window.scrollTo({top:0,behavior:'smooth'})}
$('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;
$('monthPick').addEventListener('change',e=>{selectedMonth=e.target.value||monthNow();render()});
$('budgetMonth').addEventListener('change',e=>{selectedMonth=e.target.value||monthNow();render()});
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
$('addBtn').onclick=$('navAdd').onclick=()=>openTx();
$('closeDialog').onclick=()=>$('txDialog').close();$('closeBudget').onclick=()=>$('budgetDialog').close();$('closeAsset').onclick=()=>$('assetDialog').close();
$('txType').onchange=syncTxFields;
$('txForm').onsubmit=e=>{e.preventDefault();const amount=Number($('txAmount').value);if(!Number.isFinite(amount)||amount<=0)return toast('กรุณากรอกจำนวนเงินให้ถูกต้อง');const id=$('txId').value;const item={id:id||uid(),type:$('txType').value,amount,date:$('txDate').value,status:$('txStatus').value,category:$('txType').value==='payment'?'ชำระบัตรเครดิต':$('txCategory').value.trim(),method:$('txMethod').value,note:$('txNote').value.trim()};if(!item.date||(!item.category&&item.type!=='payment'))return toast('กรุณากรอกข้อมูลให้ครบ');if(id)state.transactions=state.transactions.filter(t=>t.id!==id);state.transactions.push(item);if(save()){ $('txDialog').close();render();toast('บันทึกรายการแล้ว')}};
$('budgetForm').onsubmit=e=>{e.preventDefault();const method=$('budgetMethod').value,name=$('budgetName').value.trim(),amount=Number($('budgetAmount').value);if(!name||!Number.isFinite(amount)||amount<0)return toast('กรุณาตรวจสอบข้อมูลงบ');const b=budgets();if(b[method].some(x=>x.name.toLowerCase()===name.toLowerCase()))return toast('มีหมวดนี้ในช่องทางนี้แล้ว');b[method].push({id:uid(),name,amount});state.budgets[selectedMonth]=b;if(save()){$('budgetDialog').close();render();toast('บันทึกงบแล้ว')}};
$('addCashBudget').onclick=()=>addBudget('cash');$('addCardBudget').onclick=()=>addBudget('card');
$('addAsset').onclick=()=>{$('assetForm').reset();$('assetDialog').showModal()};
$('assetForm').onsubmit=e=>{e.preventDefault();const value=Number($('assetValue').value),name=$('assetName').value.trim();if(!name||!Number.isFinite(value)||value<0)return toast('กรุณาตรวจสอบข้อมูล');state.assets.push({id:uid(),kind:$('assetKind').value,name,value});if(save()){$('assetDialog').close();render();toast('บันทึกแล้ว')}};
$('transactionList').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),voidBtn=e.target.closest('[data-void]');if(edit){const t=state.transactions.find(x=>x.id===edit.dataset.edit);if(t)openTx(t)}if(voidBtn){const t=state.transactions.find(x=>x.id===voidBtn.dataset.void);if(t&&confirm('เปลี่ยนสถานะรายการเป็น VOID?')){t.status='VOID';save();render()}}});
document.body.addEventListener('click',e=>{const r=e.target.closest('[data-remove-budget]');if(r){const [m,i]=r.dataset.removeBudget.split(':');if(confirm('ลบหมวดงบนี้?')){budgets()[m].splice(Number(i),1);save();render()}}const d=e.target.closest('[data-delete-asset]');if(d&&confirm('ลบข้อมูลนี้?')){state.assets=state.assets.filter(x=>x.id!==d.dataset.deleteAsset);save();render()}});
$('searchInput').oninput=renderTransactions;$('typeFilter').onchange=renderTransactions;$('statusFilter').onchange=renderTransactions;
$('exportBtn').onclick=exportData;$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());validateImport(x);if(!confirm('นำเข้า Backup และแทนที่ข้อมูล STARK 3.0 ปัจจุบันหรือไม่?'))return;state=x;if(save()){render();toast('นำเข้าข้อมูลแล้ว')}}catch(err){toast(err.message)}e.target.value=''};
$('resetBtn').onclick=()=>{if(confirm('ล้างข้อมูล STARK 3.0 ทั้งหมดในอุปกรณ์นี้? แนะนำให้ Export Backup ก่อน')){localStorage.removeItem(KEY);state=blank();save();render()}};
$('themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem(KEY+'_theme',document.body.classList.contains('dark')?'dark':'light')};
if(localStorage.getItem(KEY+'_theme')==='dark')document.body.classList.add('dark');
render();
})();