(() => {
'use strict';

// STARK 3.1.2 — complete Planned totals and channel-separated end-of-month forecast.
const KEY = 'stark_financial_os_v3_core';
const SCHEMA = 5;
const $ = id => document.getElementById(id);
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const monthToday = () => today().slice(0,7);
const money = n => '฿' + (Number(n)||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const uid = () => globalThis.crypto?.randomUUID ? crypto.randomUUID() : `stark-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const MONTHS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const ASSET_TYPES = [
  {id:'cash',label:'เงินสด / เงินฝาก',icon:'🏦'},
  {id:'investment',label:'หุ้น / กองทุน',icon:'📈'},
  {id:'gold',label:'ทองคำ',icon:'🥇'},
  {id:'property',label:'อสังหาริมทรัพย์',icon:'🏠'},
  {id:'insurance',label:'ประกัน / เงินออม',icon:'🛡️'},
  {id:'vehicle',label:'ยานพาหนะ',icon:'🚗'},
  {id:'other',label:'อื่น ๆ',icon:'📦'}
];
const DEFAULT_TEMPLATES = [
  ['ค่าใช้จ่ายประจำวัน','🍜',0,0],['Shopping','🛍️',0,0],['ที่อยู่อาศัย','🏠',0,0],
  ['ค่าน้ำ / ค่าไฟ','💡',0,0],['Internet','📶',0,0],['ช่วยเหลือครอบครัว','❤️',0,0],
  ['เดินทาง','🚆',0,0],['Fitness','🏋️',0,0],['ท่องเที่ยว','✈️',0,0],['สุขภาพ','🩺',0,0],['อื่น ๆ','📦',0,0]
];
const blankState = () => ({
  schemaVersion:SCHEMA, transactions:[], budgets:{}, assets:[], plannedExpenses:[], completedSchedules:[],
  budgetTemplates:[], monthlyBudgets:{}, savingsLedger:[], monthlyClosings:{}, updatedAt:new Date().toISOString()
});
const safeArray = x => Array.isArray(x) ? x : [];
const escapeHtml = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = s => String(s||'category').toLowerCase().replace(/[^a-z0-9ก-๙]+/g,'-').replace(/^-|-$/g,'').slice(0,35) || 'category';
const round2 = n => Math.round((Number(n)||0)*100)/100;

function makeDefaultTemplates() {
  return DEFAULT_TEMPLATES.map(([name,icon,cashAmount,cardAmount])=>({id:uid(),name,icon,cashAmount,cardAmount,amount:cashAmount+cardAmount,active:true,createdAt:new Date().toISOString()}));
}
function budgetRow(name, cashAmount=0, cardAmount=0, id=null, source='template', icon=null) {
  const cash=round2(cashAmount), card=round2(cardAmount);
  return {id:id||uid(),templateId:id||null,name,icon:icon||iconFor(name),cashAmount:cash,cardAmount:card,amount:round2(cash+card),source};
}
function legacyMonthBudget(oldBudget) {
  const merged = new Map();
  for (const channel of ['cash','card']) {
    for (const item of safeArray(oldBudget?.[channel])) {
      const name=String(item?.name||'').trim(); if(!name) continue;
      const key=name.toLocaleLowerCase(),prev=merged.get(key)||{name,cashAmount:0,cardAmount:0};
      prev[channel==='card'?'cardAmount':'cashAmount']=round2(Number(item.amount||0));
      merged.set(key,prev);
    }
  }
  return [...merged.values()];
}
function normalizeBudgetRow(row) {
  const cash=row.cashAmount!==undefined?Number(row.cashAmount||0):Number(row.amount||0);
  const card=row.cardAmount!==undefined?Number(row.cardAmount||0):0;
  return {...row,cashAmount:round2(cash),cardAmount:round2(card),amount:round2(cash+card),icon:row.icon||iconFor(row.name)};
}
function legacyRowsForMonth(raw,month) {
  const legacy=raw.budgets?.[month];
  if(legacy && (Array.isArray(legacy.cash)||Array.isArray(legacy.card))) return legacyMonthBudget(legacy);
  return safeArray(raw.monthlyBudgets?.[month]).map(row=>({name:row.name,cashAmount:row.cashAmount!==undefined?row.cashAmount:Number(row.amount||0),cardAmount:Number(row.cardAmount||0),id:row.id,icon:row.icon}));
}
function migrateLegacyState(old) {
  const next=blankState();
  next.transactions=safeArray(old.transactions).map(t=>({...t,incomeClass:t.incomeClass||'regular'}));
  next.budgets=old.budgets&&typeof old.budgets==='object'?old.budgets:{};
  next.assets=safeArray(old.assets);
  next.plannedExpenses=safeArray(old.plannedExpenses).map(p=>({...p,category:p.category||p.name||'อื่น ๆ'}));
  next.completedSchedules=safeArray(old.completedSchedules);
  next.savingsLedger=safeArray(old.savingsLedger).map(x=>({...x,channel:x.channel||'cash'}));
  next.monthlyClosings=old.monthlyClosings&&typeof old.monthlyClosings==='object'?old.monthlyClosings:{};
  const months=[...new Set([...Object.keys(next.budgets),...Object.keys(old.monthlyBudgets||{})])].sort();
  const oldTemplates=safeArray(old.budgetTemplates);
  const oldTemplateByName=new Map(oldTemplates.filter(t=>t?.name).map(t=>[String(t.name).toLocaleLowerCase(),t]));
  const templateMap=new Map();
  for(const month of months){
    const rows=legacyRowsForMonth(old,month);
    next.monthlyBudgets[month]=rows.map(row=>{
      const key=String(row.name||'').toLocaleLowerCase();if(!key)return null;
      const oldTemplate=oldTemplateByName.get(key);const id=row.id||oldTemplate?.id||`legacy-${slug(row.name)}`;
      const item=budgetRow(row.name,row.cashAmount,row.cardAmount,id,'legacy',row.icon);
      if(!templateMap.has(key)) templateMap.set(key,{id,name:row.name,icon:item.icon,cashAmount:item.cashAmount,cardAmount:item.cardAmount,amount:item.amount,active:true,createdAt:new Date().toISOString()});
      else {const t=templateMap.get(key);t.cashAmount=item.cashAmount;t.cardAmount=item.cardAmount;t.amount=item.amount;}
      return item;
    }).filter(Boolean);
  }
  for(const t of oldTemplates){
    const key=String(t.name||'').toLocaleLowerCase();if(!key)continue;
    const prev=templateMap.get(key);
    if(!prev){const cash=t.cashAmount!==undefined?Number(t.cashAmount):Number(t.amount||0),card=Number(t.cardAmount||0);templateMap.set(key,{...t,cashAmount:cash,cardAmount:card,amount:round2(cash+card),icon:t.icon||iconFor(t.name),active:t.active!==false});}
  }
  next.budgetTemplates=[...templateMap.values()];
  if(!next.budgetTemplates.length)next.budgetTemplates=makeDefaultTemplates();
  next.updatedAt=old.updatedAt||new Date().toISOString();
  return next;
}
function normalizeState(raw) {
  if(!raw||typeof raw!=='object')throw new Error('ไฟล์ Backup ไม่ถูกต้อง');
  if(Number(raw.schemaVersion||3)<SCHEMA)return migrateLegacyState(raw);
  const s=blankState();
  const normalized={...s,...raw,schemaVersion:SCHEMA,transactions:safeArray(raw.transactions),budgets:raw.budgets&&typeof raw.budgets==='object'?raw.budgets:{},assets:safeArray(raw.assets),plannedExpenses:safeArray(raw.plannedExpenses),completedSchedules:safeArray(raw.completedSchedules),budgetTemplates:safeArray(raw.budgetTemplates).map(normalizeBudgetRow),monthlyBudgets:raw.monthlyBudgets&&typeof raw.monthlyBudgets==='object'?Object.fromEntries(Object.entries(raw.monthlyBudgets).map(([m,rows])=>[m,safeArray(rows).map(normalizeBudgetRow)])):{},savingsLedger:safeArray(raw.savingsLedger).map(x=>({...x,channel:x.channel||'cash'})),monthlyClosings:raw.monthlyClosings&&typeof raw.monthlyClosings==='object'?raw.monthlyClosings:{},updatedAt:raw.updatedAt||new Date().toISOString()};
  if(!normalized.budgetTemplates.length&&!Object.keys(normalized.monthlyBudgets).length)normalized.budgetTemplates=makeDefaultTemplates();
  return normalized;
}
let state = blankState();
let selectedMonth = monthToday();
let activeCategoryId = null;
let pendingScheduleLink = null;
let toastTimer = null;

try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && [3,4,5].includes(Number(parsed.schemaVersion))) {
      state = normalizeState(parsed);
      if (Number(parsed.schemaVersion)<SCHEMA) { localStorage.setItem(KEY+'_pre_311_backup_v'+parsed.schemaVersion,raw); saveState(); }
    } else {
      localStorage.setItem(KEY+'_recovery_'+Date.now(),raw);
    }
  } else {
    state = blankState();
    state.budgetTemplates = makeDefaultTemplates();
  }
} catch (e) {
  try { const raw=localStorage.getItem(KEY); if(raw) localStorage.setItem(KEY+'_recovery_'+Date.now(),raw); } catch (_) {}
  state = blankState(); state.budgetTemplates = makeDefaultTemplates();
}

function notify(message) {
  const el = $('toast'); if (!el) return;
  el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
}
function saveState() {
  state.schemaVersion = SCHEMA; state.updatedAt = new Date().toISOString();
  try { localStorage.setItem(KEY,JSON.stringify(state)); return true; }
  catch (e) { notify('บันทึกไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม กรุณาดาวน์โหลด Backup'); return false; }
}
function iconFor(name) {
  const s=String(name||'').toLocaleLowerCase();
  if (/อาหาร|กิน|living|ประจำวัน|food/.test(s)) return '🍜';
  if (/shop|ซื้อ|ช้อป/.test(s)) return '🛍️';
  if (/บ้าน|ที่อยู่อาศัย|rent|condo/.test(s)) return '🏠';
  if (/น้ำ|ไฟ|electric|utility/.test(s)) return '💡';
  if (/internet|เน็ต|โทรศัพท์|มือถือ/.test(s)) return '📶';
  if (/ครอบครัว|แม่|บ้าน/.test(s)) return '❤️';
  if (/เดินทาง|รถ|bts|fuel|travel/.test(s)) return '🚆';
  if (/fitness|gym|กีฬา/.test(s)) return '🏋️';
  if (/เที่ยว|trip|vacation/.test(s)) return '✈️';
  if (/สุขภาพ|ยา|ประกันสุขภาพ/.test(s)) return '🩺';
  if (/ทอง|gold/.test(s)) return '🥇';
  if (/ออม|saving|ลงทุน/.test(s)) return '💰';
  return '📦';
}
function iconForTransaction(t) {
  if (t.type==='income') return t.incomeClass==='special'?'✨':'💵';
  if (t.type==='payment') return '💳';
  if (t.type==='saving') return '💰';
  if (t.type==='transfer') return '🔁';
  return iconFor(t.category);
}
function actual(t) { return String(t.status||'ACTUAL').toUpperCase()==='ACTUAL'; }
function monthTransactions(month=selectedMonth) { return state.transactions.filter(t=>t.date?.slice(0,7)===month); }
function addMonthBudgetIfMissing(month) {
  if (Array.isArray(state.monthlyBudgets[month])) return false;
  state.monthlyBudgets[month] = state.budgetTemplates.filter(t=>t.active!==false).map(t=>budgetRow(t.name,t.cashAmount!==undefined?t.cashAmount:t.amount||0,t.cardAmount||0,t.id,'template',t.icon));
  return saveState();
}
function getMonthBudget(month=selectedMonth) {
  if (!Array.isArray(state.monthlyBudgets[month])) addMonthBudgetIfMissing(month);
  const rows=state.monthlyBudgets[month]||[];
  for(let i=0;i<rows.length;i++) rows[i]=normalizeBudgetRow(rows[i]);
  return rows;
}
function budgetAmount(category,channel) { return round2(channel==='card'?category.cardAmount:category.cashAmount); }
function paymentChannel(method) { return method==='card'?'card':'cash'; }
function sum(list,fn) { return list.filter(fn).reduce((s,x)=>s+Number(x.amount||0),0); }
function monthTotals(month=selectedMonth) {
  const list=monthTransactions(month).filter(actual);
  const income=sum(list,t=>t.type==='income' && t.incomeClass!=='special');
  const specialIncome=sum(list,t=>t.type==='income' && t.incomeClass==='special');
  const expense=sum(list,t=>t.type==='expense');
  const cash=sum(list,t=>t.type==='expense' && t.method!=='card');
  const card=sum(list,t=>t.type==='expense' && t.method==='card');
  const payment=sum(list,t=>t.type==='payment');
  return {income,specialIncome,expense,cash,card,payment,list};
}
function monthEnd(month) { const [y,m]=month.split('-').map(Number); return new Date(y,m,0).getDate(); }
function scheduleKey(id,month) { return `${id}|${month}`; }
function occurrencesForMonth(month=selectedMonth) {
  const [year,mon]=month.split('-').map(Number), endDay=monthEnd(month), out=[];
  for (const p of state.plannedExpenses) {
    if (p.status==='cancelled') continue;
    const start=new Date(`${p.date}T12:00:00`); if (Number.isNaN(start.getTime())) continue;
    const until=p.until?new Date(`${p.until}T12:00:00`):null;
    let occurrence=null;
    const repeat=p.repeat||'once';
    if (repeat==='once') { if (p.date.slice(0,7)===month) occurrence=p.date; }
    else if (start<=new Date(year,mon,endDay,23,59,59)) {
      if (repeat==='monthly') occurrence=`${month}-${String(Math.min(start.getDate(),endDay)).padStart(2,'0')}`;
      if (repeat==='yearly' && start.getMonth()===mon-1 && year>=start.getFullYear()) occurrence=`${month}-${String(Math.min(start.getDate(),endDay)).padStart(2,'0')}`;
    }
    if (occurrence && until && new Date(`${occurrence}T12:00:00`)>until) occurrence=null;
    if (!occurrence) continue;
    const key=scheduleKey(p.id,month); if (state.completedSchedules.includes(key)) continue;
    out.push({...p,category:p.category||p.name,occurrenceDate:occurrence,occurrenceMonth:month,key});
  }
  return out.sort((a,b)=>a.occurrenceDate.localeCompare(b.occurrenceDate));
}
function categoryKey(value) { return String(value??'').normalize('NFC').trim().toLocaleLowerCase(); }
function categoryActual(categoryId,channel,month=selectedMonth) {
  const cat=getMonthBudget(month).find(x=>x.id===categoryId);if(!cat)return 0;
  return sum(monthTransactions(month).filter(actual),t=>t.type==='expense'&&categoryKey(t.category)===categoryKey(cat.name)&&paymentChannel(t.method)===channel);
}
function categoryPlanned(categoryId,channel,month=selectedMonth) {
  const cat=getMonthBudget(month).find(x=>x.id===categoryId);if(!cat)return 0;
  return sum(occurrencesForMonth(month),p=>categoryKey(p.category||p.name)===categoryKey(cat.name)&&paymentChannel(p.method)===channel);
}
function categoryState(cat,channel,month=selectedMonth) {
  const actualValue=categoryActual(cat.id,channel,month),planned=categoryPlanned(cat.id,channel,month),budget=budgetAmount(cat,channel);
  const remaining=round2(budget-actualValue);
  return {channel,budget,actual:actualValue,planned,remaining,forecast:actualValue+planned,over:remaining<-.004,percent:budget>0?actualValue/budget*100:(actualValue>0?100:0)};
}
function monthBudgetStats(month=selectedMonth) {
  const cats=getMonthBudget(month),rows=cats.map(c=>({cat:c,cash:categoryState(c,'cash',month),card:categoryState(c,'card',month)}));
  const cashTotal=cats.reduce((s,c)=>s+budgetAmount(c,'cash'),0),cardTotal=cats.reduce((s,c)=>s+budgetAmount(c,'card'),0),total=cashTotal+cardTotal;
  const tx=monthTransactions(month).filter(actual),plans=occurrencesForMonth(month);
  // Count all actual expenses and all planned occurrences at month level, including unmatched categories.
  const cashActual=sum(tx,t=>t.type==='expense'&&t.method!=='card'),cardActual=sum(tx,t=>t.type==='expense'&&t.method==='card'),actualValue=cashActual+cardActual;
  const plannedCash=sum(plans,p=>paymentChannel(p.method)==='cash'),plannedCard=sum(plans,p=>paymentChannel(p.method)==='card'),planned=plannedCash+plannedCard;
  const categoryNames=new Set(cats.map(c=>categoryKey(c.name)));
  const isBudgeted=value=>categoryNames.has(categoryKey(value));
  const unbudgetedPlans=plans.filter(p=>!isBudgeted(p.category||p.name));
  const unbudgetedTx=tx.filter(t=>t.type==='expense'&&!isBudgeted(t.category));
  const unbudgetedPlannedCash=sum(unbudgetedPlans,p=>paymentChannel(p.method)==='cash'),unbudgetedPlannedCard=sum(unbudgetedPlans,p=>paymentChannel(p.method)==='card');
  const unbudgetedActualCash=sum(unbudgetedTx,t=>t.method!=='card'),unbudgetedActualCard=sum(unbudgetedTx,t=>t.method==='card');
  // Positive remainder and overage are reported separately per category envelope; never net across categories/channels.
  const forecastCashRemaining=rows.reduce((s,r)=>s+Math.max(0,r.cash.remaining-r.cash.planned),0);
  const forecastCardRemaining=rows.reduce((s,r)=>s+Math.max(0,r.card.remaining-r.card.planned),0);
  const forecastCashOver=rows.reduce((s,r)=>s+Math.max(0,r.cash.planned-r.cash.remaining),0)+unbudgetedPlannedCash+unbudgetedActualCash;
  const forecastCardOver=rows.reduce((s,r)=>s+Math.max(0,r.card.planned-r.card.remaining),0)+unbudgetedPlannedCard+unbudgetedActualCard;
  const envelopes=rows.flatMap(r=>[r.cash,r.card]);
  const surplus=envelopes.reduce((s,x)=>s+Math.max(0,x.remaining),0),over=envelopes.reduce((s,x)=>s+Math.max(0,-x.remaining),0),overCount=envelopes.filter(x=>x.over).length;
  return {cats,rows,total,cashTotal,cardTotal,actual:actualValue,cashActual,cardActual,planned,plannedCash,plannedCard,surplus,over,overCount,forecast:actualValue+planned,forecastCashRemaining,forecastCardRemaining,forecastCashOver,forecastCardOver,unbudgetedPlanned:unbudgetedPlannedCash+unbudgetedPlannedCard,unbudgetedActual:unbudgetedActualCash+unbudgetedActualCard,unbudgetedPlanCount:unbudgetedPlans.length};
}
function ledgerBalance(month,categoryId,channel='cash') {
  return round2(state.savingsLedger.filter(x=>x.month===month&&x.categoryId===categoryId&&(x.channel||'cash')===channel).reduce((s,x)=>s+Number(x.amount||0),0));
}
function syncClosedMonth(month) {
  const closing=state.monthlyClosings[month];if(!closing||closing.status!=='closed')return false;
  const cats=getMonthBudget(month),keys=new Set();
  for(const cat of cats){keys.add(`${cat.id}|cash`);keys.add(`${cat.id}|card`);}
  for(const entry of state.savingsLedger.filter(x=>x.month===month))keys.add(`${entry.categoryId}|${entry.channel||'cash'}`);
  let changed=false;
  for(const key of keys){
    const [id,channel]=key.split('|'),cat=cats.find(c=>c.id===id),prior=state.savingsLedger.find(x=>x.month===month&&x.categoryId===id&&(x.channel||'cash')===channel);
    const desired=cat?Math.max(0,budgetAmount(cat,channel)-categoryActual(id,channel,month)):0;
    const current=ledgerBalance(month,id,channel),delta=round2(desired-current);
    if(Math.abs(delta)>=0.01){state.savingsLedger.push({id:uid(),month,categoryId:id,categoryName:cat?.name||prior?.categoryName||'หมวดเดิม',channel,amount:delta,kind:closing.initialSyncDone?'adjustment':'surplus',closingId:closing.id,createdAt:new Date().toISOString()});changed=true;}
  }
  closing.transferAmount=round2(state.savingsLedger.filter(x=>x.month===month).reduce((s,x)=>s+Number(x.amount||0),0));
  closing.adjustedAt=new Date().toISOString();closing.initialSyncDone=true;return changed;
}
function syncClosedMonths(months) {
  let changed=false;
  for (const month of new Set(months.filter(Boolean))) changed = syncClosedMonth(month) || changed;
  return changed;
}
function fmtMonth(month) {
  const [y,m]=month.split('-').map(Number);
  return `${MONTHS[m-1]} ${y+543}`;
}
function progressWidth(value,total) { return total>0?Math.max(0,Math.min(100,value/total*100)):0; }
function setText(id,value) { const el=$(id); if(el) el.textContent=value; }

function switchPage(page) {
  document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===page));
  document.querySelectorAll('.tab[data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page===page || (page==='budgetDetailPage' && el.dataset.page==='budgetPage')));
  if (page==='homePage') renderHome();
  if (page==='transactionsPage') renderTransactions();
  if (page==='budgetPage') renderBudget();
  if (page==='wealthPage') renderWealth();
  if (page==='settingsPage') renderSettings();
  window.scrollTo({top:0,behavior:'smooth'});
}
function selectMonth(month) {
  selectedMonth = /^\d{4}-\d{2}$/.test(month)?month:monthToday();
  addMonthBudgetIfMissing(selectedMonth);
  $('monthPick').value=selectedMonth; $('budgetMonth').value=selectedMonth;
  renderAll();
}
function fillCategorySelect(id,selected='') {
  const el=$(id); if(!el)return;
  const cats=getMonthBudget(selectedMonth);
  const options=cats.map(c=>`<option value="${escapeHtml(c.name)}">${escapeHtml(c.icon||iconFor(c.name))} ${escapeHtml(c.name)}</option>`);
  if (selected && !cats.some(c=>c.name===selected)) options.push(`<option value="${escapeHtml(selected)}">📦 ${escapeHtml(selected)}</option>`);
  el.innerHTML=options.join('') || '<option value="">ยังไม่มีหมวดงบประมาณ</option>';
  if(selected) el.value=selected;
}

function renderCategoryCard(cat,month=selectedMonth) {
  const cash=categoryState(cat,'cash',month),card=categoryState(cat,'card',month),over=cash.over||card.over;
  const status=over?'<span class="status-pill danger">เกินงบ</span>':(cash.percent>=80||card.percent>=80)?'<span class="status-pill warning">ใกล้เต็ม</span>':'<span class="status-pill">ปกติ</span>';
  const channelLine=(label,s,color)=>`<div class="channel-budget-line"><span class="channel-budget-label">${label}</span><span class="channel-budget-value ${s.over?'negative':''}">${money(s.actual)} / ${money(s.budget)}</span><span class="channel-budget-rem ${s.over?'negative':''}">${s.over?'เกิน':'เหลือ'} ${money(Math.abs(s.remaining))}</span><span class="progress-track"><i class="${s.over?'over':''}" style="width:${progressWidth(s.actual,s.budget)}%;background:${color}"></i></span></div>`;
  return `<button type="button" class="category-card" data-open-budget="${escapeHtml(cat.id)}"><span class="category-icon">${escapeHtml(cat.icon||iconFor(cat.name))}</span><span class="category-content"><span class="category-line"><b>${escapeHtml(cat.name)}</b>${status}</span>${channelLine('💵 Cash / Bank',cash,'var(--emerald)')}${channelLine('💳 Credit Card',card,'var(--blue)')}</span><span class="chevron">›</span></button>`;
}
function renderForecastSummary(prefix,stats) {
  setText(`${prefix}ForecastCash`,money(stats.forecastCashRemaining));
  setText(`${prefix}ForecastCard`,money(stats.forecastCardRemaining));
  setText(`${prefix}ForecastCashOver`,stats.forecastCashOver>0.004?`เกินงบ / นอกงบ ${money(stats.forecastCashOver)}`:'ไม่มีรายการเกินงบ');
  setText(`${prefix}ForecastCardOver`,stats.forecastCardOver>0.004?`เกินงบ / นอกงบ ${money(stats.forecastCardOver)}`:'ไม่มีรายการเกินงบ');
  const notes=[];
  if(stats.unbudgetedPlanned>0.004) notes.push(`Planned นอกหมวดงบ ${money(stats.unbudgetedPlanned)} (${stats.unbudgetedPlanCount} รายการ)`);
  if(stats.unbudgetedActual>0.004) notes.push(`รายจ่ายจริงนอกหมวดงบ ${money(stats.unbudgetedActual)}`);
  const note=$(`${prefix}ForecastNote`);
  if(note) note.textContent=notes.length?`${notes.join(' · ')} — รวมในภาพคาดการณ์แล้ว แต่ไม่มีซองงบรองรับ`:'คำนวณแยกตามหมวดและช่องทาง ไม่หักกลบ Cash/Bank กับ Credit Card';
  $(`${prefix}ForecastCashOver`).classList.toggle('negative',stats.forecastCashOver>0.004);
  $(`${prefix}ForecastCardOver`).classList.toggle('negative',stats.forecastCardOver>0.004);
}
function renderMiniReports() {
  const [year,month]=selectedMonth.split('-').map(Number),points=[];
  for(let i=5;i>=0;i--){const d=new Date(year,month-1-i,1),key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,t=monthTotals(key);points.push({label:MONTHS[d.getMonth()],income:t.income,expense:t.expense});}
  const max=Math.max(1,...points.flatMap(p=>[p.income,p.expense]));
  $('homeTrend').innerHTML=points.map(p=>`<div class="mini-trend-col"><div class="mini-trend-bars"><i class="income" style="height:${Math.max(2,p.income/max*100)}%"></i><i class="expense" style="height:${Math.max(2,p.expense/max*100)}%"></i></div><small>${p.label}</small></div>`).join('');
  const totals=monthTotals(selectedMonth),byCategory=new Map();
  totals.list.filter(t=>t.type==='expense').forEach(t=>byCategory.set(t.category,(byCategory.get(t.category)||0)+Number(t.amount||0)));
  $('homeExpenseMix').innerHTML=[...byCategory.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,value])=>`<div class="simple-row"><span class="row-icon">${escapeHtml(iconFor(name))}</span><span class="row-main"><b>${escapeHtml(name)}</b></span><span class="row-value"><b>${money(value)}</b></span></div>`).join('')||'<div class="empty">ยังไม่มีรายจ่ายจริง</div>';
}

function renderHome() {
  $('monthPick').value=selectedMonth;
  const totals=monthTotals(),stats=monthBudgetStats(),plans=occurrencesForMonth();
  setText('homeMonthChip',fmtMonth(selectedMonth));
  setText('homeBudgetTotal',money(stats.total));setText('homeActual',money(stats.actual));setText('homeRemaining',money(stats.surplus));
  $('homeBudgetBar').style.width=progressWidth(stats.actual,stats.total)+'%';
  setText('homeIncome',money(totals.income));setText('homeSpecialIncome',money(totals.specialIncome));
  setText('homeExpense',money(totals.expense));setText('homePlanned',money(stats.planned));
  renderForecastSummary('home',stats);
  const showCats=stats.rows.filter(r=>r.cash.budget>0||r.card.budget>0||r.cash.actual+r.card.actual>0).slice(0,5);
  $('homeBudgetList').innerHTML=showCats.map(r=>renderCategoryCard(r.cat)).join('') || '<div class="empty">ยังไม่ได้กำหนดวงเงิน กด Budget เพื่อเริ่มตั้งค่า Template</div>';
  $('homeUpcoming').innerHTML=plans.slice(0,3).map(p=>`<div class="simple-row"><span class="row-icon">${escapeHtml(iconFor(p.category||p.name))}</span><span class="row-main"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.occurrenceDate)} · ${escapeHtml(p.category||p.name)}</small></span><span class="row-value"><b>${money(p.amount)}</b></span></div>`).join('') || '<div class="empty">ไม่มีรายการ Planned Expenses ในเดือนนี้</div>';
  const recent=[...monthTransactions()].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,4);
  $('homeRecent').innerHTML=recent.map(t=>transactionRow(t,false)).join('') || '<div class="empty">ยังไม่มีรายการธุรกรรม</div>';
  $('homeBudgetAlert').hidden=!stats.overCount;
  $('homeBudgetAlert').textContent=stats.overCount?`⚠️ มี ${stats.overCount} ซองงบเกินวงเงิน รวม ${money(stats.over)} — Cash/Bank และ Card แยกกัน ไม่มีการโยกงบ` : '';
  renderMiniReports();
}
function transactionRow(t,actions=true) {
  const status=String(t.status||'ACTUAL').toUpperCase();
  const typeLabel={income:t.incomeClass==='special'?'รายรับพิเศษ':'รายรับประจำ',expense:t.method==='card'?'บัตรเครดิต':t.method==='bank'?'บัญชีธนาคาร':'เงินสด',payment:'ชำระบัตรเครดิต',saving:'ออม / ลงทุน',transfer:'โอนเงิน'}[t.type]||'รายการ';
  const sign=t.type==='income'?'+':t.type==='transfer'?'↔':'−';
  const amountColor=t.type==='income'?'positive':t.type==='expense'?'negative':'';
  return `<article class="simple-row"><span class="row-icon">${escapeHtml(iconForTransaction(t))}</span><span class="row-main"><b>${escapeHtml(t.category||typeLabel)}</b><small>${escapeHtml(t.date||'')} · ${typeLabel}${t.note?' · '+escapeHtml(t.note):''}${status!=='ACTUAL'?` · ${status}`:''}</small></span><span class="row-value"><b class="${amountColor}">${sign}${money(t.amount)}</b>${actions?`<span class="row-actions"><button class="mini-link" data-edit-tx="${escapeHtml(t.id)}">แก้ไข</button><button class="mini-link danger-text" data-void-tx="${escapeHtml(t.id)}">${status==='VOID'?'VOID':'ยกเลิก'}</button></span>`:''}</span></article>`;
}
function renderTransactions() {
  const q=$('searchInput').value.trim().toLocaleLowerCase(),type=$('typeFilter').value;
  const list=[...state.transactions].filter(t=>(!q||`${t.category||''} ${t.note||''} ${t.amount}`.toLocaleLowerCase().includes(q))&&(type==='all'||t.type===type)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  $('transactionList').innerHTML=list.map(t=>transactionRow(t,true)).join('') || '<div class="empty">ไม่พบรายการที่ตรงกับการค้นหา</div>';
}
function renderBudget() {
  $('budgetMonth').value=selectedMonth;
  const stats=monthBudgetStats(),cats=stats.cats;
  setText('budgetTotal',money(stats.total));setText('budgetCashTotal',money(stats.cashTotal));setText('budgetCardTotal',money(stats.cardTotal));setText('budgetActual',money(stats.actual));setText('budgetRemaining',money(stats.surplus));setText('budgetPlanned',money(stats.planned));
  renderForecastSummary('budget',stats);
  const visibleCats=stats.rows.filter(r=>r.cash.budget>0||r.card.budget>0||r.cash.actual+r.card.actual>0);
  setText('categoryCount',`${visibleCats.length} หมวด`);
  $('budgetAlert').hidden=!stats.overCount;
  $('budgetAlert').textContent=stats.overCount?`⚠️ เกินงบ ${stats.overCount} ซองงบ รวม ${money(stats.over)} — Cash/Bank และ Credit Card แยกวงเงิน ไม่มีการโยกงบ` :'';
  $('budgetCategories').innerHTML=visibleCats.map(r=>renderCategoryCard(r.cat)).join('') || '<div class="empty">ยังไม่ได้ตั้งวงเงินในเดือนนี้ กด “Template” เพื่อกำหนดงบของแต่ละหมวด</div>';
  const plans=occurrencesForMonth();
  $('plannedList').innerHTML=plans.map(p=>`<article class="simple-row"><span class="row-icon">${escapeHtml(iconFor(p.category||p.name))}</span><span class="row-main"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.category||p.name)} · ${escapeHtml(p.occurrenceDate)} · ${p.method==='card'?'Card':p.method==='bank'?'Bank':'Cash'}</small></span><span class="row-value"><b>${money(p.amount)}</b><span class="row-actions"><button class="mini-link" data-record-plan="${escapeHtml(p.id)}" data-occ-month="${escapeHtml(selectedMonth)}">บันทึกจริง</button><button class="mini-link" data-edit-plan="${escapeHtml(p.id)}">แก้ไข</button><button class="mini-link danger-text" data-cancel-plan="${escapeHtml(p.id)}">ยกเลิก</button></span></span></article>`).join('') || '<div class="empty">ยังไม่มีแผนรายจ่ายในเดือนนี้</div>';
  const closed=state.monthlyClosings[selectedMonth];
  setText('closingStatusText',closed?.status==='closed'?`ปิดเดือนแล้ว · Savings Ledger ${money(closed.transferAmount||0)}`:'ตรวจสอบยอดเหลือก่อนยืนยันโอนไป Savings');
  $('reviewClosingBtn').textContent=closed?.status==='closed'?'ดูสรุปการปิดเดือน →':'ตรวจสอบ →';
}
function renderWealth() {
  const assets=state.assets.filter(x=>x.kind==='asset').reduce((s,x)=>s+Number(x.value||0),0);
  const debts=state.assets.filter(x=>x.kind==='debt').reduce((s,x)=>s+Number(x.value||0),0);
  setText('assetTotal',money(assets));setText('debtTotal',money(debts));setText('netWorth',money(assets-debts));setText('assetCount',`${state.assets.length} รายการ`);
  $('assetList').innerHTML=state.assets.map(a=>{
    const cat=ASSET_TYPES.find(x=>x.id===(a.category||'other'))||ASSET_TYPES[6];
    return `<article class="simple-row"><span class="row-icon">${cat.icon}</span><span class="row-main"><b>${escapeHtml(a.name)}</b><small>${a.kind==='debt'?'หนี้สิน':cat.label}</small></span><span class="row-value"><b class="${a.kind==='debt'?'negative':''}">${money(a.value)}</b><span class="row-actions"><button class="mini-link" data-edit-asset="${escapeHtml(a.id)}">แก้ไข</button><button class="mini-link danger-text" data-delete-asset="${escapeHtml(a.id)}">ลบ</button></span></span></article>`;
  }).join('') || '<div class="empty">ยังไม่มีข้อมูล กด “เพิ่ม” เพื่อเริ่มบันทึก</div>';
  const groups=ASSET_TYPES.map(type=>({...type,value:state.assets.filter(a=>a.kind==='asset'&&(a.category||'other')===type.id).reduce((n,a)=>n+Number(a.value||0),0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  $('assetBreakdown').innerHTML=groups.map(g=>`<div class="simple-row"><span class="row-icon">${g.icon}</span><span class="row-main"><b>${escapeHtml(g.label)}</b><small>สัดส่วนสินทรัพย์</small></span><span class="row-value"><b>${money(g.value)}</b></span></div>`).join('') || '<div class="empty">เพิ่มสินทรัพย์เพื่อดูสัดส่วน</div>';
}
function renderSettings() {
  setText('storageInfo',`STARK V3 · Schema ${SCHEMA} · ${state.transactions.length} ธุรกรรม · ${state.plannedExpenses.length} แผน · ${state.assets.length} สินทรัพย์/หนี้สิน · ${state.budgetTemplates.length} หมวด Template`);
  const entries=[...state.savingsLedger].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,12);
  $('savingsLedgerList').innerHTML=entries.map(x=>`<div class="simple-row"><span class="row-icon">${x.amount<0?'↩️':'💰'}</span><span class="row-main"><b>${escapeHtml(x.categoryName||'หมวดงบ')}</b><small>${escapeHtml(fmtMonth(x.month))} · ${(x.channel||'cash')==='card'?'Credit Card':'Cash / Bank'} · ${x.kind==='adjustment'?'ปรับยอด':'ยอดส่วนเกิน'} · ${new Date(x.createdAt).toLocaleDateString('th-TH')}</small></span><span class="row-value"><b class="${x.amount<0?'negative':'positive'}">${x.amount<0?'-':''}${money(Math.abs(x.amount))}</b></span></div>`).join('')||'<div class="empty">ยังไม่มีรายการ Savings Ledger</div>';
}
function renderAll() { renderHome();renderTransactions();renderBudget();renderWealth();renderSettings(); }

function renderBudgetDetail(categoryId) {
  activeCategoryId=categoryId;
  const cat=getMonthBudget().find(x=>x.id===categoryId);if(!cat){notify('ไม่พบหมวดงบนี้');switchPage('budgetPage');return;}
  const cash=categoryState(cat,'cash'),card=categoryState(cat,'card'),planned=cash.planned+card.planned,actualValue=cash.actual+card.actual;
  const status=cash.over||card.over?'มีช่องทางเกินงบ':cash.percent>=80||card.percent>=80?'ใกล้เต็ม':'อยู่ในงบประมาณ';
  $('detailIcon').textContent=cat.icon||iconFor(cat.name);setText('detailName',cat.name);setText('detailMonth',fmtMonth(selectedMonth));setText('detailStatus',status);
  setText('detailBudget',money(cash.budget+card.budget));setText('detailActual',money(actualValue));setText('detailRemaining',money(Math.max(0,cash.remaining)+Math.max(0,card.remaining)));
  setText('detailCashBudget',money(cash.budget));setText('detailCashActual',money(cash.actual));setText('detailCashPlanned',money(cash.planned));setText('detailCashRemaining',(cash.remaining<0?'-':'')+money(Math.abs(cash.remaining)));
  setText('detailCardBudget',money(card.budget));setText('detailCardActual',money(card.actual));setText('detailCardPlanned',money(card.planned));setText('detailCardRemaining',(card.remaining<0?'-':'')+money(Math.abs(card.remaining)));
  $('detailCashProgress').style.width=progressWidth(cash.actual,cash.budget)+'%';$('detailCashProgress').classList.toggle('over',cash.over);
  $('detailCardProgress').style.width=progressWidth(card.actual,card.budget)+'%';$('detailCardProgress').classList.toggle('over',card.over);
  setText('detailPlanned',money(planned));setText('detailForecast',money(actualValue+planned));
  const items=monthTransactions().filter(t=>t.type==='expense'&&t.category===cat.name).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  $('detailTransactions').innerHTML=items.map(t=>transactionRow(t,true)).join('')||'<div class="empty">ยังไม่มีรายการในหมวดนี้</div>';
  switchPage('budgetDetailPage');
}
function openDialog(id) { const el=$(id); if(el && !el.open) el.showModal(); }
function closeDialog(id) { const el=$(id); if(el?.open) el.close(); }
function syncTxFields() {
  const type=$('txType').value;
  $('txMethodWrap').hidden=type!=='expense';$('incomeClassWrap').hidden=type!=='income';
  $('txCategory').parentElement.hidden=type!=='expense';
}
function openTransaction(item=null,link=null) {
  $('txForm').reset();pendingScheduleLink=link;
  const date=item?.date||link?.date||today();
  const oldMonth=selectedMonth;
  if(date.slice(0,7)!==selectedMonth){selectedMonth=date.slice(0,7);addMonthBudgetIfMissing(selectedMonth);$('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;}
  $('txId').value=item?.id||'';$('txType').value=item?.type||'expense';$('txAmount').value=item?.amount??link?.amount??'';
  $('txDate').value=date;$('txStatus').value=item?.status||'ACTUAL';
  fillCategorySelect('txCategory',item?.category||link?.category||'');
  $('txMethod').value=item?.method||link?.method||'cash';$('incomeClass').value=item?.incomeClass||'regular';$('txNote').value=item?.note||link?.note||link?.name||'';
  setText('txDialogTitle',item?'แก้ไขรายการ':'เพิ่มรายการ');syncTxFields();openDialog('txDialog');
}
function openCategory(mode='template',cat=null) {
  $('categoryForm').reset();$('categoryId').value=cat?.id||'';$('categoryMode').value=mode;
  $('categoryDialogTitle').textContent=mode==='month'?'ปรับงบเดือนนี้':cat?'แก้ไข Template':'เพิ่มหมวดงบ';
  $('categoryName').value=cat?.name||'';$('categoryIcon').value=cat?.icon||iconFor(cat?.name||'');$('categoryCashAmount').value=cat?.cashAmount??0;$('categoryCardAmount').value=cat?.cardAmount??0;
  const monthClosed=state.monthlyClosings[selectedMonth]?.status==='closed';
  $('applyCurrentMonth').checked=mode==='month'||(!cat&&!monthClosed);
  $('applyCurrentMonth').disabled=mode==='month'||monthClosed;
  $('applyCurrentMonth').parentElement.hidden=mode==='month';
  $('applyCurrentMonthHint').hidden=mode==='month';
  $('applyCurrentMonthHint').textContent=monthClosed?'เดือนนี้ปิดแล้ว Template จะมีผลกับเดือนใหม่เท่านั้น':'การเปลี่ยน Template จะมีผลกับเดือนใหม่ ไม่เขียนทับงบของเดือนที่ผ่านมา';
  $('categoryName').readOnly=mode==='month';$('categoryIcon').disabled=mode==='month';
  openDialog('categoryDialog');
}
function openPlan(plan=null) {
  $('planForm').reset();$('planId').value=plan?.id||'';$('planDialogTitle').textContent=plan?'แก้ไขแผนรายจ่าย':'เพิ่มแผนรายจ่าย';
  $('planName').value=plan?.name||'';$('planAmount').value=plan?.amount??'';$('planDate').value=plan?.date||`${selectedMonth}-01`;
  fillCategorySelect('planCategory',plan?.category||plan?.name||'');$('planMethod').value=plan?.method||'cash';$('planRepeat').value=plan?.repeat||'once';
  $('planUntil').value=plan?.until||'';$('planNote').value=plan?.note||'';$('planUntilWrap').hidden=$('planRepeat').value==='once';openDialog('planDialog');
}
function openAsset(asset=null) {
  $('assetForm').reset();$('assetId').value=asset?.id||'';$('assetDialogTitle').textContent=asset?'แก้ไขข้อมูล':'เพิ่มสินทรัพย์ / หนี้สิน';
  $('assetKind').value=asset?.kind||'asset';$('assetCategory').value=asset?.category||'cash';$('assetName').value=asset?.name||'';$('assetValue').value=asset?.value??'';openDialog('assetDialog');
}
function openTemplateManager() {
  const rows=state.budgetTemplates.filter(t=>t.active!==false);
  $('templateList').innerHTML=rows.map(t=>`<div class="template-row"><span class="row-icon">${escapeHtml(t.icon||iconFor(t.name))}</span><span class="template-copy"><b>${escapeHtml(t.name)}</b><small>Cash/Bank ${money(t.cashAmount??t.amount??0)} · Card ${money(t.cardAmount||0)}</small></span><button data-edit-template="${escapeHtml(t.id)}">แก้ไข</button><button data-remove-template="${escapeHtml(t.id)}">นำออก</button></div>`).join('')||'<div class="empty">ยังไม่มี Template</div>';
  openDialog('templateDialog');
}
function openingClosing() {
  const stats=monthBudgetStats(),closing=state.monthlyClosings[selectedMonth],alreadyClosed=closing?.status==='closed';
  setText('closingMonthLabel',fmtMonth(selectedMonth));
  $('closingRows').innerHTML=stats.rows.flatMap(r=>[
    {name:r.cat.name,icon:r.cat.icon||iconFor(r.cat.name),label:'Cash / Bank',state:r.cash},
    {name:r.cat.name,icon:r.cat.icon||iconFor(r.cat.name),label:'Credit Card',state:r.card}
  ]).filter(x=>x.state.budget>0||x.state.actual>0).map(x=>{
    const value=x.state.remaining<0?`-${money(Math.abs(x.state.remaining))}`:money(x.state.remaining);
    return `<div class="closing-row"><span>${escapeHtml(x.icon)} ${escapeHtml(x.name)} <small>${x.label} · ใช้จริง ${money(x.state.actual)} / งบ ${money(x.state.budget)}</small></span><b class="${x.state.over?'negative':'positive'}">${value}</b></div>`;
  }).join('')||'<div class="empty">ยังไม่มีหมวดงบที่กำหนดวงเงิน</div>';
  setText('closingTotal',money(alreadyClosed?(closing.transferAmount||0):stats.surplus));
  $('closingFootnote').textContent=alreadyClosed?'เดือนนี้ปิดแล้ว หากแก้ไขธุรกรรมย้อนหลัง ระบบจะบันทึก Adjustment แยกตาม Cash/Bank และ Credit Card โดยไม่สร้างรายการโอนซ้ำ':'ยอดเหลือของแต่ละช่องทางจะเตรียมเข้า Savings แยกตามหมวด ช่องทางที่เกินงบจะแสดงติดลบและไม่หักล้างกับอีกช่องทาง';
  $('confirmClosingBtn').hidden=alreadyClosed;$('closedInfo').hidden=!alreadyClosed;
  if(alreadyClosed){$('closedInfo').textContent=`ปิดเมื่อ ${new Date(closing.confirmedAt).toLocaleString('th-TH')} · ${state.savingsLedger.filter(x=>x.month===selectedMonth).length} รายการใน Savings Ledger · ยอดปัจจุบัน ${money(closing.transferAmount||0)}`;}
  openDialog('closingDialog');
}
function closeMonth() {
  const month=selectedMonth;
  if(state.monthlyClosings[month]?.status==='closed'){notify('เดือนนี้ปิดไปแล้ว ไม่สร้างรายการซ้ำ');openingClosing();return;}
  const closing={id:uid(),month,status:'closed',confirmedAt:new Date().toISOString(),transferAmount:0};
  state.monthlyClosings[month]=closing;
  syncClosedMonth(month);
  if(saveState()) {notify('ปิดเดือนและบันทึก Savings Ledger แล้ว');renderAll();openingClosing();}
}
function formatStorageBackup() {
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`STARK-3.1.2-Backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('ดาวน์โหลด Backup แล้ว');
}
function validateBackup(x) {
  if(!x||![3,4,5].includes(Number(x.schemaVersion))||!Array.isArray(x.transactions)||!x.budgets||typeof x.budgets!=='object'||!Array.isArray(x.assets)) throw new Error('ไฟล์นี้ไม่ใช่ Backup ของ STARK V3');
  const ids=new Set();for(const t of x.transactions){if(!t.id||ids.has(t.id)||!Number.isFinite(Number(t.amount))||Number(t.amount)<=0||!t.date)throw new Error('พบธุรกรรมที่ไม่ถูกต้องหรือ ID ซ้ำ');ids.add(t.id);}
  if(x.plannedExpenses!==undefined&&!Array.isArray(x.plannedExpenses))throw new Error('ข้อมูล Planned Expenses ไม่ถูกต้อง');
}
function saveTransaction(oldItem=null) {
  const amount=Number($('txAmount').value),date=$('txDate').value,type=$('txType').value;
  if(!Number.isFinite(amount)||amount<=0||!date){notify('กรุณาตรวจสอบจำนวนเงินและวันที่');return;}
  const category=type==='expense'?$('txCategory').value.trim():type==='payment'?'ชำระบัตรเครดิต':type==='income'?($('incomeClass').value==='special'?'รายรับพิเศษ':'รายรับประจำ'):$('txNote').value.trim()||type;
  if(type==='expense'&&!category){notify('กรุณาเลือกหมวดงบ');return;}
  const item={id:$('txId').value||uid(),type,amount,date,status:$('txStatus').value,category,method:type==='expense'?$('txMethod').value:'cash',incomeClass:type==='income'?$('incomeClass').value:'regular',note:$('txNote').value.trim()};
  const oldMonth=oldItem?.date?.slice(0,7);const scheduleRef=oldItem?.scheduleId?{id:oldItem.scheduleId,month:oldItem.scheduleMonth}:pendingScheduleLink?{id:pendingScheduleLink.id,month:pendingScheduleLink.month}:null;
  if(scheduleRef){item.scheduleId=scheduleRef.id;item.scheduleMonth=scheduleRef.month;}
  if(oldItem){const idx=state.transactions.findIndex(t=>t.id===oldItem.id);if(idx>=0)state.transactions[idx]=item;else state.transactions.push(item);}else state.transactions.push(item);
  if(scheduleRef){
    state.completedSchedules=state.completedSchedules.filter(k=>k!==scheduleKey(scheduleRef.id,scheduleRef.month));
    if(item.status==='ACTUAL')state.completedSchedules.push(scheduleKey(scheduleRef.id,date.slice(0,7)));
  }
  const newMonth=date.slice(0,7);const adjusted=syncClosedMonths([oldMonth,newMonth]);
  if(saveState()){closeDialog('txDialog');pendingScheduleLink=null;renderAll();if($('budgetDetailPage').classList.contains('active'))renderBudgetDetail(activeCategoryId);notify(adjusted?'บันทึกรายการแล้ว และปรับยอด Savings ของเดือนที่ปิดไว้':'บันทึกรายการแล้ว');}
}

function bindEvents() {
  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>switchPage(b.dataset.page)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>switchPage(b.dataset.go)));
  $('monthPick').addEventListener('change',e=>selectMonth(e.target.value));
  $('budgetMonth').addEventListener('change',e=>selectMonth(e.target.value));
  $('themeBtn').addEventListener('click',()=>{
    document.body.classList.toggle('dark');localStorage.setItem(KEY+'_theme',document.body.classList.contains('dark')?'dark':'light');$('themeIcon').textContent=document.body.classList.contains('dark')?'☀':'◐';
  });
  $('settingsBtn').addEventListener('click',()=>switchPage('settingsPage'));
  $('navAddBtn').addEventListener('click',()=>openTransaction());$('addTransactionBtn').addEventListener('click',()=>openTransaction());
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.dataset.close)));
  $('txType').addEventListener('change',syncTxFields);
  $('txDate').addEventListener('change',()=>{const selected=$('txCategory').value;const month=$('txDate').value.slice(0,7);if(month){const previous=selectedMonth;selectedMonth=month;addMonthBudgetIfMissing(month);fillCategorySelect('txCategory',selected);selectedMonth=month;$('monthPick').value=month;$('budgetMonth').value=month;}});
  $('txForm').addEventListener('submit',e=>{e.preventDefault();const id=$('txId').value;const old=id?state.transactions.find(t=>t.id===id):null;saveTransaction(old);});
  $('categoryForm').addEventListener('submit',e=>{
    e.preventDefault();const mode=$('categoryMode').value,id=$('categoryId').value,name=$('categoryName').value.trim(),cashAmount=Number($('categoryCashAmount').value||0),cardAmount=Number($('categoryCardAmount').value||0),icon=$('categoryIcon').value;
    if(!name||!Number.isFinite(cashAmount)||cashAmount<0||!Number.isFinite(cardAmount)||cardAmount<0){notify('กรุณาตรวจสอบชื่อหมวดและวงเงินทั้งสองช่องทาง');return;}
    if(mode==='month'){
      const cat=getMonthBudget().find(x=>x.id===id);if(!cat)return notify('ไม่พบหมวดงบ');cat.cashAmount=cashAmount;cat.cardAmount=cardAmount;cat.amount=round2(cashAmount+cardAmount);
    } else {
      let tpl=id?state.budgetTemplates.find(x=>x.id===id):null;
      if(state.budgetTemplates.some(x=>x.active!==false&&x.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&x.id!==id)){notify('มีหมวดนี้ใน Template แล้ว');return;}
      if(tpl){tpl.name=name;tpl.icon=icon;tpl.cashAmount=cashAmount;tpl.cardAmount=cardAmount;tpl.amount=round2(cashAmount+cardAmount);tpl.active=true;}
      else {tpl={id:uid(),name,icon,cashAmount,cardAmount,amount:round2(cashAmount+cardAmount),active:true,createdAt:new Date().toISOString()};state.budgetTemplates.push(tpl);}
      if($('applyCurrentMonth').checked && state.monthlyClosings[selectedMonth]?.status!=='closed'){
        const current=getMonthBudget();let target=current.find(x=>x.id===tpl.id);
        if(target){target.name=name;target.icon=icon;target.cashAmount=cashAmount;target.cardAmount=cardAmount;target.amount=round2(cashAmount+cardAmount);}
        else current.push(budgetRow(name,cashAmount,cardAmount,tpl.id,'template',icon));
      }
    }
    const adjusted=syncClosedMonth(selectedMonth);
    if(saveState()){closeDialog('categoryDialog');renderAll();notify(adjusted?'อัปเดตงบและปรับยอด Savings แล้ว':'บันทึกงบแล้ว');}
  });
  $('manageTemplateBtn').addEventListener('click',openTemplateManager);
  $('addCategoryBtn').addEventListener('click',()=>openCategory('template'));
  $('addTemplateCategoryBtn').addEventListener('click',()=>{closeDialog('templateDialog');openCategory('template');});
  $('templateList').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-template]'),remove=e.target.closest('[data-remove-template]');
    if(edit){const t=state.budgetTemplates.find(x=>x.id===edit.dataset.editTemplate);if(t){closeDialog('templateDialog');openCategory('template',t);}}
    if(remove){const t=state.budgetTemplates.find(x=>x.id===remove.dataset.removeTemplate);if(t&&confirm(`นำ “${t.name}” ออกจาก Template สำหรับเดือนใหม่? ข้อมูลเดือนเก่าจะยังอยู่`)){t.active=false;saveState();openTemplateManager();renderAll();notify('นำออกจาก Template แล้ว');}}
  });
  $('budgetCategories').addEventListener('click',e=>{const b=e.target.closest('[data-open-budget]');if(b)renderBudgetDetail(b.dataset.openBudget);});
  $('homeBudgetList').addEventListener('click',e=>{const b=e.target.closest('[data-open-budget]');if(b){switchPage('budgetPage');renderBudgetDetail(b.dataset.openBudget);}});
  $('detailBack').addEventListener('click',()=>switchPage('budgetPage'));
  $('editMonthBudgetBtn').addEventListener('click',()=>{const cat=getMonthBudget().find(x=>x.id===activeCategoryId);if(cat)openCategory('month',cat);});
  $('detailAddExpenseBtn').addEventListener('click',()=>{const cat=getMonthBudget().find(x=>x.id===activeCategoryId);openTransaction(null,null);if(cat){$('txCategory').value=cat.name;}});
  $('addPlanBtn').addEventListener('click',()=>openPlan());$('planRepeat').addEventListener('change',()=>$('planUntilWrap').hidden=$('planRepeat').value==='once');
  $('planForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('planId').value,name=$('planName').value.trim(),category=$('planCategory').value,amount=Number($('planAmount').value),date=$('planDate').value;
    if(!name||!category||!Number.isFinite(amount)||amount<=0||!date){notify('กรุณาตรวจสอบแผนรายจ่าย');return;}
    const plan={id:id||uid(),name,category,amount,date,method:$('planMethod').value,repeat:$('planRepeat').value,until:$('planUntil').value,note:$('planNote').value.trim(),status:'active'};
    if(id){const idx=state.plannedExpenses.findIndex(p=>p.id===id);if(idx>=0)state.plannedExpenses[idx]=plan;else state.plannedExpenses.push(plan);}else state.plannedExpenses.push(plan);
    if(saveState()){closeDialog('planDialog');renderAll();notify('บันทึกแผนรายจ่ายแล้ว');}
  });
  $('plannedList').addEventListener('click',e=>{
    const record=e.target.closest('[data-record-plan]'),edit=e.target.closest('[data-edit-plan]'),cancel=e.target.closest('[data-cancel-plan]');
    if(record){const p=state.plannedExpenses.find(x=>x.id===record.dataset.recordPlan);if(p){const month=record.dataset.occMonth;const day=Math.min(Number(p.date.slice(-2)),monthEnd(month));openTransaction(null,{...p,date:p.repeat==='once'?p.date:`${month}-${String(day).padStart(2,'0')}`,month,category:p.category||p.name});}}
    if(edit){const p=state.plannedExpenses.find(x=>x.id===edit.dataset.editPlan);if(p)openPlan(p);}
    if(cancel){const p=state.plannedExpenses.find(x=>x.id===cancel.dataset.cancelPlan);if(p&&confirm('ยกเลิกแผนรายจ่ายนี้?')){p.status='cancelled';saveState();renderAll();notify('ยกเลิกแผนแล้ว');}}
  });
  $('addAssetBtn').addEventListener('click',()=>openAsset());
  $('assetForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('assetId').value,kind=$('assetKind').value,category=$('assetCategory').value,name=$('assetName').value.trim(),value=Number($('assetValue').value);
    if(!name||!Number.isFinite(value)||value<0){notify('กรุณาตรวจสอบข้อมูลสินทรัพย์');return;}
    const item={id:id||uid(),kind,category,name,value};if(id){const idx=state.assets.findIndex(x=>x.id===id);if(idx>=0)state.assets[idx]=item;}else state.assets.push(item);
    if(saveState()){closeDialog('assetDialog');renderAll();notify('บันทึกข้อมูลแล้ว');}
  });
  $('assetList').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-asset]'),del=e.target.closest('[data-delete-asset]');
    if(edit){const a=state.assets.find(x=>x.id===edit.dataset.editAsset);if(a)openAsset(a);}
    if(del&&confirm('ลบข้อมูลนี้หรือไม่?')){state.assets=state.assets.filter(x=>x.id!==del.dataset.deleteAsset);saveState();renderAll();notify('ลบข้อมูลแล้ว');}
  });
  $('reviewClosingBtn').addEventListener('click',openingClosing);$('confirmClosingBtn').addEventListener('click',()=>{if(confirm('ยืนยันปิดเดือนนี้และบันทึกยอดส่วนเกินเข้า Savings Ledger?'))closeMonth();});
  $('transactionList').addEventListener('click',handleTransactionActions);
  $('detailTransactions').addEventListener('click',handleTransactionActions);
  $('homeRecent').addEventListener('click',handleTransactionActions);
  $('searchInput').addEventListener('input',renderTransactions);$('typeFilter').addEventListener('change',renderTransactions);
  $('exportBtn').addEventListener('click',formatStorageBackup);
  $('importFile').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{const data=JSON.parse(await file.text());validateBackup(data);if(!confirm('นำเข้า Backup และแทนที่ข้อมูล STARK ปัจจุบันหรือไม่?'))return;state=normalizeState(data);if(saveState()){addMonthBudgetIfMissing(selectedMonth);renderAll();notify('นำเข้า Backup สำเร็จ');}}
    catch(err){notify(err.message||'นำเข้า Backup ไม่สำเร็จ');}finally{e.target.value='';}
  });
}
function handleTransactionActions(e) {
  const edit=e.target.closest('[data-edit-tx]'),voidBtn=e.target.closest('[data-void-tx]');
  if(edit){const t=state.transactions.find(x=>x.id===edit.dataset.editTx);if(t)openTransaction(t);}
  if(voidBtn){const t=state.transactions.find(x=>x.id===voidBtn.dataset.voidTx);if(t&&confirm('ยกเลิกรายการนี้? รายการจะยังอยู่ในประวัติ')){
    const month=t.date?.slice(0,7);t.status='VOID';if(t.scheduleId&&t.scheduleMonth)state.completedSchedules=state.completedSchedules.filter(k=>k!==scheduleKey(t.scheduleId,t.scheduleMonth));
    const adjusted=syncClosedMonth(month);saveState();renderAll();notify(adjusted?'ยกเลิกรายการและปรับยอด Savings แล้ว':'ยกเลิกรายการแล้ว');
  }}
}

function init() {
  if(localStorage.getItem(KEY+'_theme')==='dark')document.body.classList.add('dark');
  $('themeIcon').textContent=document.body.classList.contains('dark')?'☀':'◐';
  addMonthBudgetIfMissing(selectedMonth);
  bindEvents();
  syncTxFields();
  renderAll();
}
init();
})();
