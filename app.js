(() => {
'use strict';

// STARK 4.1.3 — Financial OS: validated models, flexible dashboard and Monthly Plan to Actual.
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
  {id:'other',label:'อื่น ๆ',icon:'📦'},
  {id:'retirement',label:'กองทุนเกษียณ / PVD',icon:'🧓'}
];
const DEFAULT_TEMPLATES = [
  ['ค่าใช้จ่ายประจำวัน','🍜',0,0],['Shopping','🛍️',0,0],['ที่อยู่อาศัย','🏠',0,0],
  ['ค่าน้ำ / ค่าไฟ','💡',0,0],['Internet','📶',0,0],['ช่วยเหลือครอบครัว','❤️',0,0],
  ['เดินทาง','🚆',0,0],['Fitness','🏋️',0,0],['ท่องเที่ยว','✈️',0,0],['สุขภาพ','🩺',0,0],['อื่น ๆ','📦',0,0]
];

// Transcribed from JARVIS_STARK_FINAL_AUDITED_2027 (source date Dec 2026).
// Workbook actual-entry ranges were empty; only plan assumptions and reference balances are seeded.
const JARVIS_WORKBOOK_SEED = {
  sourceId:'JARVIS_STARK_FINAL_AUDITED_2027', asOfDate:'2026-12',
  assets:[
    {name:'EGAT Cooperative Savings',category:'cash',value:1050000,assetClass:'Savings',units:null,unitLabel:'',valuationDate:'2026-12'},
    {name:'K-US500X-A(A)',category:'investment',value:285000,assetClass:'Mutual fund',units:18866,unitLabel:'หน่วย',valuationDate:'2026-12'},
    {name:'Gold',category:'gold',value:650000,assetClass:'Gold',units:167,unitLabel:'กรัม',valuationDate:'2026-12'},
    {name:'VOO',category:'investment',value:5900,assetClass:'US equity ETF',units:0.2557973,unitLabel:'หุ้น',valuationDate:'2026-12'},
    {name:'TSM',category:'investment',value:12000,assetClass:'US equity',units:1.0493342,unitLabel:'หุ้น',valuationDate:'2026-12'},
    {name:'SPCX',category:'investment',value:36000,assetClass:'US equity',units:7.27,unitLabel:'หุ้น',valuationDate:'2026-12'},
    {name:'Cash waiting to invest',category:'cash',value:11000,assetClass:'Cash',units:null,unitLabel:'',valuationDate:'2026-12'},
    {name:'Provident Fund (PVD)',category:'retirement',value:800000,assetClass:'Retirement asset',units:null,unitLabel:'',valuationDate:'2026-12',retirementOnly:true}
  ],
  goals:[
    {name:'Wedding – Le Viva',targetAmount:317000,savedAmount:0,targetDate:'2028-01-21',monthlyContribution:null,fundingSource:'Not assigned',sourceNote:'Target date converted from Excel serial 46773.'},
    {name:'Condo renovation',targetAmount:180000,savedAmount:0,targetDate:'',monthlyContribution:15000,fundingSource:'Not assigned',sourceNote:'Workbook assumption: 12 months × ฿15,000; target date not confirmed.'}
  ],
  monthlyPlans:{
    '2027-01':{month:'2027-01',incomePlan:52980,consumptionExpensePlan:35550,investmentPlan:17000,totalOutflowPlan:52550,planSurplus:430,sourceActualStatus:'NO ACTUALS',lines:[
      {name:'Life Insurance (1/4)',amount:9900,group:'Fixed expense'},
      {name:'Car Insurance (1/6)',amount:2200,group:'Fixed expense'},
      {name:'Mobile Internet',amount:630,group:'Fixed expense'},
      {name:'Home Internet',amount:320,group:'Fixed expense'},
      {name:'Netflix',amount:500,group:'Fixed expense'},
      {name:'Fitness',amount:2000,group:'Fixed expense'},
      {name:'Family Spending',amount:4000,group:'Fixed expense'},
      {name:'Daily Expense (budget)',amount:8000,group:'Variable expense'},
      {name:'Credit Card Spending (budget)',amount:8000,group:'Variable expense'},
      {name:'K-US500X-A(A)',amount:10000,group:'Savings / investment'},
      {name:'EGAS Saving',amount:7000,group:'Savings / investment'}
    ]},
    '2027-02':{month:'2027-02',incomePlan:51000,consumptionExpensePlan:35550,investmentPlan:17000,totalOutflowPlan:52550,planSurplus:-1550,sourceActualStatus:'NO ACTUALS',lines:[
      {name:'Life Insurance (2/4)',amount:9900,group:'Fixed expense'},
      {name:'Car Insurance (2/6)',amount:2200,group:'Fixed expense'},
      {name:'Mobile Internet',amount:630,group:'Fixed expense'},
      {name:'Home Internet',amount:320,group:'Fixed expense'},
      {name:'Netflix',amount:500,group:'Fixed expense'},
      {name:'Fitness',amount:2000,group:'Fixed expense'},
      {name:'Family Spending',amount:4000,group:'Fixed expense'},
      {name:'Daily Expense (budget)',amount:8000,group:'Variable expense'},
      {name:'Credit Card Spending (budget)',amount:8000,group:'Variable expense'},
      {name:'K-US500X-A(A)',amount:10000,group:'Savings / investment'},
      {name:'EGAS Saving',amount:7000,group:'Savings / investment'}
    ]}
  },
  retirement:{currentAge:34,targetAge:55,startingCapital:800000,monthlyContribution:17000,annualReturn:0.05,inflation:0.025,inheritance:0,source:'Workbook assumptions; starting capital is not total Net Worth.'},
  reconciliation:{liabilitiesVerified:false,openingCashVerified:false,openingCardDebtVerified:false}
};
const blankState = () => ({
  schemaVersion:SCHEMA, transactions:[], budgets:{}, assets:[], plannedExpenses:[], completedSchedules:[],
  budgetTemplates:[], monthlyBudgets:{}, savingsLedger:[], monthlyClosings:{}, portfolioHoldings:[], goals:[], monthlyPlans:{},
  retirementAssumptions:null, workbookImportHistory:[], workbookMeta:null,
  uiPreferences:{dashboard:{preset:'simple',visible:{...DASHBOARD_PRESETS.simple},collapsed:{...DASHBOARD_COLLAPSE_DEFAULTS}}}, updatedAt:new Date().toISOString()
});
const safeArray = x => Array.isArray(x) ? x : [];
const escapeHtml = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = s => String(s||'category').toLowerCase().replace(/[^a-z0-9ก-๙]+/g,'-').replace(/^-|-$/g,'').slice(0,35) || 'category';
const round2 = n => Math.round((Number(n)||0)*100)/100;
const isRecord = x => !!x && typeof x==='object' && !Array.isArray(x);
function validMonth(value) { return typeof value==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value); }
function validDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===value;
}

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
  if(!isRecord(row)) throw new Error('โครงสร้างหมวดงบไม่ถูกต้อง');
  const cash=row.cashAmount!==undefined?Number(row.cashAmount||0):Number(row.amount||0);
  const card=row.cardAmount!==undefined?Number(row.cardAmount||0):0;
  return {...row,cashAmount:round2(cash),cardAmount:round2(card),amount:round2(cash+card),icon:row.icon||iconFor(row.name)};
}
function legacyRowsForMonth(raw,month) {
  const legacy=raw.budgets?.[month];
  if(legacy && (Array.isArray(legacy.cash)||Array.isArray(legacy.card))) return legacyMonthBudget(legacy);
  return safeArray(raw.monthlyBudgets?.[month]).map(row=>({name:row.name,cashAmount:row.cashAmount!==undefined?row.cashAmount:Number(row.amount||0),cardAmount:Number(row.cardAmount||0),id:row.id,icon:row.icon}));
}
const PLAN_GROUPS = ['Fixed expense','Variable expense','Savings / investment'];
const PORTFOLIO_CATEGORIES = ['cash','investment','gold'];
const DASHBOARD_SECTION_KEYS = ['networth','cashflow','allocation','forecast','categories','planned','recent','modules','trends'];
const DASHBOARD_COLLAPSE_DEFAULTS = {actualBreakdown:true,forecast:true,categories:true,planned:true,recent:true,modules:true,trends:true};
const DASHBOARD_PRESETS = {
  simple:{networth:true,cashflow:true,allocation:true,forecast:true,categories:true,planned:false,recent:false,modules:true,trends:false},
  full:{networth:true,cashflow:true,allocation:true,forecast:true,categories:true,planned:true,recent:true,modules:true,trends:true},
  wealth:{networth:true,cashflow:false,allocation:false,forecast:false,categories:false,planned:false,recent:false,modules:true,trends:true}
};
function normalizeMonthlyPlans(raw) {
  if(!isRecord(raw)) return {};
  const usedIds=new Set();
  return Object.fromEntries(Object.entries(raw).map(([month,plan])=>{
    const safePlan=isRecord(plan)?plan:{};
    const lines=safeArray(safePlan.lines).filter(isRecord).map(line=>{
      let id=String(line.id||'');if(!id||usedIds.has(id))id=uid();usedIds.add(id);
      return {...line,id,name:String(line.name||'').trim(),amount:round2(line.amount),group:PLAN_GROUPS.includes(line.group)?line.group:'Variable expense'};
    });
    const incomePlan=round2(safePlan.incomePlan),consumptionExpensePlan=round2(lines.filter(x=>x.group!=='Savings / investment').reduce((sum,x)=>sum+x.amount,0)),investmentPlan=round2(lines.filter(x=>x.group==='Savings / investment').reduce((sum,x)=>sum+x.amount,0)),totalOutflowPlan=round2(consumptionExpensePlan+investmentPlan);
    return [month,{...safePlan,month:safePlan.month||month,incomePlan,consumptionExpensePlan,investmentPlan,totalOutflowPlan,planSurplus:round2(incomePlan-totalOutflowPlan),lines}];
  }));
}
function normalizeUiPreferences(raw) {
  const dashboard=isRecord(raw?.dashboard)?raw.dashboard:{};
  const hasVisibility=isRecord(dashboard.visible)&&Object.keys(dashboard.visible).length>0;
  const preset=['simple','full','wealth','custom'].includes(dashboard.preset)?dashboard.preset:(hasVisibility?'custom':'simple');
  return {
    dashboard:{
      preset,
      visible:isRecord(dashboard.visible)?{...DASHBOARD_PRESETS.simple,...dashboard.visible}:{...DASHBOARD_PRESETS.simple},
      collapsed:isRecord(dashboard.collapsed)?{...DASHBOARD_COLLAPSE_DEFAULTS,...dashboard.collapsed}:{...DASHBOARD_COLLAPSE_DEFAULTS}
    }
  };
}
function syncPortfolioHoldingForAsset(asset) {
  if(!asset?.id)return;
  if(!Array.isArray(state.portfolioHoldings))state.portfolioHoldings=[];
  const index=state.portfolioHoldings.findIndex(h=>h.assetId===asset.id || (!h.assetId&&categoryKey(h.name)===categoryKey(asset.name)&&(!h.category||h.category===(asset.category||'other'))));
  const eligible=asset.kind==='asset'&&PORTFOLIO_CATEGORIES.includes(asset.category||'other');
  if(!eligible){if(index>=0)state.portfolioHoldings.splice(index,1);return;}
  const holding={id:index>=0?state.portfolioHoldings[index].id:uid(),name:asset.name,assetId:asset.id,category:asset.category||'other',assetClass:asset.assetClass||'',units:asset.units??null,unitLabel:asset.unitLabel||'',reportedValue:Number(asset.value||0),valuationDate:asset.valuationDate||asset.asOfDate||'',source:asset.source||'manual'};
  if(index>=0)state.portfolioHoldings[index]={...state.portfolioHoldings[index],...holding};
  else state.portfolioHoldings.push(holding);
}
function reconcilePortfolioHoldings() {
  const before=JSON.stringify(safeArray(state.portfolioHoldings));
  for(const asset of safeArray(state.assets))syncPortfolioHoldingForAsset(asset);
  return before!==JSON.stringify(safeArray(state.portfolioHoldings));
}
function auditStateModels() {
  const warnings=[];
  const assets=safeArray(state.assets),holdings=safeArray(state.portfolioHoldings),goals=safeArray(state.goals),plans=isRecord(state.monthlyPlans)?state.monthlyPlans:{},transactions=safeArray(state.transactions),templates=safeArray(state.budgetTemplates),monthlyBudgets=isRecord(state.monthlyBudgets)?state.monthlyBudgets:{},planned=safeArray(state.plannedExpenses),closings=isRecord(state.monthlyClosings)?state.monthlyClosings:{},ledger=safeArray(state.savingsLedger),completed=safeArray(state.completedSchedules),history=safeArray(state.workbookImportHistory);
  const assetIds=new Set(assets.map(a=>a?.id).filter(Boolean)),plannedIds=new Set(planned.map(p=>p?.id).filter(Boolean)),templateIds=new Set(templates.map(t=>t?.id).filter(Boolean));
  const seenAssets=new Set(),seenHoldingAssetIds=new Set(),seenHoldingIds=new Set(),seenPlanLineIds=new Set();
  for(const asset of assets){
    if(!asset||typeof asset!=='object')continue;
    if(!['asset','debt'].includes(asset.kind))warnings.push(`สินทรัพย์/หนี้สิน “${asset.name||'ไม่ระบุชื่อ'}” ไม่มีประเภท Asset / Debt ที่ถูกต้อง`);
    if(!Number.isFinite(Number(asset.value)))warnings.push(`สินทรัพย์/หนี้สิน “${asset.name||'ไม่ระบุชื่อ'}” ไม่มีมูลค่าตัวเลขที่ตรวจสอบได้`);
    const key=`${asset.kind||'asset'}|${categoryKey(asset.name)}`;
    if(seenAssets.has(key))warnings.push(`มีชื่อสินทรัพย์/หนี้สินซ้ำ: ${asset.name}`); else seenAssets.add(key);
  }
  for(const holding of holdings){
    if(!holding||typeof holding!=='object')continue;
    if(holding.id&&seenHoldingIds.has(holding.id))warnings.push(`Portfolio Holding มี ID ซ้ำ: ${holding.id}`);else if(holding.id)seenHoldingIds.add(holding.id);
    if(holding.assetId){
      if(!assetIds.has(holding.assetId))warnings.push(`Portfolio Holding “${holding.name}” ไม่มีสินทรัพย์ต้นทาง`);
      else {
        if(seenHoldingAssetIds.has(holding.assetId))warnings.push(`สินทรัพย์ ${holding.name} ถูกเชื่อมกับ Portfolio Holdings มากกว่าหนึ่งรายการ`);else seenHoldingAssetIds.add(holding.assetId);
        const asset=assets.find(a=>a?.id===holding.assetId);
        if(asset&&(asset.kind!=='asset'||!PORTFOLIO_CATEGORIES.includes(asset.category||'other')))warnings.push(`Portfolio Holding “${holding.name}” ไม่ตรงประเภทสินทรัพย์ต้นทาง`);
        if(asset&&Math.abs(Number(holding.reportedValue||0)-Number(asset.value||0))>0.01)warnings.push(`มูลค่า Portfolio “${holding.name}” ไม่ตรงกับสินทรัพย์ต้นทาง`);
      }
    }
  }
  for(const goal of goals){
    if(!goal||typeof goal!=='object')continue;
    if(goal.targetDate&&!validDate(goal.targetDate))warnings.push(`เป้าหมาย “${goal.name}” มีวันที่เป้าหมายไม่ถูกต้อง`);
    if(Number(goal.savedAmount||0)>Number(goal.targetAmount||0))warnings.push(`เป้าหมาย “${goal.name}” มียอดสะสมมากกว่าเป้าหมาย`);
  }
  for(const [month,plan] of Object.entries(plans)){
    if(!isRecord(plan)){warnings.push(`Monthly Plan ${month} ไม่มีข้อมูลในรูปแบบ Object`);continue;}
    if(!validMonth(month)||plan.month!==month)warnings.push(`Monthly Plan ${month} มีเดือนอ้างอิงไม่ตรงกัน`);
    const ids=new Set();let consumption=0,investment=0;
    for(const line of safeArray(plan.lines)){
      if(!isRecord(line)){warnings.push(`Monthly Plan ${month} มีรายการที่ไม่ใช่ Object`);continue;}
      if(!line.id||ids.has(line.id))warnings.push(`Monthly Plan ${month} มีรหัสรายการว่างหรือซ้ำ`);ids.add(line.id);
      if(line.id&&seenPlanLineIds.has(line.id))warnings.push(`Monthly Plan มีรหัสรายการซ้ำข้ามเดือน: ${line.id}`);else if(line.id)seenPlanLineIds.add(line.id);
      if(!String(line.name||'').trim()||!Number.isFinite(Number(line.amount))||Number(line.amount)<0||!PLAN_GROUPS.includes(line.group))warnings.push(`Monthly Plan ${month} มีรายละเอียดรายการไม่ถูกต้อง`);
      if(line.group==='Savings / investment')investment+=Number(line.amount||0);else consumption+=Number(line.amount||0);
    }
    const total=round2(consumption+investment),surplus=round2(Number(plan.incomePlan||0)-total);
    if(plan.totalOutflowPlan!==undefined&&Math.abs(Number(plan.totalOutflowPlan)-total)>0.01)warnings.push(`ยอด Total Outflow ของ Monthly Plan ${month} ไม่ตรงกับรายการย่อย`);
    if(plan.consumptionExpensePlan!==undefined&&Math.abs(Number(plan.consumptionExpensePlan)-consumption)>0.01)warnings.push(`ยอด Consumption Plan ของ ${month} ไม่ตรงกับรายการย่อย`);
    if(plan.investmentPlan!==undefined&&Math.abs(Number(plan.investmentPlan)-investment)>0.01)warnings.push(`ยอด Savings / Investment Plan ของ ${month} ไม่ตรงกับรายการย่อย`);
    if(plan.planSurplus!==undefined&&Math.abs(Number(plan.planSurplus)-surplus)>0.01)warnings.push(`ยอด Plan Surplus ของ ${month} ไม่ตรงกับสูตร`);
  }
  for(const tx of transactions){if(tx?.scheduleId&&!plannedIds.has(tx.scheduleId))warnings.push(`ธุรกรรม ${tx.id||''} อ้างถึง Planned ที่ไม่พบ`);}
  for(const schedule of completed){
    if(typeof schedule!=='string'||!schedule.includes('|')){warnings.push('Completed Schedules มีรูปแบบข้อมูลไม่ถูกต้อง');continue;}
    const split=schedule.lastIndexOf('|'),id=schedule.slice(0,split);
    if(id&&!plannedIds.has(id))warnings.push(`Completed Schedule อ้างถึง Planned ที่ไม่พบ: ${id}`);
  }
  for(const [month,rows] of Object.entries(monthlyBudgets)){
    for(const row of safeArray(rows))if(row?.templateId&&!templateIds.has(row.templateId))warnings.push(`Budget ${month} อ้างถึง Template ที่ไม่พบ: ${row.name||row.templateId}`);
  }
  for(const entry of ledger){
    const rows=monthlyBudgets[entry?.month];
    if(Array.isArray(rows)&&!rows.some(row=>row.id===entry.categoryId))warnings.push(`Savings Ledger ${entry.month} อ้างถึงหมวดงบที่ไม่พบ: ${entry.categoryName||entry.categoryId}`);
    if(entry?.closingId&&!closings[entry.month])warnings.push(`Savings Ledger ${entry.month} อ้างถึง Closing ที่ไม่พบ`);
  }
  const sourceIds=new Set();for(const item of history){if(item?.sourceId&&sourceIds.has(item.sourceId))warnings.push(`Workbook Import History ซ้ำ: ${item.sourceId}`);else if(item?.sourceId)sourceIds.add(item.sourceId);}
  if(state.retirementAssumptions&&!validateRetirementAssumptions(state.retirementAssumptions).valid)warnings.push(`Retirement Assumptions ไม่ถูกต้อง: ${validateRetirementAssumptions(state.retirementAssumptions).message}`);
  return {warnings,counts:{transactions:transactions.length,legacyBudgetMonths:Object.keys(isRecord(state.budgets)?state.budgets:{}).length,budgetTemplates:templates.length,monthlyBudgetMonths:Object.keys(monthlyBudgets).length,plannedExpenses:planned.length,completedSchedules:completed.length,assets:assets.length,portfolioHoldings:holdings.length,goals:goals.length,monthlyPlans:Object.keys(plans).length,monthlyPlanLines:Object.values(plans).reduce((n,p)=>n+safeArray(p?.lines).length,0),monthlyClosings:Object.keys(closings).length,savingsLedger:ledger.length,workbookImports:history.length,workbookMeta:isRecord(state.workbookMeta)?1:0,retirementAssumptions:isRecord(state.retirementAssumptions)?1:0,dashboardPreferences:isRecord(state.uiPreferences?.dashboard)?1:0}};
}
function dashboardPreferences() {
  if(!isRecord(state.uiPreferences))state.uiPreferences=normalizeUiPreferences(null);
  if(!isRecord(state.uiPreferences.dashboard))state.uiPreferences.dashboard=normalizeUiPreferences(null).dashboard;
  return state.uiPreferences.dashboard;
}
function applyDashboardPreferences() {
  const prefs=dashboardPreferences();
  document.querySelectorAll('[data-dashboard-section]').forEach(el=>{
    const key=el.dataset.dashboardSection;
    el.hidden=prefs.visible[key]===false;
  });
  document.querySelectorAll('[data-dashboard-toggle]').forEach(input=>{
    input.checked=prefs.visible[input.dataset.dashboardToggle]!==false;
  });
  document.querySelectorAll('[data-dashboard-collapse]').forEach(el=>{
    const key=el.dataset.dashboardCollapse;
    if(Object.prototype.hasOwnProperty.call(prefs.collapsed,key))el.open=!prefs.collapsed[key];
    else if(Object.prototype.hasOwnProperty.call(DASHBOARD_COLLAPSE_DEFAULTS,key))el.open=!DASHBOARD_COLLAPSE_DEFAULTS[key];
  });
  document.querySelectorAll('[data-dashboard-preset]').forEach(button=>{
    const selected=button.dataset.dashboardPreset===(prefs.preset||'custom');
    button.classList.toggle('is-selected',selected);button.setAttribute('aria-pressed',String(selected));
  });
}
function applyDashboardPreset(preset,persist=true) {
  if(!DASHBOARD_PRESETS[preset])return false;
  const previous=JSON.stringify(state.uiPreferences||{}),prefs=dashboardPreferences();prefs.preset=preset;prefs.visible={...DASHBOARD_PRESETS[preset]};
  if(preset==='full')prefs.collapsed={actualBreakdown:false,forecast:false,categories:false,planned:false,recent:false,modules:false,trends:false};
  else prefs.collapsed={...DASHBOARD_COLLAPSE_DEFAULTS};
  if(persist&&!saveState()){state.uiPreferences=JSON.parse(previous);applyDashboardPreferences();return false;}
  applyDashboardPreferences();return true;
}
function saveDashboardCollapseState(key,isOpen,element=null) {
  if(!key)return;
  const collapsed=dashboardPreferences().collapsed,previous=collapsed[key];
  collapsed[key]=!isOpen;
  if(!saveState()){
    if(previous===undefined)delete collapsed[key];else collapsed[key]=previous;
    if(element)element.open=previous===undefined?!DASHBOARD_COLLAPSE_DEFAULTS[key]:!previous;
  }
}
function renderModelIntegrity() {
  const report=auditStateModels();
  setText('modelIntegrityStatus',report.warnings.length?`ต้องตรวจสอบ ${report.warnings.length} จุด`:'โครงสร้างข้อมูลหลักพร้อมใช้งาน · ไม่พบความสัมพันธ์ผิดปกติ');
  const labels=[['transactions','ธุรกรรม'],['legacyBudgetMonths','งบเดิม'],['budgetTemplates','Budget Templates'],['monthlyBudgetMonths','เดือนที่มีงบ'],['plannedExpenses','Planned'],['completedSchedules','Planned ที่ปิดแล้ว'],['assets','สินทรัพย์ / หนี้สิน'],['portfolioHoldings','Portfolio Holdings'],['goals','เป้าหมาย'],['monthlyPlans','Monthly Plans'],['monthlyPlanLines','รายการแผนรายเดือน'],['monthlyClosings','เดือนที่ปิดบัญชี'],['savingsLedger','Savings Ledger'],['workbookImports','ประวัติ Workbook'],['workbookMeta','Workbook Metadata'],['retirementAssumptions','Retirement Model'],['dashboardPreferences','Dashboard Preferences']];
  $('modelIntegrityCounts').innerHTML=labels.map(([key,label])=>`<div class="integrity-count"><span>${label}</span><b>${report.counts[key]}</b></div>`).join('');
  $('modelIntegrityWarnings').innerHTML=report.warnings.length?report.warnings.map(w=>`<div class="integrity-warning">⚠ ${escapeHtml(w)}</div>`).join(''):'<div class="integrity-ok">✓ ไม่พบรายการที่ขาดความสัมพันธ์ใน Model สำคัญ</div>';
}

function migrateLegacyState(old) {
  const next=blankState();
  next.transactions=safeArray(old.transactions).map(t=>({...t,id:t.id||uid(),incomeClass:t.incomeClass||'regular'}));
  next.budgets=old.budgets&&typeof old.budgets==='object'?old.budgets:{};
  next.assets=safeArray(old.assets).map(a=>({...a,id:a.id||uid()}));
  next.plannedExpenses=safeArray(old.plannedExpenses).map(p=>({...p,id:p.id||uid(),category:p.category||p.name||'อื่น ๆ'}));
  next.completedSchedules=safeArray(old.completedSchedules);
  next.portfolioHoldings=safeArray(old.portfolioHoldings).map(x=>({...x,id:x.id||uid()}));
  next.goals=safeArray(old.goals).map(x=>({...x,id:x.id||uid()}));
  next.monthlyPlans=normalizeMonthlyPlans(old.monthlyPlans);
  next.retirementAssumptions=isRecord(old.retirementAssumptions)?{...old.retirementAssumptions}:null;
  next.workbookImportHistory=safeArray(old.workbookImportHistory);next.workbookMeta=isRecord(old.workbookMeta)?old.workbookMeta:null;
  next.uiPreferences=normalizeUiPreferences(old.uiPreferences);
  next.savingsLedger=safeArray(old.savingsLedger).map(x=>({...x,id:x.id||uid(),channel:x.channel||'cash'}));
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
  validateBackup(raw);
  if(Number(raw.schemaVersion)<SCHEMA) return migrateLegacyState(raw);
  const s=blankState();
  const normalized={...s,...raw,schemaVersion:SCHEMA,
    transactions:safeArray(raw.transactions).map(x=>({...x,id:x.id||uid(),incomeClass:x.incomeClass||'regular'})),
    budgets:isRecord(raw.budgets)?raw.budgets:{},
    assets:safeArray(raw.assets).map(x=>({...x,id:x.id||uid()})),
    plannedExpenses:safeArray(raw.plannedExpenses).map(x=>({...x,id:x.id||uid(),category:x.category||x.name||'อื่น ๆ'})),
    completedSchedules:safeArray(raw.completedSchedules),
    budgetTemplates:safeArray(raw.budgetTemplates).map(x=>normalizeBudgetRow({...x,id:x.id||uid()})),
    monthlyBudgets:isRecord(raw.monthlyBudgets)?Object.fromEntries(Object.entries(raw.monthlyBudgets).map(([m,rows])=>[m,rows.map(x=>normalizeBudgetRow({...x,id:x.id||uid()}))])):{},
    savingsLedger:safeArray(raw.savingsLedger).map(x=>({...x,id:x.id||uid(),channel:x.channel||'cash'})),
    monthlyClosings:isRecord(raw.monthlyClosings)?raw.monthlyClosings:{},
    portfolioHoldings:safeArray(raw.portfolioHoldings).map(x=>({...x,id:x.id||uid()})),
    goals:safeArray(raw.goals).map(x=>({...x,id:x.id||uid()})),
    monthlyPlans:normalizeMonthlyPlans(raw.monthlyPlans),
    uiPreferences:normalizeUiPreferences(raw.uiPreferences),
    retirementAssumptions:isRecord(raw.retirementAssumptions)?{...raw.retirementAssumptions}:null,
    workbookImportHistory:safeArray(raw.workbookImportHistory),
    workbookMeta:isRecord(raw.workbookMeta)?raw.workbookMeta:null,
    updatedAt:raw.updatedAt||new Date().toISOString()};
  if(!normalized.budgetTemplates.length&&!Object.keys(normalized.monthlyBudgets).length)normalized.budgetTemplates=makeDefaultTemplates();
  return normalized;
}
let state = blankState();
let selectedMonth = monthToday();
let activeCategoryId = null;
let pendingScheduleLink = null;
let pendingMonthlyPlanLink = null;
let toastTimer = null;
let startupNotice = '';
let quickShowAllCategories = false;

try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && [3,4,5].includes(Number(parsed.schemaVersion))) {
      state = normalizeState(parsed);
      if (Number(parsed.schemaVersion)<SCHEMA) localStorage.setItem(KEY+'_pre_311_backup_v'+parsed.schemaVersion,raw);
      if(JSON.stringify(parsed)!==JSON.stringify(state)&&!saveState())startupNotice='ปรับโครงสร้างข้อมูลเดิมแล้ว แต่บันทึกการอัปเกรดไม่สำเร็จ กรุณาดาวน์โหลด Backup และตรวจพื้นที่จัดเก็บ';
    } else {
      localStorage.setItem(KEY+'_recovery_'+Date.now(),raw);
      startupNotice='พบข้อมูลเดิมที่ไม่รองรับเวอร์ชันนี้ ระบบเก็บสำเนา Recovery ไว้แล้วและเริ่มด้วยข้อมูลว่าง';
    }
  } else {
    state = blankState();
    state.budgetTemplates = makeDefaultTemplates();
  }
} catch (e) {
  try { const raw=localStorage.getItem(KEY); if(raw) localStorage.setItem(KEY+'_recovery_'+Date.now(),raw); } catch (_) {}
  state = blankState(); state.budgetTemplates = makeDefaultTemplates();
  startupNotice='พบข้อมูลในเครื่องที่อ่านไม่ได้ ระบบเก็บสำเนา Recovery เท่าที่ทำได้และเริ่มด้วยข้อมูลว่าง กรุณาตรวจสอบ Backup ก่อนบันทึกข้อมูลใหม่';
}
reconcileClosedMonthsOnStartup();
if(reconcilePortfolioHoldings()&&!saveState())startupNotice=startupNotice?`${startupNotice} · ปรับข้อมูล Portfolio ในหน่วยความจำแล้ว แต่บันทึกไม่สำเร็จ กรุณา Backup`:'ปรับ Portfolio Holdings ให้เชื่อมกับสินทรัพย์ต้นทางแล้ว แต่บันทึกไม่สำเร็จ กรุณา Backup';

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
function monthlyPlanLinePresentation(name,group) {
  const value=String(name||'').toLocaleLowerCase();
  const rules=[
    [/life\s*insurance|ประกันชีวิต/,'🛡️','ประกันชีวิต'],
    [/car\s*insurance|ประกันรถ|ประกันภัยรถ/,'🚗','ประกันรถยนต์'],
    [/health\s*insurance|ประกันสุขภาพ|ค่ารักษา|medical|doctor|โรงพยาบาล/,'🩺','สุขภาพและการรักษา'],
    [/insurance|ประกัน/,'🛡️','ประกันภัย'],
    [/mobile\s*internet|โทรศัพท์|มือถือ|ค่าโทร|sim|mobile/,'📱','มือถือและเครือข่าย'],
    [/home\s*internet|broadband|wifi|wi-?fi|อินเทอร์เน็ตบ้าน|เน็ตบ้าน/,'🌐','อินเทอร์เน็ตบ้าน'],
    [/internet|อินเทอร์เน็ต|อินเตอร์เน็ต|ค่าเน็ต/,'📶','อินเทอร์เน็ต'],
    [/netflix|streaming|disney|youtube premium|spotify|สมาชิก|subscription/,'🎬','สมาชิกและสตรีมมิง'],
    [/fitness|gym|ฟิตเนส|ออกกำลัง|กีฬา/,'🏋️','ฟิตเนสและกีฬา'],
    [/family|ครอบครัว|ช่วยเหลือ|แม่|พ่อ/,'❤️','ครอบครัว'],
    [/fuel|gasoline|petrol|น้ำมัน|เติมน้ำมัน/,'⛽','เชื้อเพลิง'],
    [/car|vehicle|รถยนต์|รถ/,'🚗','ยานพาหนะ'],
    [/rent|mortgage|condo|housing|บ้าน|ที่อยู่อาศัย|ค่าส่วนกลาง/,'🏠','ที่อยู่อาศัย'],
    [/electric|electricity|ไฟฟ้า|ค่าไฟ/,'💡','ค่าไฟฟ้า'],
    [/water|ค่าน้ำ/,'💧','ค่าน้ำ'],
    [/food|meal|กิน|อาหาร|ค่าใช้จ่ายประจำวัน|daily spending/,'🍜','อาหารและค่าใช้จ่ายประจำวัน'],
    [/shopping|shop|ช้อป|ซื้อของ/,'🛍️','ช้อปปิง'],
    [/travel|trip|เที่ยว|ท่องเที่ยว|โรงแรม|ที่พัก/,'✈️','ท่องเที่ยว'],
    [/transport|commute|เดินทาง|bts|รถไฟ|ขนส่ง/,'🚆','การเดินทาง'],
    [/gold|ทองคำ|ทอง/,'🪙','ทองคำ'],
    [/pvd|provident|กองทุนสำรองเลี้ยงชีพ/,'🏦','กองทุนสำรองเลี้ยงชีพ'],
    [/k-us|fund|mutual fund|กองทุน|voo|tsm|spcx|ลงทุน|investment/,'📈','การลงทุน'],
    [/saving|ออม|เงินสำรอง|เงินฉุกเฉิน/,'🐷','เงินออม']
  ];
  for(const [pattern,icon,label] of rules)if(pattern.test(value))return {icon,label};
  if(group==='Savings / investment')return {icon:'📈',label:'ออม / ลงทุน'};
  if(group==='Fixed expense')return {icon:'📌',label:'ค่าใช้จ่ายประจำ'};
  return {icon:'🧺',label:'ค่าใช้จ่ายผันแปร'};
}
function actual(t) { return String(t.status||'ACTUAL').toUpperCase()==='ACTUAL'; }
function visibleTransaction(t,includeVoided=false) { return includeVoided||String(t.status||'ACTUAL').toUpperCase()!=='VOID'; }
function monthTransactions(month=selectedMonth) { return state.transactions.filter(t=>t.date?.slice(0,7)===month); }
function addMonthBudgetIfMissing(month) {
  if (!validMonth(month)) return false;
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
  if(!validMonth(month)) return [];
  const [year,mon]=month.split('-').map(Number), endDay=monthEnd(month), out=[];
  for (const p of state.plannedExpenses) {
    if (p.status==='cancelled') continue;
    if(!validDate(p.date)) continue;
    const start=new Date(`${p.date}T12:00:00`); if (Number.isNaN(start.getTime())) continue;
    const until=p.until&&validDate(p.until)?new Date(`${p.until}T12:00:00`):null;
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
  const forecastCashOver=rows.reduce((s,r)=>s+Math.max(0,r.cash.planned-r.cash.remaining),0);
  const forecastCardOver=rows.reduce((s,r)=>s+Math.max(0,r.card.planned-r.card.remaining),0);
  const envelopes=rows.flatMap(r=>[r.cash,r.card]);
  const surplus=envelopes.reduce((s,x)=>s+Math.max(0,x.remaining),0),over=envelopes.reduce((s,x)=>s+Math.max(0,-x.remaining),0),overCount=envelopes.filter(x=>x.over).length;
  return {cats,rows,total,cashTotal,cardTotal,actual:actualValue,cashActual,cardActual,planned,plannedCash,plannedCard,surplus,over,overCount,forecast:actualValue+planned,forecastCashRemaining,forecastCardRemaining,forecastCashOver,forecastCardOver,unbudgetedPlanned:unbudgetedPlannedCash+unbudgetedPlannedCard,unbudgetedActual:unbudgetedActualCash+unbudgetedActualCard,unbudgetedPlannedCash,unbudgetedPlannedCard,unbudgetedActualCash,unbudgetedActualCard,unbudgetedPlanCount:unbudgetedPlans.length};
}
function hasUnbudgetedCash(stats) { return Number(stats?.unbudgetedPlannedCash||0)+Number(stats?.unbudgetedActualCash||0)>0.004; }
function isBudgetedCategory(month,category) {
  const rows=Array.isArray(state.monthlyBudgets[month])?state.monthlyBudgets[month]:[];
  return rows.some(row=>categoryKey(row.name)===categoryKey(category));
}
function closedMonthHasUnbudgetedCash(month) {
  const rows=Array.isArray(state.monthlyBudgets[month])?state.monthlyBudgets[month]:[];
  const names=new Set(rows.map(row=>categoryKey(row.name)));
  const unbudgetedActual=monthTransactions(month).some(t=>actual(t)&&t.type==='expense'&&t.method!=='card'&&!names.has(categoryKey(t.category)));
  const unbudgetedPlanned=occurrencesForMonth(month).some(p=>paymentChannel(p.method)==='cash'&&!names.has(categoryKey(p.category||p.name)));
  return unbudgetedActual||unbudgetedPlanned;
}
function hasUnbudgetedClosedCashPlan(planId) {
  return Object.keys(state.monthlyClosings).some(month=>state.monthlyClosings[month]?.status==='closed'&&occurrencesForMonth(month).some(p=>p.id===planId&&paymentChannel(p.method)==='cash'&&!isBudgetedCategory(month,p.category||p.name)));
}
function ledgerBalance(month,categoryId,channel='cash') {
  return round2(state.savingsLedger.filter(x=>x.month===month&&x.categoryId===categoryId&&(x.channel||'cash')===channel).reduce((s,x)=>s+Number(x.amount||0),0));
}
function syncClosedMonth(month) {
  const closing=state.monthlyClosings[month];if(!closing||closing.status!=='closed')return false;
  // Never auto-create a missing historical budget from today's Template while reconciling a closed month.
  const cats=Array.isArray(state.monthlyBudgets[month])?getMonthBudget(month):[];
  // If new/legacy unbudgeted Cash/Bank activity exists in a closed month, preserve its last known cash ledger.
  // Do not silently overstate or guess an allocation; mark the closing for user review instead.
  const needsReview=closedMonthHasUnbudgetedCash(month);
  const keys=new Set();
  for(const cat of cats){keys.add(`${cat.id}|cash`);keys.add(`${cat.id}|card`);}
  for(const entry of state.savingsLedger.filter(x=>x.month===month))keys.add(`${entry.categoryId}|${entry.channel||'cash'}`);
  let changed=false;
  for(const key of keys){
    const splitAt=key.lastIndexOf('|'),id=key.slice(0,splitAt),channel=key.slice(splitAt+1),cat=cats.find(c=>c.id===id),prior=state.savingsLedger.find(x=>x.month===month&&x.categoryId===id&&(x.channel||'cash')===channel);
    // If an old closed month has no stored budget, preserve its historical Cash ledger rather than inventing a budget.
    const desired=channel==='card'?0:needsReview?ledgerBalance(month,id,'cash'):cat?Math.max(0,budgetAmount(cat,'cash')-categoryActual(id,'cash',month)-categoryPlanned(id,'cash',month)):ledgerBalance(month,id,'cash');
    const current=ledgerBalance(month,id,channel),delta=round2(desired-current);
    if(Math.abs(delta)>=0.01){state.savingsLedger.push({id:uid(),month,categoryId:id,categoryName:cat?.name||prior?.categoryName||'หมวดเดิม',channel,amount:delta,kind:closing.initialSyncDone||prior?'adjustment':'surplus',closingId:closing.id,createdAt:new Date().toISOString()});changed=true;}
  }
  const transferAmount=round2(state.savingsLedger.filter(x=>x.month===month&&(x.channel||'cash')==='cash').reduce((s,x)=>s+Number(x.amount||0),0));
  const plannedReserve=round2(cats.reduce((s,cat)=>s+categoryPlanned(cat.id,'cash',month),0));
  if(Math.abs(Number(closing.transferAmount||0)-transferAmount)>=0.01||Math.abs(Number(closing.plannedReserve||0)-plannedReserve)>=0.01||!closing.initialSyncDone||closing.needsReview!==needsReview)changed=true;
  closing.transferAmount=transferAmount;closing.plannedReserve=plannedReserve;closing.needsReview=needsReview;closing.initialSyncDone=true;
  if(changed)closing.adjustedAt=new Date().toISOString();
  return changed;
}
function syncClosedMonths(months) {
  let changed=false;
  for (const month of new Set((Array.isArray(months)?months:[]).filter(validMonth))) changed = syncClosedMonth(month) || changed;
  return changed;
}
function syncScheduleCompletion(scheduleRef,type,status) {
  if(!scheduleRef?.id||!validMonth(scheduleRef.month))return;
  const key=scheduleKey(scheduleRef.id,scheduleRef.month);
  state.completedSchedules=state.completedSchedules.filter(x=>x!==key);
  if(type==='expense'&&String(status||'').toUpperCase()==='ACTUAL')state.completedSchedules.push(key);
}
function reconcileClosedMonthsOnStartup() {
  const adjusted=syncClosedMonths(Object.keys(state.monthlyClosings||{}));
  if(adjusted){
    if(saveState())startupNotice=startupNotice?`${startupNotice} · ปรับยอดเดือนที่ปิดแล้วตามกติกาใหม่เรียบร้อย`:'ปรับ Savings Ledger ของเดือนที่ปิดแล้วให้ตรงกับกติกาใหม่เรียบร้อย';
    else startupNotice=startupNotice?`${startupNotice} · ปรับยอดในหน่วยความจำแล้ว แต่บันทึกลงเครื่องไม่สำเร็จ กรุณา Export Backup และตรวจพื้นที่จัดเก็บ`:'ปรับยอดในหน่วยความจำแล้ว แต่บันทึกลงเครื่องไม่สำเร็จ กรุณา Export Backup และตรวจพื้นที่จัดเก็บ';
  }
  return adjusted;
}
function fmtMonth(month) {
  const [y,m]=month.split('-').map(Number);
  return `${MONTHS[m-1]} ${y+543}`;
}
function syncMonthPickerLabels(month=selectedMonth) {
  setText('homeMonthLabel',fmtMonth(month));setText('budgetMonthLabel',fmtMonth(month));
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
  if (page==='monthlyPlanPage') renderMonthlyPlan();
  if (page==='goalsPage') renderGoals();
  if (page==='retirementPage') renderRetirement();
  if (page==='settingsPage') renderSettings();
  window.scrollTo({top:0,behavior:'smooth'});
}
function selectMonth(month) {
  selectedMonth = validMonth(month)?month:monthToday();
  addMonthBudgetIfMissing(selectedMonth);
  $('monthPick').value=selectedMonth; $('budgetMonth').value=selectedMonth;syncMonthPickerLabels(selectedMonth);
  renderAll();
}
function budgetRowsForEntry(month) {
  if(state.monthlyClosings[month]?.status==='closed'&&!Array.isArray(state.monthlyBudgets[month])) return [];
  return getMonthBudget(month);
}
function fillCategorySelect(id,selected='',month=selectedMonth) {
  const el=$(id); if(!el)return;
  const cats=budgetRowsForEntry(month);
  const options=cats.map(c=>`<option value="${escapeHtml(c.name)}">${escapeHtml(c.icon||iconFor(c.name))} ${escapeHtml(c.name)}</option>`);
  if (selected && !cats.some(c=>categoryKey(c.name)===categoryKey(selected))) options.push(`<option value="${escapeHtml(selected)}">📦 ${escapeHtml(selected)}</option>`);
  el.innerHTML=options.join('') || '<option value="">ยังไม่มีหมวดงบประมาณ</option>';
  if(selected) el.value=selected;
  else if(cats.length) el.value=cats[0].name;
}
function dateForMonth(month) {
  if(month===monthToday()) return today();
  const day=Math.min(Number(today().slice(8,10)),monthEnd(month));
  return `${month}-${String(day).padStart(2,'0')}`;
}
function recentExpenseItems(month=null) {
  const available=month?new Set(budgetRowsForEntry(month).map(c=>categoryKey(c.name))):null;
  const sorted=[...state.transactions].filter(t=>t.type==='expense'&&actual(t)&&visibleTransaction(t)&&t.category&&(!available||available.has(categoryKey(t.category)))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const seen=new Set(),out=[];
  for(const t of sorted){
    const key=[categoryKey(t.category),t.amount,t.method||'cash',t.note||''].join('|');
    if(seen.has(key))continue;seen.add(key);out.push(t);if(out.length>=4)break;
  }
  return out;
}
function defaultExpenseItem(month) {
  const cats=budgetRowsForEntry(month);if(!cats.length)return null;
  const available=new Set(cats.map(c=>categoryKey(c.name)));
  return recentExpenseItems(month).find(t=>available.has(categoryKey(t.category)))||null;
}
function chooseDefaultExpenseCategory(month) {
  const cats=budgetRowsForEntry(month);if(!cats.length)return '';
  return defaultExpenseItem(month)?.category||cats[0].name;
}
function renderQuickEntry() {
  const type=$('txType').value,month=($('txDate').value||dateForMonth(selectedMonth)).slice(0,7),cats=budgetRowsForEntry(month);
  const current=$('txCategory').value;
  const selected=current&&cats.some(c=>categoryKey(c.name)===categoryKey(current))?current:(type==='expense'?chooseDefaultExpenseCategory(month):current);
  if(selected) $('txCategory').value=selected;
  const selectedKey=categoryKey(selected);
  const recentCats=[];const seen=new Set();
  for(const t of recentExpenseItems(month)){
    const cat=cats.find(c=>categoryKey(c.name)===categoryKey(t.category));
    if(cat&&!seen.has(categoryKey(cat.name))){seen.add(categoryKey(cat.name));recentCats.push(cat);}
  }
  const fallback=cats.filter(c=>!seen.has(categoryKey(c.name)));
  const quickCats=[...recentCats,...fallback].slice(0,6);
  const chip=c=>`<button type="button" class="quick-category ${categoryKey(c.name)===selectedKey?'active':''}" data-quick-category="${escapeHtml(c.name)}" aria-pressed="${categoryKey(c.name)===selectedKey}"><span>${escapeHtml(c.icon||iconFor(c.name))}</span><b>${escapeHtml(c.name)}</b></button>`;
  $('quickCategoryChoices').innerHTML=quickCats.map(chip).join('')||'<span class="form-hint">ยังไม่มีหมวดงบ กรุณาเพิ่มหมวดในหน้า Budget</span>';
  $('quickCategoryAll').innerHTML=cats.map(chip).join('');
  $('quickCategoryAll').hidden=!quickShowAllCategories;
  $('quickCategoryAllToggle').hidden=cats.length<=quickCats.length;
  $('quickCategoryAllToggle').textContent=quickShowAllCategories?'ซ่อนหมวดอื่น ๆ ▴':'ดูทุกหมวด ▾';
  $('quickExpenseFields').hidden=type!=='expense';
  $('incomeClassWrap').hidden=type!=='income';
  $('quickRecentWrap').hidden=type!=='expense'||!recentExpenseItems().length;
  const recent=recentExpenseItems();
  $('quickRecent').innerHTML=recent.map(t=>`<button type="button" class="quick-recent" data-use-recent="${escapeHtml(t.id)}"><b>${escapeHtml(t.category)}</b><span>${money(t.amount)}</span><small>${t.method==='card'?'บัตรเครดิต':t.method==='bank'?'ธนาคาร':'เงินสด'}</small></button>`).join('');
  document.querySelectorAll('[data-quick-type]').forEach(b=>b.classList.toggle('active',b.dataset.quickType===type));
  document.querySelectorAll('[data-quick-method]').forEach(b=>{const active=b.dataset.quickMethod===$('txMethod').value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  if($('txOtherType') && ['payment','saving','transfer'].includes(type)) $('txOtherType').value=type;
  setText('quickSaveBtn',type==='income'?'บันทึกรายรับ':type==='expense'?'บันทึกรายจ่าย':'บันทึกรายการ');
}
function setQuickType(type) {
  $('txType').value=type;
  if(['payment','saving','transfer'].includes(type)) $('txOtherType').value=type;
  else $('txOtherType').value='';
  syncTxFields();renderQuickEntry();
}
function renameBudgetCategory(categoryId,newName,newIcon,month=selectedMonth) {
  const rows=getMonthBudget(month),current=rows.find(x=>x.id===categoryId);
  if(!current)return {ok:false,message:'ไม่พบหมวดงบนี้'};
  const oldName=current.name,normalized=categoryKey(newName);
  if(!normalized)return {ok:false,message:'กรุณาระบุชื่อหมวด'};
  const template=state.budgetTemplates.find(x=>x.id===categoryId);
  const linkedMonths=template
    ? [...new Set([...Object.entries(state.monthlyBudgets).filter(([,items])=>safeArray(items).some(x=>x.id===categoryId)).map(([m])=>m),month])]
    : [month];
  if(state.budgetTemplates.some(x=>x.id!==categoryId&&x.active!==false&&categoryKey(x.name)===normalized))return {ok:false,message:'มีชื่อหมวดนี้ใน Template แล้ว'};
  for(const m of linkedMonths){
    const monthRows=Array.isArray(state.monthlyBudgets[m])?state.monthlyBudgets[m]:[];
    if(monthRows.some(x=>x.id!==categoryId&&categoryKey(x.name)===normalized))return {ok:false,message:`เดือน ${m} มีชื่อหมวดนี้อยู่แล้ว`};
  }
  const linkedPlanIds=new Set(linkedMonths.flatMap(m=>occurrencesForMonth(m).filter(p=>categoryKey(p.category||p.name)===categoryKey(oldName)).map(p=>p.id)));
  for(const m of linkedMonths){
    for(const row of safeArray(state.monthlyBudgets[m]))if(row.id===categoryId){row.name=newName;row.icon=newIcon;}
    for(const tx of state.transactions)if(tx.date?.slice(0,7)===m&&categoryKey(tx.category)===categoryKey(oldName))tx.category=newName;
  }
  if(template){template.name=newName;template.icon=newIcon;}
  for(const plan of state.plannedExpenses)if(linkedPlanIds.has(plan.id))plan.category=newName;
  for(const entry of state.savingsLedger)if(entry.categoryId===categoryId)entry.categoryName=newName;
  return {ok:true,oldName,months:linkedMonths};
}
function removeMonthCategory(categoryId,month=selectedMonth) {
  if(state.monthlyClosings[month]?.status==='closed')return {ok:false,message:'เดือนนี้ปิดบัญชีแล้ว จึงนำหมวดออกไม่ได้'};
  const rows=Array.isArray(state.monthlyBudgets[month])?state.monthlyBudgets[month]:[];
  const cat=rows.find(x=>x.id===categoryId);
  if(!cat)return {ok:false,message:'ไม่พบหมวดงบนี้'};
  const hasActual=monthTransactions(month).some(t=>actual(t)&&visibleTransaction(t)&&t.type==='expense'&&categoryKey(t.category)===categoryKey(cat.name));
  const hasPlan=occurrencesForMonth(month).some(p=>categoryKey(p.category||p.name)===categoryKey(cat.name));
  const hasLedger=state.savingsLedger.some(x=>x.month===month&&x.categoryId===categoryId);
  if(hasActual||hasPlan||hasLedger)return {ok:false,message:'ยังนำหมวดออกไม่ได้ เพราะมีรายการจริง แผนรายจ่าย หรือประวัติ Savings ผูกอยู่ กรุณาย้าย/จัดการรายการเหล่านั้นก่อน'};
  state.monthlyBudgets[month]=rows.filter(x=>x.id!==categoryId);
  return {ok:true,name:cat.name};
}

function renderCategoryCard(cat,month=selectedMonth) {
  const cash=categoryState(cat,'cash',month),card=categoryState(cat,'card',month),over=cash.over||card.over;
  const forecastOver=cash.remaining<cash.planned||card.remaining<card.planned;
  const forecastNear=(cash.budget>0&&(cash.actual+cash.planned)/cash.budget>=.8)||(card.budget>0&&(card.actual+card.planned)/card.budget>=.8);
  const status=over?'<span class="status-pill danger">เกินงบจริง</span>':forecastOver?'<span class="status-pill warning">คาดว่าเกิน</span>':(cash.percent>=80||card.percent>=80||forecastNear)?'<span class="status-pill warning">ใกล้เต็ม</span>':'<span class="status-pill">ปกติ</span>';
  const totalBudget=cash.budget+card.budget,totalActual=cash.actual+card.actual,totalPlanned=cash.planned+card.planned;
  const forecast=cash.remaining+card.remaining-totalPlanned;
  const channel=(label,s,color)=>s.budget>0?`<div class="category-channel-mini"><span>${label}</span><i><em class="${s.over?'over':''}" style="width:${progressWidth(s.actual,s.budget)}%;background:${color}"></em></i><b>${money(s.actual)} / ${money(s.budget)}</b></div>`:'';
  const forecastLabel=forecast<-.004?`คาดว่าเกิน ${money(Math.abs(forecast))}`:`คาดว่าเหลือ ${money(Math.max(0,forecast))}`;
  return `<button type="button" class="category-card category-card-compact budget-category-card" data-open-budget="${escapeHtml(cat.id)}"><span class="category-icon">${escapeHtml(cat.icon||iconFor(cat.name))}</span><span class="category-content"><span class="category-line"><b>${escapeHtml(cat.name)}</b>${status}</span><span class="budget-category-total"><strong>${money(totalBudget)}</strong><small>งบจัดสรร</small></span><span class="category-channel-mini-list">${channel('Cash',cash,'var(--emerald)')}${channel('Card',card,'var(--blue)')}</span><span class="budget-category-meta"><span>ใช้จริง ${money(totalActual)}</span><span>Planned ${money(totalPlanned)}</span></span><span class="budget-category-forecast ${forecast<-.004?'forecast-over':''}">${forecastLabel}</span></span><span class="chevron">›</span></button>`;
}
function renderForecastSummary(prefix,stats) {
  setText(`${prefix}ForecastCash`,money(stats.forecastCashRemaining));
  setText(`${prefix}ForecastCard`,money(stats.forecastCardRemaining));
  setText(`${prefix}ForecastCashOver`,stats.forecastCashOver>0.004?`คาดว่าเกินงบในหมวด ${money(stats.forecastCashOver)}`:'ไม่มีหมวดที่คาดว่าจะเกินงบ');
  setText(`${prefix}ForecastCardOver`,stats.forecastCardOver>0.004?`คาดว่าเกินงบในหมวด ${money(stats.forecastCardOver)}`:'ไม่มีหมวดที่คาดว่าจะเกินงบ');
  const notes=[];
  if(stats.unbudgetedPlanned>0.004) notes.push(`Planned นอกหมวดงบ ${money(stats.unbudgetedPlanned)} (${stats.unbudgetedPlanCount} รายการ)`);
  if(stats.unbudgetedActual>0.004) notes.push(`รายจ่ายจริงนอกหมวดงบ ${money(stats.unbudgetedActual)}`);
  const note=$(`${prefix}ForecastNote`);
  if(note) note.textContent=notes.length?`${notes.join(' · ')} — รวมในภาพคาดการณ์แล้ว แต่ไม่มีซองงบรองรับ`:'คำนวณแยกตามหมวดและช่องทาง ไม่หักกลบ Cash/Bank กับ Credit Card';
  $(`${prefix}ForecastCashOver`).classList.toggle('negative',false);
  $(`${prefix}ForecastCardOver`).classList.toggle('negative',false);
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

function monthCashflowSummary(month=selectedMonth) {
  const totals=monthTotals(month),income=round2(totals.income+totals.specialIncome),expense=round2(totals.expense);
  const grouped=new Map();
  totals.list.filter(t=>t.type==='expense').forEach(t=>grouped.set(t.category||'ไม่ระบุหมวด',round2((grouped.get(t.category||'ไม่ระบุหมวด')||0)+Number(t.amount||0))));
  const byCategory=[...grouped.entries()].map(([category,amount])=>({category,amount})).sort((a,b)=>b.amount-a.amount);
  return {income,regularIncome:totals.income,specialIncome:totals.specialIncome,expense,net:round2(income-expense),byCategory};
}
function renderActualBreakdown(summary) {
  const top=summary.byCategory.slice(0,5),rest=summary.byCategory.slice(5).reduce((s,x)=>s+x.amount,0);
  const rows=top.map(x=>`<div class="actual-breakdown-row"><span>${escapeHtml(iconFor(x.category))} ${escapeHtml(x.category)}</span><b>${money(x.amount)}</b></div>`);
  if(rest>0.004)rows.push(`<div class="actual-breakdown-row muted-row"><span>หมวดอื่น ๆ</span><b>${money(rest)}</b></div>`);
  $('homeActualBreakdown').innerHTML=rows.join('')||'<div class="empty compact-empty">ยังไม่มีรายจ่ายจริงในเดือนนี้</div>';
}
function renderPlannedByCategory(plans) {
  const grouped=new Map();
  for(const p of plans){const key=categoryKey(p.category||p.name),row=grouped.get(key)||{name:p.category||p.name,amount:0,cash:0,card:0,count:0};row.amount+=Number(p.amount||0);row.count++;if(p.method==='card')row.card+=Number(p.amount||0);else row.cash+=Number(p.amount||0);grouped.set(key,row);}
  const rows=[...grouped.values()].sort((a,b)=>b.amount-a.amount);
  $('homePlannedByCategory').innerHTML=rows.map(r=>`<div class="planned-category-row"><span class="planned-category-name">${escapeHtml(iconFor(r.name))} ${escapeHtml(r.name)}<small>${r.count} รายการ · Cash/Bank ${money(r.cash)} · Card ${money(r.card)}</small></span><b>${money(r.amount)}</b></div>`).join('')||'<div class="empty compact-empty">ยังไม่มีแผนรายจ่ายในเดือนนี้</div>';
  setText('homePlannedCount',`${plans.length} รายการ · ${money(plans.reduce((s,p)=>s+Number(p.amount||0),0))}`);
}

function renderHome() {
  $('monthPick').value=selectedMonth;syncMonthPickerLabels(selectedMonth);renderFinancialOverview();
  const totals=monthTotals(),stats=monthBudgetStats(),plans=occurrencesForMonth();
  setText('homeMonthChip',fmtMonth(selectedMonth));
  const flow=monthCashflowSummary(selectedMonth);
  setText('homeIncome',money(flow.income));setText('homeExpense',money(flow.expense));setText('homeNetCashflow',money(flow.net));
  setText('homeIncomeDetail',`ประจำ ${money(flow.regularIncome)} · พิเศษ ${money(flow.specialIncome)}`);
  setText('homeNetLabel',flow.net>=0?'รายรับมากกว่ารายจ่าย':'รายจ่ายมากกว่ารายรับ');
  $('homeNetCashflow').classList.toggle('negative',flow.net<0);
  renderActualBreakdown(flow);
  setText('homeBudgetTotal',money(stats.total));setText('homeActual',money(stats.actual));setText('homeRemaining',money(stats.surplus));
  setText('homeBudgetCash',money(stats.cashTotal));setText('homeBudgetCard',money(stats.cardTotal));
  $('homeBudgetBar').style.width=progressWidth(stats.actual,stats.total)+'%';
  setText('homePlanned',money(stats.planned));
  renderForecastSummary('home',stats);
  const showCats=stats.rows.filter(r=>r.cash.budget>0||r.card.budget>0||r.cash.actual+r.card.actual>0).slice(0,5);
  $('homeBudgetList').innerHTML=showCats.map(r=>renderCategoryCard(r.cat)).join('') || '<div class="empty">ยังไม่ได้กำหนดวงเงิน กด Budget เพื่อเริ่มตั้งค่า Template</div>';
  renderPlannedByCategory(plans);
  $('homeUpcoming').innerHTML=plans.slice(0,4).map(p=>`<div class="simple-row"><span class="row-icon">${escapeHtml(iconFor(p.category||p.name))}</span><span class="row-main"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.occurrenceDate)} · ${escapeHtml(p.category||p.name)}</small></span><span class="row-value"><b>${money(p.amount)}</b></span></div>`).join('') || '<div class="empty">ไม่มีรายการ Planned Expenses ในเดือนนี้</div>';
  const recent=[...monthTransactions()].filter(t=>visibleTransaction(t)).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,4);
  $('homeRecent').innerHTML=recent.map(t=>transactionRow(t,false)).join('') || '<div class="empty">ยังไม่มีรายการธุรกรรม</div>';
  $('homeBudgetAlert').hidden=!stats.overCount;
  $('homeBudgetAlert').textContent=stats.overCount?`⚠️ มี ${stats.overCount} ซองงบเกินวงเงิน รวม ${money(stats.over)} — Cash/Bank และ Card แยกกัน ไม่มีการโยกงบ` : '';
  renderMiniReports();
  applyDashboardPreferences();
}
function transactionRow(t,actions=true) {
  const status=String(t.status||'ACTUAL').toUpperCase();
  const typeLabel={income:t.incomeClass==='special'?'รายรับพิเศษ':'รายรับประจำ',expense:t.method==='card'?'บัตรเครดิต':t.method==='bank'?'บัญชีธนาคาร':'เงินสด',payment:'ชำระบัตรเครดิต',saving:'ออม / ลงทุน',transfer:'โอนเงิน'}[t.type]||'รายการ';
  const sign=t.type==='income'?'+':t.type==='transfer'?'↔':'−';
  const amountColor=t.type==='income'?'positive':t.type==='expense'?'negative':'';
  const actionMenu=actions?`<details class="row-action-menu"><summary>จัดการ</summary><span class="row-action-options"><button class="mini-link" data-edit-tx="${escapeHtml(t.id)}">แก้ไข</button><button class="mini-link danger-text" data-void-tx="${escapeHtml(t.id)}">${status==='VOID'?'คืนรายการ':'ยกเลิก'}</button><button class="mini-link danger-text" data-delete-tx="${escapeHtml(t.id)}">ลบถาวร</button></span></details>`:'';
  return `<article class="simple-row"><span class="row-icon">${escapeHtml(iconForTransaction(t))}</span><span class="row-main"><b>${escapeHtml(t.category||typeLabel)}</b><small>${escapeHtml(t.date||'')} · ${typeLabel}${t.note?' · '+escapeHtml(t.note):''}${status!=='ACTUAL'?` · ${status}`:''}</small></span><span class="row-value"><b class="${amountColor}">${sign}${money(t.amount)}</b>${actionMenu}</span></article>`;
}
function renderTransactions() {
  const q=$('searchInput').value.trim().toLocaleLowerCase(),type=$('typeFilter').value;
  const showVoided=$('showVoidedTransactions')?.checked===true;
  const list=[...state.transactions].filter(t=>visibleTransaction(t,showVoided)&&(!q||`${t.category||''} ${t.note||''} ${t.amount}`.toLocaleLowerCase().includes(q))&&(type==='all'||t.type===type)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  $('transactionList').innerHTML=list.map(t=>transactionRow(t,true)).join('') || '<div class="empty">ไม่พบรายการที่ตรงกับการค้นหา</div>';
}
function renderBudget() {
  $('budgetMonth').value=selectedMonth;syncMonthPickerLabels(selectedMonth);
  const stats=monthBudgetStats(),cats=stats.cats,flow=monthCashflowSummary(selectedMonth);
  setText('budgetIncome',money(flow.income));setText('budgetExpense',money(flow.expense));setText('budgetNet',money(flow.net));
  $('budgetNet').classList.toggle('negative',flow.net<0);$('budgetNet').classList.toggle('positive',flow.net>=0);
  const budgetedActual=stats.rows.reduce((sum,r)=>sum+r.cash.actual+r.card.actual,0);
  const budgetedPlanned=stats.rows.reduce((sum,r)=>sum+r.cash.planned+r.card.planned,0);
  setText('budgetTotal',money(stats.total));setText('budgetCashTotal',money(stats.cashTotal));setText('budgetCardTotal',money(stats.cardTotal));setText('budgetActual',money(budgetedActual));setText('budgetRemaining',money(stats.total-budgetedActual));setText('budgetPlanned',money(budgetedPlanned));
  const visibleCats=stats.rows.filter(r=>r.cash.budget>0||r.card.budget>0||r.cash.actual+r.card.actual>0);
  setText('categoryCount',`${visibleCats.length} หมวด`);
  $('budgetCategories').innerHTML=visibleCats.map(r=>renderCategoryCard(r.cat)).join('') || '<div class="empty">ยังไม่มีหมวดงบ เริ่มต้นด้วยการเพิ่มหมวดหรือเลือก Template</div>';
  const unallocated=round2(stats.unbudgetedActual);
  setText('budgetUnallocatedAmount',money(unallocated));
  setText('budgetUnallocatedNote',`รายจ่ายจริงนอกงบ · Planned นอกงบ ${money(stats.unbudgetedPlanned)} · ไม่ถือเป็นเกินงบ`);
  $('budgetUnallocated').hidden=unallocated<=0.004&&stats.unbudgetedPlanned<=0.004;
  const plans=occurrencesForMonth();
  $('plannedList').innerHTML=plans.map(p=>`<article class="simple-row"><span class="row-icon">${escapeHtml(iconFor(p.category||p.name))}</span><span class="row-main"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.category||p.name)} · ${escapeHtml(p.occurrenceDate)} · ${p.method==='card'?'Credit Card':p.method==='bank'?'Bank':'Cash'}</small></span><span class="row-value"><b>${money(p.amount)}</b><details class="row-action-menu"><summary>จัดการ</summary><span class="row-action-options"><button class="mini-link" data-record-plan="${escapeHtml(p.id)}" data-occ-month="${escapeHtml(selectedMonth)}">บันทึกจริง</button><button class="mini-link" data-edit-plan="${escapeHtml(p.id)}">แก้ไขแผน</button><button class="mini-link danger-text" data-cancel-plan="${escapeHtml(p.id)}">${p.repeat&&p.repeat!=='once'?'หยุดแผน':'ยกเลิก'}</button></span></details></span></article>`).join('') || '<div class="empty">ยังไม่มี Planned · เพิ่มแผนได้เมื่อมีค่าใช้จ่ายที่ต้องการติดตาม</div>';
  const closed=state.monthlyClosings[selectedMonth];
  setText('closingStatusText',closed?.status==='closed'?`ปิดเดือนแล้ว · Savings Cash/Bank ${money(closed.transferAmount||0)}`:'ตรวจสอบยอด Cash/Bank หลังหัก Planned ก่อนบันทึกเข้า Savings');
  $('reviewClosingBtn').textContent=closed?.status==='closed'?'ดูสรุปการปิดเดือน →':'ตรวจสอบ →';
}
function financialTotals() {
  const assets=state.assets.filter(x=>x.kind==='asset').reduce((s,x)=>s+Number(x.value||0),0);
  const debts=state.assets.filter(x=>x.kind==='debt').reduce((s,x)=>s+Number(x.value||0),0);
  const liquidity=state.assets.filter(x=>x.kind==='asset'&&(x.category||'other')==='cash').reduce((s,x)=>s+Number(x.value||0),0);
  const market=state.assets.filter(x=>x.kind==='asset'&&['investment','gold'].includes(x.category||'other')).reduce((s,x)=>s+Number(x.value||0),0);
  const retirement=state.assets.filter(x=>x.kind==='asset'&&(x.category||'other')==='retirement').reduce((s,x)=>s+Number(x.value||0),0);
  const portfolio=state.assets.filter(x=>x.kind==='asset'&&['cash','investment','gold'].includes(x.category||'other')).reduce((s,x)=>s+Number(x.value||0),0);
  return {assets,debts,netWorth:assets-debts,liquidity,market,retirement,portfolio};
}
function renderFinancialOverview() {
  const t=financialTotals(),hasRecords=state.assets.length>0;
  setText('homeNetWorth',hasRecords?money(t.netWorth):'—');
  setText('homeLiquidity',hasRecords?money(t.liquidity):'—');
  setText('homeMarketAssets',hasRecords?money(t.market):'—');
  setText('homeNetWorthNote',state.workbookMeta?`อ้างอิง Workbook ${state.workbookMeta.asOfDate||'ไม่ระบุ'} · ตรวจสอบหนี้สินก่อนยืนยัน`:hasRecords?'มูลค่าจากรายการสินทรัพย์ที่บันทึก':'นำเข้าข้อมูล Workbook หรือเพิ่มสินทรัพย์เพื่อเริ่มต้น');
}
function renderWealth() {
  const t=financialTotals();
  setText('assetTotal',money(t.assets));setText('debtTotal',money(t.debts));setText('netWorth',money(t.netWorth));setText('assetCount',`${state.assets.length} รายการ`);
  setText('wealthLiquidity',money(t.liquidity));setText('wealthMarket',money(t.market));setText('wealthPortfolio',money(t.portfolio));
  const metaNote=state.workbookMeta&&!state.workbookMeta.reconciliation?.liabilitiesVerified?'Net Worth เป็นยอดเบื้องต้น: หนี้สิน/บัตรเครดิตยังไม่ได้ Reconcile':'มูลค่าตามรายการที่บันทึกในระบบ';
  setText('wealthReconcileNote',metaNote);
  $('assetList').innerHTML=state.assets.map(a=>{
    const cat=ASSET_TYPES.find(x=>x.id===(a.category||'other'))||ASSET_TYPES.find(x=>x.id==='other');
    return `<article class="simple-row"><span class="row-icon">${cat.icon}</span><span class="row-main"><b>${escapeHtml(a.name)}</b><small>${a.kind==='debt'?'หนี้สิน':cat.label}${a.assetClass?` · ${escapeHtml(a.assetClass)}`:''}${a.units!==undefined&&a.units!==null&&a.units!==''?` · ${escapeHtml(Number(a.units).toLocaleString('en-US'))} ${escapeHtml(a.unitLabel||'หน่วย')}`:''}${a.valuationDate||a.asOfDate?` · ประเมิน ${escapeHtml(a.valuationDate||a.asOfDate)}`:''}${a.note?` · ${escapeHtml(a.note)}`:''}</small></span><span class="row-value"><b class="${a.kind==='debt'?'negative':''}">${money(a.value)}</b><details class="row-action-menu"><summary>จัดการ</summary><span class="row-action-options"><button class="mini-link" data-edit-asset="${escapeHtml(a.id)}">แก้ไข</button><button class="mini-link danger-text" data-delete-asset="${escapeHtml(a.id)}">ลบ</button></span></details></span></article>`;
  }).join('') || '<div class="empty">ยังไม่มีข้อมูล กด “เพิ่ม” เพื่อเริ่มบันทึก</div>';
  const groups=ASSET_TYPES.map(type=>({...type,value:state.assets.filter(a=>a.kind==='asset'&&(a.category||'other')===type.id).reduce((n,a)=>n+Number(a.value||0),0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  $('assetBreakdown').innerHTML=groups.map(g=>`<div class="simple-row"><span class="row-icon">${g.icon}</span><span class="row-main"><b>${escapeHtml(g.label)}</b><small>สัดส่วนสินทรัพย์</small></span><span class="row-value"><b>${money(g.value)}</b></span></div>`).join('') || '<div class="empty">เพิ่มสินทรัพย์เพื่อดูสัดส่วน</div>';
  $('portfolioList').innerHTML=(state.portfolioHoldings||[]).filter(h=>{const asset=state.assets.find(a=>a.id===h.assetId);return asset?asset.kind==='asset'&&PORTFOLIO_CATEGORIES.includes(asset.category||'other'):PORTFOLIO_CATEGORIES.includes(h.category||'other')&&!h.retirementOnly;}).map(h=>{
    const asset=state.assets.find(a=>a.id===h.assetId),value=asset?Number(asset.value||0):Number(h.reportedValue||0);
    const unitsValue=asset?.units??h.units,unitLabel=asset?.unitLabel||h.unitLabel||'หน่วย';
    const units=unitsValue!==null&&unitsValue!==undefined&&unitsValue!==''?`${Number(unitsValue).toLocaleString('en-US')} ${unitLabel}`:'จำนวนหน่วยไม่ได้ระบุ';
    return `<article class="simple-row"><span class="row-icon">${(asset?.category||h.category)==='gold'?'🥇':(asset?.category||h.category)==='cash'?'🏦':'📈'}</span><span class="row-main"><b>${escapeHtml(asset?.name||h.name)}</b><small>${escapeHtml(asset?.assetClass||h.assetClass||'สินทรัพย์')} · ${escapeHtml(units)} · ต้นทุนยังไม่ระบุ</small></span><span class="row-value"><b>${money(value)}</b><small>${escapeHtml(asset?.valuationDate||h.valuationDate||'')}</small></span></article>`;
  }).join('') || '<div class="empty">นำเข้าข้อมูล JARVIS Workbook เพื่อแสดงรายการพอร์ต</div>';
}
function monthsUntil(targetDate) {
  if(!validDate(targetDate))return null;
  const now=new Date(),target=new Date(`${targetDate}T12:00:00`);
  if(target.getTime()<new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime())return 0;
  return Math.max(1,(target.getFullYear()-now.getFullYear())*12+(target.getMonth()-now.getMonth()));
}
function goalMetrics(goal) {
  const target=Math.max(0,Number(goal.targetAmount)||0),saved=Math.max(0,Number(goal.savedAmount)||0),remaining=Math.max(0,target-saved);
  const months=goal.targetDate?monthsUntil(goal.targetDate):null;
  const required=months!==null?(months>0?remaining/months:(remaining>0?null:0)):(Number(goal.monthlyContribution)||0);
  return {target,saved,remaining,progress:target>0?Math.min(100,saved/target*100):0,months,required};
}
function validateRetirementAssumptions(a) {
  const values=[a?.currentAge,a?.targetAge,a?.startingCapital,a?.monthlyContribution,a?.annualReturn,a?.inflation];
  if(values.some(v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))))return {valid:false,message:'กรุณากรอกสมมติฐานให้ครบ'};
  const currentAge=Number(a.currentAge),targetAge=Number(a.targetAge),startingCapital=Number(a.startingCapital),monthlyContribution=Number(a.monthlyContribution),annualReturn=Number(a.annualReturn),inflation=Number(a.inflation);
  if(!Number.isInteger(currentAge)||!Number.isInteger(targetAge)||currentAge<0||targetAge<currentAge||targetAge>100)return {valid:false,message:'ช่วงอายุต้องเป็นจำนวนเต็ม 0–100 ปี และอายุเกษียณต้องไม่น้อยกว่าอายุปัจจุบัน'};
  if(startingCapital<0||monthlyContribution<0)return {valid:false,message:'เงินตั้งต้นและเงินลงทุนต่อเดือนต้องไม่ติดลบ'};
  if(annualReturn<=-1||annualReturn>0.5)return {valid:false,message:'ผลตอบแทนต่อปีต้องอยู่ระหว่าง -99% ถึง 50%'};
  if(inflation<0||inflation>0.5)return {valid:false,message:'เงินเฟ้อต่อปีต้องอยู่ระหว่าง 0% ถึง 50%'};
  return {valid:true,message:''};
}
function calculateRetirementProjection(a,startYear=new Date().getFullYear()+1) {
  const validation=validateRetirementAssumptions(a);
  if(!validation.valid)return {valid:false,years:Math.max(0,Number(a?.targetAge)-Number(a?.currentAge)||0),rows:[],message:validation.message};
  const currentAge=Number(a.currentAge),targetAge=Number(a.targetAge);
  const startingCapital=Number(a.startingCapital),monthlyContribution=Number(a.monthlyContribution);
  const annualReturn=Number(a.annualReturn),inflation=Number(a.inflation),years=targetAge-currentAge;
  let balance=startingCapital;const rows=[];
  for(let i=1;i<=years;i++){
    const opening=balance,contribution=monthlyContribution*12,growth=(opening+contribution/2)*annualReturn;
    balance=Math.max(0,opening+contribution+growth);
    rows.push({year:startYear+i-1,age:currentAge+i,opening,contribution,growth,closing:balance,realValue:balance/Math.pow(1+inflation,i)});
  }
  const final=rows[rows.length-1]||{year:startYear-1,age:currentAge,closing:startingCapital,realValue:startingCapital};
  return {valid:true,years,rows,projectedValue:final.closing,realValue:final.realValue,contributed:startingCapital+monthlyContribution*12*years};
}
function workbookActuals(month) {
  const tx=state.transactions.filter(t=>t.date?.slice(0,7)===month&&actual(t)&&visibleTransaction(t)&&['income','expense','saving'].includes(t.type));
  return {count:tx.length,income:round2(tx.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount||0),0)),expense:round2(tx.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount||0),0)),saving:round2(tx.filter(t=>t.type==='saving').reduce((s,t)=>s+Number(t.amount||0),0))};
}
function recalculateMonthlyPlan(plan) {
  plan.lines=safeArray(plan.lines).filter(isRecord).map(line=>({...line,id:String(line.id||uid()),name:String(line.name||'').trim(),amount:round2(line.amount),group:PLAN_GROUPS.includes(line.group)?line.group:'Variable expense'}));
  plan.consumptionExpensePlan=round2(plan.lines.filter(x=>x.group!=='Savings / investment').reduce((sum,x)=>sum+Number(x.amount||0),0));
  plan.investmentPlan=round2(plan.lines.filter(x=>x.group==='Savings / investment').reduce((sum,x)=>sum+Number(x.amount||0),0));
  plan.totalOutflowPlan=round2(plan.consumptionExpensePlan+plan.investmentPlan);
  plan.planSurplus=round2(Number(plan.incomePlan||0)-plan.totalOutflowPlan);
  return plan;
}
function monthlyPlanBatchPreview(month) {
  const plan=state.monthlyPlans?.[month];if(!plan)return {month,items:[],already:[],incomeAlready:false,total:0};
  const items=[],already=[];
  const existingIncome=state.transactions.find(t=>t.date?.slice(0,7)===month&&t.type==='income'&&actual(t)&&visibleTransaction(t));
  if(Number(plan.incomePlan)>0){if(existingIncome)already.push({type:'income',name:'รายรับตามแผน',amount:Number(plan.incomePlan),transactionId:existingIncome.id});else items.push({type:'income',name:'รายรับตามแผน',amount:round2(plan.incomePlan),lineId:'__income__'});}
  for(const line of safeArray(plan.lines)){
    if(!(Number(line.amount)>0))continue;
    const existing=state.transactions.find(t=>t.monthlyPlanMonth===month&&t.monthlyPlanLineId===line.id&&actual(t)&&visibleTransaction(t));
    if(existing){already.push({type:line.group==='Savings / investment'?'saving':'expense',name:line.name,amount:Number(line.amount),transactionId:existing.id});continue;}
    items.push({type:line.group==='Savings / investment'?'saving':'expense',name:line.name,amount:round2(line.amount),lineId:line.id,group:line.group});
  }
  return {month,items,already,total:round2(items.reduce((sum,x)=>sum+x.amount,0)),incomeAlready:!!existingIncome};
}
function recordMonthlyPlanAllActual(month) {
  const preview=monthlyPlanBatchPreview(month),plan=state.monthlyPlans?.[month];
  if(!plan){notify('ไม่พบแผนเดือนที่เลือก');return;}
  if(!preview.items.length){notify(preview.already.length?'รายการทั้งหมดถูกบันทึกเป็น Actual แล้ว':'ไม่มีรายการแผนที่มียอดเงินให้บันทึก');return;}
  const expenses=preview.items.filter(x=>x.type==='expense'),method=defaultExpenseItem(month)?.method||'cash';
  if(state.monthlyClosings[month]?.status==='closed'&&method!=='card'&&expenses.some(x=>!isBudgetedCategory(month,x.name))){notify('บันทึกแบบชุดไม่ได้: เดือนนี้ปิดบัญชีแล้วและมีรายการ Cash/Bank ที่ไม่มีหมวดงบ กรุณาปรับงบหรือบันทึกแยกรายการ');return;}
  const incomeCount=preview.items.filter(x=>x.type==='income').length,expenseCount=expenses.length,savingCount=preview.items.filter(x=>x.type==='saving').length;
  const skipped=preview.already.length;
  const message=`ยืนยันบันทึกแผน ${fmtMonth(month)} เป็น Actual ทั้งหมด?\n\nรายรับ ${incomeCount} รายการ\nรายจ่าย ${expenseCount} รายการ\nออม/ลงทุน ${savingCount} รายการ\nยอดรวมรายการที่จะสร้าง ${money(preview.total)}\n\nข้ามรายการที่มี Actual อยู่แล้ว ${skipped} รายการ\n\nระบบจะใช้วันที่ ${dateForMonth(month)} เป็นวันที่บันทึกให้ทุกรายการ`;
  if(!confirm(message))return;
  const previousState=JSON.stringify(state),date=dateForMonth(month);
  for(const entry of preview.items){
    const item={id:uid(),type:entry.type,amount:entry.amount,date,status:'ACTUAL',category:entry.type==='income'?'รายรับประจำ':entry.name,method:entry.type==='expense'?method:'cash',incomeClass:entry.type==='income'?'regular':'regular',note:`จาก Monthly Plan · ${entry.name}`,monthlyPlanMonth:month,monthlyPlanLineId:entry.lineId};
    state.transactions.push(item);
  }
  const adjusted=syncClosedMonths([month]);
  if(saveState()){renderAll();notify(`บันทึก Actual สำเร็จ ${preview.items.length} รายการ${skipped?` · ข้ามรายการเดิม ${skipped} รายการ`:''}${adjusted?' · ปรับยอดปิดเดือนแล้ว':''}`);}
  else{state=JSON.parse(previousState);renderAll();}
}

function renderMonthlyPlan() {
  const selector=$('monthlyPlanMonth');if(!selector)return;
  const months=Object.keys(state.monthlyPlans||{}).sort();
  const previousMonth=selector.value;
  selector.innerHTML=months.map(m=>`<option value="${m}">${fmtMonth(m)}</option>`).join('')||'<option value="">ยังไม่มีแผน</option>';
  selector.value=months.includes(previousMonth)?previousMonth:(months[0]||'');
  const month=selector.value,plan=(state.monthlyPlans||{})[month];
  if(!plan){$('monthlyPlanContent').innerHTML='<div class="empty">ยังไม่มีข้อมูลแผนรายเดือน กรุณาตรวจสอบ Workbook ในหน้า Settings</div>';return;}
  recalculateMonthlyPlan(plan);
  const actuals=workbookActuals(month),hasActual=actuals.count>0;
  const actualOutflow=round2(actuals.expense+actuals.saving),actualNet=round2(actuals.income-actualOutflow),outflowVariance=round2(actualOutflow-plan.totalOutflowPlan);
  const fixed=plan.lines.filter(x=>x.group==='Fixed expense'),variable=plan.lines.filter(x=>x.group==='Variable expense'),saving=plan.lines.filter(x=>x.group==='Savings / investment');
  const renderLines=(lines,group)=>lines.map(line=>{const meta=monthlyPlanLinePresentation(line.name,group),safeName=escapeHtml(line.name),safeId=escapeHtml(line.id);const linked=state.transactions.find(t=>t.monthlyPlanMonth===month&&t.monthlyPlanLineId===line.id&&actual(t)&&visibleTransaction(t));return `<article class="monthly-plan-line"><div class="monthly-plan-line-main"><span class="monthly-plan-line-icon" aria-hidden="true">${meta.icon}</span><span class="monthly-plan-line-copy"><b>${safeName}</b><small>${meta.label}</small></span><span class="monthly-plan-line-amount"><b>${money(line.amount)}</b>${linked?`<small class="plan-actual-mark">Actual ${money(linked.amount)} · บันทึกแล้ว</small>`:''}</span></div><div class="monthly-plan-line-actions"><button type="button" class="plan-action-btn" data-edit-month-line="${safeId}" data-month="${month}" aria-label="แก้ไข ${safeName}" title="แก้ไขรายการ"><span aria-hidden="true">✎</span>แก้ไข</button><button type="button" class="plan-action-btn is-delete" data-delete-month-line="${safeId}" data-month="${month}" aria-label="ลบ ${safeName}" title="ลบรายการ"><span aria-hidden="true">×</span>ลบ</button></div></article>`;}).join('')||'<div class="empty">ยังไม่มีรายการในกลุ่มนี้ · กด “เพิ่มรายการ” เพื่อเริ่มต้น</div>';
  const renderGroup=(title,icon,lines,group,open=false)=>`<details class="plan-expand-card plan-group-card" ${open?'open':''}><summary><span class="plan-group-label"><span class="plan-group-icon" aria-hidden="true">${icon}</span><span><b>${title}</b><small>${lines.length} รายการ</small></span></span><span class="plan-group-total"><b>${money(lines.reduce((sum,x)=>sum+Number(x.amount||0),0))}</b></span></summary><div class="monthly-plan-line-list">${renderLines(lines,group)}</div></details>`;
  $('monthlyPlanContent').innerHTML=`
    <div class="plan-source-note">ข้อมูลแผนจาก JARVIS Workbook · ${escapeHtml(month)} · ${hasActual?'มี Actual จาก STARK Transactions':'ยังไม่มี Actual ที่บันทึกจริง'}</div>
    <div class="plan-total-outflow"><span>เงินไหลออกตามแผนรวม</span><b>${money(plan.totalOutflowPlan)}</b></div>
    <div class="plan-quick-summary"><div><small>รายรับตามแผน</small><b>${money(plan.incomePlan)}</b><button class="mini-link" data-edit-month-income="${month}">แก้ไขรายรับ</button></div><div><small>เงินเหลือตามแผน</small><b class="${plan.planSurplus<0?'is-negative':'is-positive'}">${money(plan.planSurplus)}</b></div></div>
    <div class="plan-bulk-actual"><div><b>บันทึกแผนทั้งหมดเป็น Actual</b><small>รายรับ + รายจ่าย + ออม/ลงทุน · ข้ามรายการที่บันทึกแล้ว</small></div><button type="button" class="primary-btn plan-bulk-actual-btn" data-bulk-month-actual="${month}">บันทึก Actual ทั้งหมด</button></div>
    <details class="plan-expand-card"><summary><span>ดูผลจริงเทียบแผน</span><span class="plan-summary-hint">${hasActual?'มีข้อมูล Actual':'ยังไม่มี Actual'}　⌄</span></summary><div class="plan-actual-outflow"><div><small>เงินไหลออกจริง</small><b>${hasActual?money(actualOutflow):'—'}</b></div><div><small>รายรับจริง − เงินไหลออกจริง</small><b class="${hasActual&&actualNet<0?'is-negative':'is-positive'}">${hasActual?money(actualNet):'—'}</b></div><div><small>Actual − Plan</small><b class="${hasActual&&outflowVariance>0?'is-negative':'is-positive'}">${hasActual?money(outflowVariance):'—'}</b></div></div><div class="financial-kpi-grid"><article><small>รายรับตามแผน</small><b>${money(plan.incomePlan)}</b><span>${hasActual?`Actual ${money(actuals.income)}`:'Actual — ไม่มีข้อมูล'}</span></article><article><small>ค่าใช้จ่ายบริโภคตามแผน</small><b>${money(plan.consumptionExpensePlan)}</b><span>${hasActual?`Actual ${money(actuals.expense)}`:'Actual — ไม่มีข้อมูล'}</span></article><article><small>ออม / ลงทุนตามแผน</small><b>${money(plan.investmentPlan)}</b><span>${hasActual?`Actual ${money(actuals.saving)}`:'Actual — ไม่มีข้อมูล'}</span></article><article class="${plan.planSurplus<0?'is-negative':'is-positive'}"><small>เงินเหลือตามแผน</small><b>${money(plan.planSurplus)}</b><span>รายรับ − ค่าใช้จ่าย − ออม/ลงทุน</span></article></div></details>
    <section class="plan-lines-section"><div class="section-head"><div><h2>รายการในแผนเดือนนี้</h2><p>${plan.lines.length} รายการ · แยกตามประเภท · แตะเพื่อขยายรายละเอียด</p></div><button class="primary-btn compact" id="addMonthPlanLineBtn">＋ เพิ่มรายการ</button></div>
    ${renderGroup('ค่าใช้จ่ายประจำ','📌',fixed,'Fixed expense',true)}
    ${renderGroup('ค่าใช้จ่ายผันแปร','🧺',variable,'Variable expense')}
    ${renderGroup('ออม / ลงทุน','📈',saving,'Savings / investment')}</section>
    <div class="plan-reconciliation-note"><b>วิธีอ่านตัวเลข</b><p>Actual คือธุรกรรมที่บันทึกจริงใน STARK เท่านั้น ส่วน Plan คือวงเงินที่ตั้งไว้ การแก้ไขแผนจะไม่สร้างธุรกรรม Actual และไม่เปลี่ยนยอดเงินในบัญชีหรือพอร์ตโดยอัตโนมัติ</p></div>`;
}
function openMonthlyPlanMonthDialog() {
  const months=Object.keys(state.monthlyPlans||{}).sort();
  const source=$('copyMonthlyPlanFrom');
  source.innerHTML='<option value="">เริ่มแผนเปล่า</option>'+months.map(m=>`<option value="${m}">${fmtMonth(m)}</option>`).join('');
  const next=months.length?(()=>{const [y,m]=months[months.length-1].split('-').map(Number);return m===12?`${y+1}-01`:`${y}-${String(m+1).padStart(2,'0')}`;})():monthToday();
  $('newMonthlyPlanMonth').value=next;
  source.value=$('monthlyPlanMonth').value||months[months.length-1]||'';
  openDialog('monthlyPlanMonthDialog');
}
function createMonthlyPlanMonth(e) {
  e.preventDefault();
  const month=$('newMonthlyPlanMonth').value,sourceMonth=$('copyMonthlyPlanFrom').value;
  if(!validMonth(month)){notify('กรุณาเลือกเดือนให้ถูกต้อง');return;}
  if(state.monthlyPlans[month]){notify('เดือนนี้มีแผนอยู่แล้ว เลือกเดือนอื่นหรือแก้ไขแผนเดิม');return;}
  const previousState=JSON.stringify(state),source=sourceMonth?state.monthlyPlans[sourceMonth]:null;
  const plan=source?JSON.parse(JSON.stringify(source)):{month,incomePlan:0,lines:[]};
  plan.month=month;plan.lines=safeArray(plan.lines).map(x=>({...x,id:uid()}));
  if(!source)plan.incomePlan=0;
  recalculateMonthlyPlan(plan);state.monthlyPlans[month]=plan;
  if(saveState()){selectedMonth=month;$('monthPick').value=month;$('budgetMonth').value=month;syncMonthPickerLabels(month);closeDialog('monthlyPlanMonthDialog');renderAll();switchPage('monthlyPlanPage');notify(source?`สร้างแผน ${fmtMonth(month)} จาก ${fmtMonth(sourceMonth)} แล้ว`:`สร้างแผน ${fmtMonth(month)} แล้ว`);}else{state=JSON.parse(previousState);renderAll();}
}
function deleteMonthlyPlanMonth() {
  const month=$('monthlyPlanMonth').value;if(!month||!state.monthlyPlans[month])return;
  if(!confirm(`ลบเฉพาะแผนรายเดือน ${fmtMonth(month)} หรือไม่? ธุรกรรมจริงและงบประมาณ STARK จะไม่ถูกลบ`))return;
  const previousState=JSON.stringify(state);delete state.monthlyPlans[month];
  if(saveState()){renderAll();notify('ลบแผนรายเดือนแล้ว โดยไม่ลบธุรกรรมจริง');}else{state=JSON.parse(previousState);renderAll();}
}

function openMonthlyPlanLine(lineId=null) {
  const month=$('monthlyPlanMonth').value,plan=state.monthlyPlans?.[month];if(!plan)return;
  const incomeEdit=lineId==='income',line=lineId===null||incomeEdit?null:plan.lines.find(x=>x.id===lineId);
  $('monthLineMonth').value=month;$('monthLineIndex').value=incomeEdit?'income':line?.id||'';
  $('monthLineName').value=incomeEdit?'รายรับตามแผน':line?.name||'';$('monthLineAmount').value=incomeEdit?plan.incomePlan:line?.amount??'';$('monthLineGroup').value=line?.group||'Fixed expense';$('monthLineName').readOnly=incomeEdit;$('monthLineGroupLabel').hidden=incomeEdit;
  $('monthLineDialogTitle').textContent=incomeEdit?'แก้ไขรายรับตามแผน':line?'แก้ไขรายละเอียดแผน':'เพิ่มรายการในแผน';openDialog('monthLineDialog');
}
function saveMonthlyPlanLine(e) {
  e.preventDefault();const month=$('monthLineMonth').value,plan=state.monthlyPlans?.[month],rawId=$('monthLineIndex').value,id=rawId==='income'?'income':rawId||null;
  const name=$('monthLineName').value.trim(),amount=Number($('monthLineAmount').value),group=$('monthLineGroup').value;
  if(!plan||!Number.isFinite(amount)||amount<0||(id!=='income'&&!name)|| (id!=='income'&&!PLAN_GROUPS.includes(group))){notify('กรุณาตรวจสอบชื่อ ประเภท และจำนวนเงิน');return;}
  const previousState=JSON.stringify(state);const line={id:id||uid(),name,amount:round2(amount),group};
  if(id==='income')plan.incomePlan=round2(amount);else if(id===null)plan.lines.push(line);else {const index=plan.lines.findIndex(x=>x.id===id);if(index>=0)plan.lines[index]=line;else return notify('ไม่พบรายการที่ต้องการแก้ไข');}
  recalculateMonthlyPlan(plan);
  if(saveState()){closeDialog('monthLineDialog');renderMonthlyPlan();notify('บันทึกแผนและคำนวณยอดรวมใหม่แล้ว');}else{state=JSON.parse(previousState);renderMonthlyPlan();}
}

function renderGoals() {
  const list=$('goalsList');if(!list)return;
  const goals=Array.isArray(state.goals)?state.goals:[];
  list.innerHTML=goals.map(g=>{
    const m=goalMetrics(g),date=g.targetDate?new Date(`${g.targetDate}T12:00:00`).toLocaleDateString('th-TH'):'ยังไม่กำหนดวัน';
    const monthly=m.required===null?'ต้องกำหนดกรอบเวลา':money(m.required);
    const funding=(g.fundingSource&&g.fundingSource!=='Not assigned')?g.fundingSource:'ยังไม่กำหนดแหล่งเงิน';
    return `<article class="goal-card"><div class="goal-card-head"><div><small>FINANCIAL GOAL</small><b>${escapeHtml(g.name)}</b></div><span class="status-pill">${m.remaining<=0?'ครบเป้าหมาย':'กำลังสะสม'}</span></div><div class="goal-target">${money(m.target)}</div><div class="goal-progress"><i style="width:${m.progress.toFixed(1)}%"></i></div><div class="goal-meta"><span>สะสม ${money(m.saved)}</span><span>เหลือ ${money(m.remaining)}</span></div><div class="goal-foot"><span>เป้าหมาย ${escapeHtml(date)}</span><span>แนะนำต่อเดือน ${monthly}</span></div><div class="goal-funding">แหล่งเงิน: ${escapeHtml(funding)}</div><div class="goal-actions"><button class="soft-btn" data-edit-goal="${escapeHtml(g.id)}">แก้ไข</button><button class="soft-btn danger-text" data-delete-goal="${escapeHtml(g.id)}">ลบ</button></div></article>`;
  }).join('')||'<div class="empty">ยังไม่มีเป้าหมาย กด “เพิ่มเป้าหมาย” เพื่อเริ่มต้น</div>';
  const target=goals.reduce((s,g)=>s+Math.max(0,Number(g.targetAmount)||0),0),saved=goals.reduce((s,g)=>s+Math.max(0,Number(g.savedAmount)||0),0);
  setText('goalsTargetTotal',money(target));setText('goalsSavedTotal',money(saved));setText('goalsGapTotal',money(Math.max(0,target-saved)));
}
function renderRetirement() {
  const a=state.retirementAssumptions;if(!a){setText('retirementStatus','นำเข้าชุดข้อมูล JARVIS Workbook เพื่อเริ่มต้น หรือกรอกสมมติฐานเอง');return;}
  const ids={retCurrentAge:a.currentAge,retTargetAge:a.targetAge,retStartingCapital:a.startingCapital,retMonthlyContribution:a.monthlyContribution,retAnnualReturn:(Number(a.annualReturn)*100).toFixed(2),retInflation:(Number(a.inflation)*100).toFixed(2)};
  for(const [id,value] of Object.entries(ids)){const el=$(id);if(el&&document.activeElement!==el)el.value=value;}
  const p=calculateRetirementProjection(a);
  renderRetirementResults(p,a);
}
function renderRetirementResults(p,a) {
  setText('retirementStatus',p.valid?`จำลอง ${p.years} ปี · อายุเป้าหมาย ${a.targetAge} ปี · สมมติฐาน ไม่ใช่ผลตอบแทนรับประกัน`:'กรุณาตรวจสอบสมมติฐาน');
  setText('retProjectedValue',p.valid?money(p.projectedValue):'—');setText('retRealValue',p.valid?money(p.realValue):'—');
  if(!p.valid){$('retirementChart').innerHTML='<div class="empty">ช่วงอายุหรือสมมติฐานไม่ถูกต้อง</div>';return;}
  const max=Math.max(1,...p.rows.map(r=>r.closing)),points=p.rows.map((r,i)=>`${(i/(Math.max(1,p.rows.length-1)))*100},${100-(r.closing/max*88+6)}`).join(' ');
  const bars=p.rows.filter((r,i)=>i===0||i===p.rows.length-1||i%Math.max(1,Math.floor(p.rows.length/5))===0).map(r=>`<div class="retirement-point"><span>${r.year} · อายุ ${r.age}</span><b>${money(r.closing)}</b></div>`).join('');
  $('retirementChart').innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="กราฟมูลค่าพอร์ตคาดการณ์"><polyline points="${points}" fill="none" stroke="#20B486" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><div class="retirement-points">${bars}</div>`;
  const scenarios=[0.03,Number(a.annualReturn)||0,0.07].filter((v,i,arr)=>arr.indexOf(v)===i).map(rate=>{const q=calculateRetirementProjection({...a,annualReturn:rate});return {rate,value:q.projectedValue,real:q.realValue};});
  $('retirementScenarios').innerHTML=scenarios.map(x=>`<div class="scenario-row"><span>${x.rate===Number(a.annualReturn)?'Base case':x.rate<Number(a.annualReturn)?'Conservative':'Optimistic'} · ${(x.rate*100).toFixed(1)}%</span><b>${money(x.value)}</b></div>`).join('');
}
function openGoal(goal=null) {
  $('goalForm').reset();$('goalId').value=goal?.id||'';$('goalName').value=goal?.name||'';$('goalTargetAmount').value=goal?.targetAmount??'';$('goalSavedAmount').value=goal?.savedAmount??0;$('goalTargetDate').value=goal?.targetDate||'';$('goalMonthlyContribution').value=goal?.monthlyContribution??'';$('goalFundingSource').value=goal?.fundingSource==='Not assigned'?'':(goal?.fundingSource||'');openDialog('goalDialog');
}
function openWorkbookImport() {
  const imported=state.workbookImportHistory.some(x=>x.sourceId===JARVIS_WORKBOOK_SEED.sourceId);
  setText('workbookPreviewAssets',`${JARVIS_WORKBOOK_SEED.assets.length} รายการ · ฿${JARVIS_WORKBOOK_SEED.assets.reduce((s,x)=>s+x.value,0).toLocaleString('en-US')}`);
  setText('workbookPreviewPlans',`${Object.keys(JARVIS_WORKBOOK_SEED.monthlyPlans).length} เดือนมีแผน · Jan / Feb 2027`);
  setText('workbookPreviewGoals',`${JARVIS_WORKBOOK_SEED.goals.length} เป้าหมาย · รวม ฿${JARVIS_WORKBOOK_SEED.goals.reduce((s,x)=>s+x.targetAmount,0).toLocaleString('en-US')}`);
  $('confirmWorkbookImportBtn').disabled=false;
  $('confirmWorkbookImportBtn').textContent=imported?'ตรวจสอบ / เติมข้อมูลที่ยังขาด':'นำเข้าข้อมูลชุดนี้';
  setText('workbookImportStatus',imported?'เคยนำเข้าแล้ว · สามารถตรวจสอบและเติมรายการที่ยังไม่มีได้ โดยไม่เขียนทับมูลค่าเดิม':'ยังไม่ได้เชื่อมข้อมูลจาก Workbook');
  openDialog('workbookImportDialog');
}
function importWorkbookSeed() {
  const alreadyImported=state.workbookImportHistory.some(x=>x.sourceId===JARVIS_WORKBOOK_SEED.sourceId);
  const previousState=JSON.stringify(state),stats={assetsAdded:0,assetsLinked:0,holdingsAdded:0,goalsAdded:0,monthlyPlansAdded:0,retirementImported:false};
  for(const item of JARVIS_WORKBOOK_SEED.assets){
    const existing=state.assets.find(a=>a.kind==='asset'&&String(a.name||'').trim().toLocaleLowerCase()===item.name.toLocaleLowerCase());
    let asset=existing;
    if(!asset){asset={id:uid(),kind:'asset',name:item.name,category:item.category,value:item.value,assetClass:item.assetClass,units:item.units,unitLabel:item.unitLabel,valuationDate:item.valuationDate,asOfDate:item.valuationDate,source:JARVIS_WORKBOOK_SEED.sourceId};state.assets.push(asset);stats.assetsAdded++;}
    else stats.assetsLinked++;
    if(!item.retirementOnly){
      const before=state.portfolioHoldings.length;syncPortfolioHoldingForAsset(asset);
      if(state.portfolioHoldings.length>before)stats.holdingsAdded++;
    }
  }
  for(const goal of JARVIS_WORKBOOK_SEED.goals){
    if(!state.goals.some(g=>String(g.name||'').trim().toLocaleLowerCase()===goal.name.toLocaleLowerCase())){state.goals.push({...goal,id:uid(),source:JARVIS_WORKBOOK_SEED.sourceId});stats.goalsAdded++;}
  }
  for(const [month,sourcePlan] of Object.entries(JARVIS_WORKBOOK_SEED.monthlyPlans)){if(!state.monthlyPlans[month]){const plan=JSON.parse(JSON.stringify(sourcePlan));plan.month=month;plan.lines=safeArray(plan.lines).map(line=>({...line,id:uid()}));recalculateMonthlyPlan(plan);state.monthlyPlans[month]=plan;stats.monthlyPlansAdded++;}}
  if(!state.retirementAssumptions){state.retirementAssumptions={...JARVIS_WORKBOOK_SEED.retirement};stats.retirementImported=true;}
  state.workbookMeta={sourceId:JARVIS_WORKBOOK_SEED.sourceId,asOfDate:JARVIS_WORKBOOK_SEED.asOfDate,importedAt:new Date().toISOString(),reconciliation:{...JARVIS_WORKBOOK_SEED.reconciliation},notes:['Actual entries in source workbook are empty; no transactions were imported.','Workbook debt value 0 is unverified and must be reconciled.','Opening cash and card debt values 0 are unverified.','Cost basis is blank; investment P/L and return are not calculated.']};
  if(!alreadyImported||stats.assetsAdded>0||stats.holdingsAdded>0||stats.goalsAdded>0||stats.monthlyPlansAdded>0||stats.retirementImported)state.workbookImportHistory.push({id:uid(),sourceId:JARVIS_WORKBOOK_SEED.sourceId,importedAt:new Date().toISOString(),...stats,mode:alreadyImported?'fill-missing':'initial'});
  if(!saveState()){state=JSON.parse(previousState);return {ok:false,message:'บันทึกข้อมูลไม่สำเร็จ ระบบคืนข้อมูลก่อนนำเข้าแล้ว'};}
  return {ok:true,stats,alreadyImported};
}
function parseCsvRows(text) {
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){const ch=text[i],next=text[i+1];if(ch==='"'&&quoted&&next==='"'){field+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===','&&!quoted){row.push(field);field='';}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&next==='\n')i++;row.push(field);if(row.some(v=>String(v).trim()!==''))rows.push(row);row=[];field='';}else field+=ch;}
  row.push(field);if(row.some(v=>String(v).trim()!==''))rows.push(row);return rows;
}
function importMonthlyPlanCsv(text) {
  const rows=parseCsvRows(String(text||'').replace(/^\uFEFF/,''));if(rows.length<2)throw new Error('ไฟล์ CSV ไม่มีข้อมูลรายการ');
  const headers=rows[0].map(x=>String(x).trim());const col=name=>headers.findIndex(h=>h.toLowerCase()===name.toLowerCase());
  const required=['month','incomePlan','name','amount','group'];const indexes=required.map(col);if(indexes.some(i=>i<0))throw new Error('หัวตารางต้องมี month,incomePlan,name,amount,group');
  const grouped={};rows.slice(1).forEach((r,i)=>{const get=k=>String(r[indexes[required.indexOf(k)]]??'').trim();const month=get('month'),income=Number(get('incomePlan')),name=get('name'),amount=Number(get('amount')),group=get('group');if(!validMonth(month)||!Number.isFinite(income)||income<0||!name||!Number.isFinite(amount)||amount<0||!['Fixed expense','Variable expense','Savings / investment'].includes(group))throw new Error(`ข้อมูลแถว ${i+2} ไม่ถูกต้อง`);if(!grouped[month])grouped[month]={month,incomePlan:income,lines:[]};if(grouped[month].incomePlan!==income)throw new Error(`รายรับตามแผนของเดือน ${month} ต้องตรงกันทุกแถว`);grouped[month].lines.push({id:uid(),name,amount:round2(amount),group});});
  const months=Object.keys(grouped);if(!months.length)throw new Error('ไม่พบแถวข้อมูลที่นำเข้าได้');
  const overwrite=months.some(m=>state.monthlyPlans[m]);if(overwrite&&!confirm(`พบแผนเดิม ${months.filter(m=>state.monthlyPlans[m]).join(', ')} ต้องการแทนที่แผนรายเดือนเหล่านี้หรือไม่?`))return {cancelled:true};
  const previousState=JSON.stringify(state);months.forEach(m=>{const plan=grouped[m];recalculateMonthlyPlan(plan);state.monthlyPlans[m]=plan;});
  if(!saveState()){state=JSON.parse(previousState);throw new Error('บันทึกไม่สำเร็จ ระบบคืนข้อมูลก่อนนำเข้าแล้ว');}
  return {months};
}
function renderSettings() {
  setText('storageInfo',`STARK V4 · Schema ${SCHEMA} · ${state.transactions.length} ธุรกรรม · ${state.plannedExpenses.length} แผน · ${state.assets.length} สินทรัพย์/หนี้สิน · ${state.budgetTemplates.length} หมวด Template`);
  const importHistory=Array.isArray(state.workbookImportHistory)?state.workbookImportHistory:[];
  const imported=importHistory.some(x=>x.sourceId===JARVIS_WORKBOOK_SEED.sourceId);
  setText('workbookImportStatus',imported?`นำเข้าแล้วเมื่อ ${new Date(importHistory.find(x=>x.sourceId===JARVIS_WORKBOOK_SEED.sourceId).importedAt).toLocaleString('th-TH')} · ไม่เขียนทับข้อมูลเดิม`:state.workbookMeta?'มีข้อมูล Workbook บางส่วนในระบบ':'ยังไม่ได้เชื่อมข้อมูลจาก Workbook');
  $('openWorkbookImportBtn').disabled=false;$('openWorkbookImportBtn').textContent=imported?'ดูข้อมูล Workbook ที่นำเข้าแล้ว':'ตรวจสอบและนำเข้า Workbook';
  const entries=[...state.savingsLedger].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,12);
  renderModelIntegrity();
  $('savingsLedgerList').innerHTML=entries.map(x=>`<div class="simple-row"><span class="row-icon">${x.amount<0?'↩️':'💰'}</span><span class="row-main"><b>${escapeHtml(x.categoryName||'หมวดงบ')}</b><small>${escapeHtml(fmtMonth(x.month))} · ${(x.channel||'cash')==='card'?'Credit Card':'Cash / Bank'} · ${x.kind==='adjustment'?'ปรับยอด':'ยอดส่วนเกิน'} · ${new Date(x.createdAt).toLocaleDateString('th-TH')}</small></span><span class="row-value"><b class="${x.amount<0?'negative':'positive'}">${x.amount<0?'-':''}${money(Math.abs(x.amount))}</b></span></div>`).join('')||'<div class="empty">ยังไม่มีรายการ Savings Ledger</div>';
}
function renderAll() { renderHome();renderTransactions();renderBudget();renderWealth();renderMonthlyPlan();renderGoals();renderRetirement();renderSettings(); }

function renderBudgetDetail(categoryId) {
  activeCategoryId=categoryId;
  const cat=getMonthBudget().find(x=>x.id===categoryId);if(!cat){notify('ไม่พบหมวดงบนี้');switchPage('budgetPage');return;}
  const cash=categoryState(cat,'cash'),card=categoryState(cat,'card'),planned=cash.planned+card.planned,actualValue=cash.actual+card.actual;
  const forecastOver=cash.remaining<cash.planned||card.remaining<card.planned;
  const status=cash.over||card.over?'มีรายจ่ายจริงเกินงบ':forecastOver?'คาดว่ารายจ่ายตามแผนจะเกินงบ':cash.percent>=80||card.percent>=80?'ใกล้เต็ม':'อยู่ในงบประมาณ';
  $('detailIcon').textContent=cat.icon||iconFor(cat.name);setText('detailName',cat.name);setText('detailMonth',fmtMonth(selectedMonth));setText('detailStatus',status);
  setText('detailBudget',money(cash.budget+card.budget));setText('detailActual',money(actualValue));setText('detailRemaining',money(Math.max(0,cash.remaining)+Math.max(0,card.remaining)));
  setText('detailCashBudget',money(cash.budget));setText('detailCashActual',money(cash.actual));setText('detailCashPlanned',money(cash.planned));setText('detailCashRemaining',(cash.remaining<0?'-':'')+money(Math.abs(cash.remaining)));
  setText('detailCardBudget',money(card.budget));setText('detailCardActual',money(card.actual));setText('detailCardPlanned',money(card.planned));setText('detailCardRemaining',(card.remaining<0?'-':'')+money(Math.abs(card.remaining)));
  $('detailCashProgress').style.width=progressWidth(cash.actual,cash.budget)+'%';$('detailCashProgress').classList.toggle('over',cash.over);
  $('detailCardProgress').style.width=progressWidth(card.actual,card.budget)+'%';$('detailCardProgress').classList.toggle('over',card.over);
  setText('detailPlanned',money(planned));setText('detailForecast',money(actualValue+planned));
  const planItems=occurrencesForMonth().filter(p=>categoryKey(p.category||p.name)===categoryKey(cat.name));
  $('detailPlannedItems').innerHTML=planItems.map(p=>`<article class="simple-row"><span class="row-icon">🗓️</span><span class="row-main"><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.occurrenceDate)} · ${p.method==='card'?'Credit Card':p.method==='bank'?'Bank':'Cash/Bank'}</small></span><span class="row-value"><b>${money(p.amount)}</b></span></article>`).join('')||'<div class="empty">ยังไม่มีแผนในหมวดนี้</div>';
  const items=monthTransactions().filter(t=>t.type==='expense'&&visibleTransaction(t)&&categoryKey(t.category)===categoryKey(cat.name)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  $('detailTransactions').innerHTML=items.map(t=>transactionRow(t,true)).join('')||'<div class="empty">ยังไม่มีรายการจริงในหมวดนี้</div>';
  switchPage('budgetDetailPage');
}
function openDialog(id) { const el=$(id); if(el && !el.open) el.showModal(); }
function closeDialog(id) { const el=$(id); if(el?.open) el.close(); }
function syncTxFields() {
  const type=$('txType').value;
  $('quickExpenseFields').hidden=type!=='expense';
  $('incomeClassWrap').hidden=type!=='income';
  $('txCategory').parentElement.hidden=type!=='expense';
  $('quickRecentWrap').hidden=type!=='expense';
}
function openTransaction(item=null,link=null) {
  $('txForm').reset();pendingScheduleLink=link;pendingMonthlyPlanLink=null;quickShowAllCategories=false;
  const date=item?.date||link?.occurrenceDate||link?.date||dateForMonth(selectedMonth);
  const targetMonth=date.slice(0,7);
  if(item||link){selectedMonth=targetMonth;$('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;syncMonthPickerLabels(selectedMonth);}
  budgetRowsForEntry(targetMonth);
  $('txId').value=item?.id||'';$('txType').value=item?.type||'expense';$('txAmount').value=item?.amount??link?.amount??'';
  $('txDate').value=date;
  const preferredCategory=item?.category||link?.category||chooseDefaultExpenseCategory(targetMonth);
  fillCategorySelect('txCategory',preferredCategory,targetMonth);
  $('txMethod').value=item?.method||link?.method||defaultExpenseItem(targetMonth)?.method||'cash';$('incomeClass').value=item?.incomeClass||'regular';$('txNote').value=item?.note||link?.note||link?.name||'';
  $('txOtherType').value=['payment','saving','transfer'].includes(item?.type)?item.type:'';
  $('quickMore').open=['payment','saving','transfer'].includes(item?.type);
  setText('txDialogTitle',item?'แก้ไขรายการ':'เพิ่มรายการ');syncTxFields();renderQuickEntry();openDialog('txDialog');
}
function openCategory(mode='template',cat=null) {
  $('categoryForm').reset();$('categoryId').value=cat?.id||'';$('categoryMode').value=mode;
  $('categoryDialogTitle').textContent=mode==='month'?'แก้ไขหมวดงบเดือนนี้':cat?'แก้ไข Template':'เพิ่มหมวดงบ';
  $('categoryName').value=cat?.name||'';$('categoryIcon').value=cat?.icon||iconFor(cat?.name||'');$('categoryCashAmount').value=cat?.cashAmount??0;$('categoryCardAmount').value=cat?.cardAmount??0;
  const monthClosed=state.monthlyClosings[selectedMonth]?.status==='closed';
  $('applyCurrentMonth').checked=mode==='month'||(!cat&&!monthClosed);
  $('applyCurrentMonth').disabled=mode==='month'||monthClosed;
  $('applyCurrentMonth').parentElement.hidden=mode==='month';
  $('applyCurrentMonthHint').hidden=mode==='month';
  $('applyCurrentMonthHint').textContent=monthClosed?'เดือนนี้ปิดแล้ว Template จะมีผลกับเดือนใหม่เท่านั้น':'การเปลี่ยน Template จะมีผลกับเดือนใหม่ ไม่เขียนทับงบของเดือนที่ผ่านมา';
  $('categoryName').readOnly=false;$('categoryIcon').disabled=false;
  $('removeMonthCategoryBtn').hidden=mode!=='month';
  $('removeMonthCategoryHint').hidden=mode!=='month';
  openDialog('categoryDialog');
}
function planRangeDates() {
  const start=$('planStartDate').value,end=$('planEndDate').value,frequency=$('planRangeFrequency').value;
  if(!validDate(start)||!validDate(end)||end<start)return {dates:[],error:'กรุณาเลือกวันที่เริ่มต้นและสิ้นสุดให้ถูกต้อง'};
  const selected=[...($('planWeekdayChoices').querySelectorAll?.('input:checked')||[])].map(x=>Number(x.value));
  if(frequency==='custom'&&!selected.length)return {dates:[],error:'กรุณาเลือกวันในสัปดาห์อย่างน้อย 1 วัน'};
  const dates=[];let cursor=new Date(`${start}T12:00:00Z`),last=new Date(`${end}T12:00:00Z`);
  while(cursor<=last&&dates.length<=366){const day=cursor.getUTCDay();const include=frequency==='daily'||(frequency==='weekdays'&&day>=1&&day<=5)||(frequency==='weekends'&&(day===0||day===6))||(frequency==='custom'&&selected.includes(day));if(include)dates.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1);}
  if(dates.length>366)return {dates:[],error:'ช่วงวันที่ยาวเกินไป กรุณาเลือกไม่เกิน 366 รายการ'};
  if(!dates.length)return {dates:[],error:'ไม่มีวันที่ตรงกับเงื่อนไขที่เลือก'};
  return {dates,error:''};
}
function renderPlanRangePreview() {
  const preview=$('planRangePreview');if(!preview)return;
  const result=planRangeDates(),amount=Number($('planAmount').value);
  if(result.error){preview.textContent=result.error;preview.classList.add('is-error');return;}
  preview.classList.remove('is-error');
  const total=Number.isFinite(amount)&&amount>0?amount*result.dates.length:0;
  preview.innerHTML=`<div class="plan-preview-summary"><span>จำนวนรายการ <b>${result.dates.length} รายการ</b></span><span>ยอดรวม Planned <b>${money(total)}</b></span></div><div class="plan-preview-dates">${result.dates.slice(0,8).map(d=>`<span>${escapeHtml(d)}</span>`).join('')}${result.dates.length>8?`<span>+ อีก ${result.dates.length-8} วัน</span>`:''}</div><small>จำนวนเงินที่กรอกเป็นยอดต่อวัน / ต่อครั้ง</small>`;
}
function setPlanMode(mode) {
  const range=mode==='range';$('planSingleFields').hidden=range;$('planRangeFields').hidden=!range;
  document.querySelectorAll('[data-plan-mode]').forEach(b=>{const active=b.dataset.planMode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  $('planDate').required=!range;$('planStartDate').required=range;$('planEndDate').required=range;
  if(range){const fallback=$('planDate').value||dateForMonth(selectedMonth);if(!$('planStartDate').value)$('planStartDate').value=fallback;if(!$('planEndDate').value)$('planEndDate').value=fallback;renderPlanRangePreview();}
}
function renderPlanEntry() {
  const month=($('planDate').value||dateForMonth(selectedMonth)).slice(0,7),cats=budgetRowsForEntry(month),selected=$('planCategory').value;
  const selectedInBudget=cats.some(c=>categoryKey(c.name)===categoryKey(selected));
  const preferred=selected||cats[0]?.name||'';
  if(preferred)$('planCategory').value=preferred;
  const chips=cats.map(c=>`<button type="button" class="quick-category ${categoryKey(c.name)===categoryKey(preferred)?'active':''}" data-plan-category="${escapeHtml(c.name)}" aria-pressed="${categoryKey(c.name)===categoryKey(preferred)}"><span>${escapeHtml(c.icon||iconFor(c.name))}</span><b>${escapeHtml(c.name)}</b></button>`).join('');
  const warning=preferred&&!selectedInBudget?`<span class="form-hint plan-category-warning">หมวดเดิม “${escapeHtml(preferred)}” ไม่มีอยู่ในงบเดือนนี้ รายการนี้จะถูกนับเป็น Planned นอกงบ</span>`:'';
  $('planCategoryChoices').innerHTML=chips+warning||'<span class="form-hint">ยังไม่มีหมวดงบในเดือนนี้ กรุณาเพิ่มหมวดก่อนสร้างแผน</span>';
  document.querySelectorAll('[data-plan-method]').forEach(b=>{const active=b.dataset.planMethod===$('planMethod').value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  document.querySelectorAll('[data-plan-repeat]').forEach(b=>{const active=b.dataset.planRepeat===$('planRepeat').value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  $('planUntilWrap').hidden=$('planRepeat').value==='once';
  if($('planRangeFrequency')){$('planWeekdayChoices').hidden=$('planRangeFrequency').value!=='custom';if(!$('planRangeFields').hidden)renderPlanRangePreview();}
}
function openPlan(plan=null) {
  $('planForm').reset();$('planId').value=plan?.id||'';$('planDialogTitle').textContent=plan?'แก้ไขแผนรายจ่าย':'เพิ่มแผนรายจ่าย';
  $('planName').value=plan?.name||'';$('planAmount').value=plan?.amount??'';$('planDate').value=plan?.date||dateForMonth(selectedMonth);
  fillCategorySelect('planCategory',plan?.category||plan?.name||'',($('planDate').value||selectedMonth+'-01').slice(0,7));$('planMethod').value=plan?.method||'cash';$('planRepeat').value=plan?.repeat||'once';
  $('planUntil').value=plan?.until||'';$('planNote').value=plan?.note||'';$('planMore').open=!!plan?.until||!!plan?.note;
  $('planStartDate').value=plan?.date||dateForMonth(selectedMonth);$('planEndDate').value=plan?.date||dateForMonth(selectedMonth);$('planRangeFrequency').value='daily';($('planWeekdayChoices').querySelectorAll?.('input')||[]).forEach(x=>x.checked=x.value==='1');
  setPlanMode('single');renderPlanEntry();openDialog('planDialog');
}
function openAsset(asset=null) {
  $('assetForm').reset();$('assetId').value=asset?.id||'';$('assetDialogTitle').textContent=asset?'แก้ไขข้อมูล':'เพิ่มสินทรัพย์ / หนี้สิน';
  $('assetKind').value=asset?.kind||'asset';$('assetCategory').value=asset?.category||'cash';$('assetName').value=asset?.name||'';$('assetValue').value=asset?.value??'';$('assetClass').value=asset?.assetClass||'';$('assetUnits').value=asset?.units??'';$('assetUnitLabel').value=asset?.unitLabel||'';$('assetValuationDate').value=asset?.valuationDate||asset?.asOfDate||'';$('assetNote').value=asset?.note||'';openDialog('assetDialog');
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
    {name:r.cat.name,icon:r.cat.icon||iconFor(r.cat.name),label:'Cash / Bank · หัก Planned แล้ว',state:r.cash,transfer:true},
    {name:r.cat.name,icon:r.cat.icon||iconFor(r.cat.name),label:'Credit Card · ไม่โอนเข้า Savings',state:r.card,transfer:false}
  ]).filter(x=>x.state.budget>0||x.state.actual>0||x.state.planned>0).map(x=>{
    const forecastRemaining=round2(x.state.remaining-x.state.planned);
    const value=forecastRemaining<0?`-${money(Math.abs(forecastRemaining))}`:money(forecastRemaining);
    return `<div class="closing-row"><span>${escapeHtml(x.icon)} ${escapeHtml(x.name)} <small>${x.label} · ใช้จริง ${money(x.state.actual)} · Planned ${money(x.state.planned)} · งบ ${money(x.state.budget)}</small></span><b class="${forecastRemaining<0?'negative':'positive'}">${value}</b></div>`;
  }).join('')||'<div class="empty">ยังไม่มีหมวดงบที่กำหนดวงเงิน</div>';
  setText('closingTotal',money(alreadyClosed?(closing.transferAmount||0):stats.forecastCashRemaining));
  const notes=[];
  if(stats.plannedCash>0.004) notes.push(`กัน Planned Cash/Bank ${money(stats.plannedCash)} ไว้แล้ว`);
  if(alreadyClosed&&closing.needsReview) notes.push('พบรายการ Cash/Bank นอกหมวดงบในเดือนที่ปิดแล้ว จึงคงยอด Savings เดิมไว้ชั่วคราว กรุณาจัดหมวดและตรวจสอบยอดอีกครั้ง');
  if(hasUnbudgetedCash(stats)) notes.push(`ต้องจัดหมวดรายการ Cash / Bank นอกงบก่อนปิดเดือน: Planned ${money(stats.unbudgetedPlannedCash)} / Actual ${money(stats.unbudgetedActualCash)}`);
  if(stats.unbudgetedPlannedCard>0.004||stats.unbudgetedActualCard>0.004) notes.push(`มีรายการ Credit Card นอกงบ Planned ${money(stats.unbudgetedPlannedCard)} / Actual ${money(stats.unbudgetedActualCard)} ซึ่งไม่รวมใน Savings`);
  notes.push('โอนเฉพาะยอดเหลือ Cash / Bank หลังหัก Actual และ Planned ที่อยู่ในหมวดงบ; Credit Card ไม่ถือเป็นเงินสด');
  $('closingFootnote').textContent=alreadyClosed?`เดือนนี้ปิดแล้ว หากแก้ไขธุรกรรมหรือ Planned ย้อนหลัง ระบบจะปรับ Savings Ledger เฉพาะ Cash / Bank · ${notes.join(' · ')}`:notes.join(' · ');
  $('confirmClosingBtn').hidden=alreadyClosed;$('confirmClosingBtn').disabled=!alreadyClosed&&hasUnbudgetedCash(stats);$('confirmClosingBtn').textContent=hasUnbudgetedCash(stats)?'จัดหมวด Cash / Bank นอกงบก่อน':'ยืนยันปิดเดือน';$('closedInfo').hidden=!alreadyClosed;
  if(alreadyClosed){$('closedInfo').textContent=`ปิดเมื่อ ${new Date(closing.confirmedAt).toLocaleString('th-TH')} · ${state.savingsLedger.filter(x=>x.month===selectedMonth).length} รายการใน Savings Ledger · ยอด Cash / Bank ${money(closing.transferAmount||0)}`;}
  openDialog('closingDialog');
}
function closeMonth() {
  const month=selectedMonth;
  if(state.monthlyClosings[month]?.status==='closed'){notify('เดือนนี้ปิดไปแล้ว ไม่สร้างรายการซ้ำ');openingClosing();return;}
  if(hasUnbudgetedCash(monthBudgetStats(month))){notify('ยังปิดเดือนไม่ได้: กรุณาจัดหมวด Planned / Actual แบบ Cash / Bank ที่อยู่นอกงบก่อน เพื่อไม่ให้ยอด Savings คลาดเคลื่อน');openingClosing();return;}
  const previousState=JSON.stringify(state);
  const closing={id:uid(),month,status:'closed',confirmedAt:new Date().toISOString(),transferAmount:0};
  state.monthlyClosings[month]=closing;
  syncClosedMonth(month);
  if(saveState()) {notify('ปิดเดือนและบันทึก Savings Ledger แล้ว');renderAll();openingClosing();}
  else {state=JSON.parse(previousState);renderAll();openingClosing();}
}
function formatStorageBackup() {
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`STARK-4.1.0-Backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('ดาวน์โหลด Backup แล้ว');
}
function validateBackup(x) {
  const fail=message=>{throw new Error(message);};
  const hasArray=(key)=>x[key]===undefined||Array.isArray(x[key]);
  const hasObject=(key)=>x[key]===undefined||isRecord(x[key]);
  const validAmount=(v,allowZero=true,allowNegative=false)=>{
    if((typeof v!=='number'&&typeof v!=='string')||(typeof v==='string'&&!v.trim()))return false;
    const n=Number(v);return Number.isFinite(n)&&(allowNegative||n>=0)&&(allowZero||n>0);
  };
  const checkIds=(rows,label,required=false)=>{
    const ids=new Set();
    for(const row of rows){
      if(!isRecord(row))fail(`พบข้อมูล ${label} ที่ไม่ใช่ Object`);
      if(required&&!String(row.id||'').trim())fail(`พบ ${label} ที่ไม่มี ID`);
      if(row.id!==undefined&&row.id!==null&&row.id!==''){
        const id=String(row.id);if(ids.has(id))fail(`พบ ID ${label} ซ้ำ: ${id}`);ids.add(id);
      }
    }
  };
  if(!isRecord(x)||![3,4,5].includes(Number(x.schemaVersion)))fail('ไฟล์นี้ไม่ใช่ Backup ของ STARK V3 หรือไม่รองรับ Schema');
  if(!Array.isArray(x.transactions)||!Array.isArray(x.assets)||!isRecord(x.budgets))fail('Backup ขาดข้อมูลหลัก (Transactions / Assets / Budgets)');
  for(const key of ['plannedExpenses','completedSchedules','budgetTemplates','savingsLedger','portfolioHoldings','goals','workbookImportHistory'])if(!hasArray(key))fail(`ข้อมูล ${key} ต้องเป็น Array`);
  for(const key of ['monthlyBudgets','monthlyClosings','monthlyPlans'])if(!hasObject(key))fail(`ข้อมูล ${key} ต้องเป็น Object`);
  if(x.workbookMeta!==undefined&&x.workbookMeta!==null&&!isRecord(x.workbookMeta))fail('ข้อมูล Workbook Meta ไม่ถูกต้อง');
  if(x.retirementAssumptions!==undefined&&x.retirementAssumptions!==null&&!isRecord(x.retirementAssumptions))fail('ข้อมูล Retirement Assumptions ไม่ถูกต้อง');
  if(x.uiPreferences!==undefined&&!isRecord(x.uiPreferences))fail('ข้อมูล Dashboard Preferences ไม่ถูกต้อง');
  if(isRecord(x.uiPreferences?.dashboard)){if(x.uiPreferences.dashboard.preset!==undefined&&!['simple','full','wealth','custom'].includes(x.uiPreferences.dashboard.preset))fail('Dashboard preset ไม่ถูกต้อง');for(const key of ['visible','collapsed'])if(x.uiPreferences.dashboard[key]!==undefined&&!isRecord(x.uiPreferences.dashboard[key]))fail(`Dashboard ${key} ต้องเป็น Object`);for(const [key,value] of Object.entries(x.uiPreferences.dashboard.visible||{}))if(typeof value!=='boolean')fail(`Dashboard visibility ${key} ต้องเป็น Boolean`);for(const [key,value] of Object.entries(x.uiPreferences.dashboard.collapsed||{}))if(typeof value!=='boolean')fail(`Dashboard collapsed ${key} ต้องเป็น Boolean`);}
  checkIds(safeArray(x.goals),'เป้าหมาย');
  for(const goal of safeArray(x.goals)){if(!isRecord(goal)||!String(goal.name||'').trim()||!validAmount(goal.targetAmount,false)||(goal.savedAmount!==undefined&&!validAmount(goal.savedAmount,true))||(goal.monthlyContribution!==undefined&&goal.monthlyContribution!==null&&!validAmount(goal.monthlyContribution,true))||(goal.targetDate&& !validDate(goal.targetDate)))fail('ข้อมูล Goals ไม่ถูกต้อง');}
  checkIds(safeArray(x.portfolioHoldings),'Portfolio Holding');
  for(const holding of safeArray(x.portfolioHoldings))if(!isRecord(holding)||!String(holding.name||'').trim()||(holding.reportedValue!==undefined&&!validAmount(holding.reportedValue,true))||(holding.category!==undefined&&!PORTFOLIO_CATEGORIES.includes(holding.category)&&holding.category!=='retirement'))fail('ข้อมูล Portfolio Holding ไม่ถูกต้อง');
  for(const [month,plan] of Object.entries(x.monthlyPlans||{})){
    if(!validMonth(month)||!isRecord(plan)||!Array.isArray(plan.lines)|| (plan.month!==undefined&&plan.month!==month) || (plan.incomePlan!==undefined&&!validAmount(plan.incomePlan,true)))fail(`ข้อมูล Monthly Plan เดือน ${month} ไม่ถูกต้อง`);
    const lineIds=new Set();for(const line of plan.lines){if(!isRecord(line)||!String(line.name||'').trim()||!validAmount(line.amount,true)||!PLAN_GROUPS.includes(line.group))fail(`รายการใน Monthly Plan ${month} ไม่ถูกต้อง`);if(line.id){if(lineIds.has(String(line.id)))fail(`Monthly Plan ${month} มีรหัสรายการซ้ำ`);lineIds.add(String(line.id));}}
  }
  if(x.retirementAssumptions&&!validateRetirementAssumptions(x.retirementAssumptions).valid)fail(`Retirement Assumptions ไม่ถูกต้อง: ${validateRetirementAssumptions(x.retirementAssumptions).message}`);
  const txTypes=new Set(['income','expense','payment','saving','transfer']);
  const statuses=new Set(['ACTUAL','PENDING','TEST','VOID']);
  checkIds(x.transactions,'ธุรกรรม',Number(x.schemaVersion)>=5);
  for(const t of x.transactions){
    if(!txTypes.has(t.type))fail(`ประเภทธุรกรรมไม่ถูกต้อง: ${t.type||'ไม่ระบุ'}`);
    if(!validAmount(t.amount,false)||!validDate(t.date))fail(`ข้อมูลจำนวนเงินหรือวันที่ของธุรกรรม ${t.id} ไม่ถูกต้อง`);
    if(t.status!==undefined&&!statuses.has(String(t.status).toUpperCase()))fail(`สถานะธุรกรรม ${t.id} ไม่ถูกต้อง`);
    if(t.type==='expense'&&t.method!==undefined&&!['cash','bank','card'].includes(t.method))fail(`ช่องทางชำระของธุรกรรม ${t.id} ไม่ถูกต้อง`);
    if(t.monthlyPlanMonth!==undefined&&(!validMonth(t.monthlyPlanMonth)||!String(t.monthlyPlanLineId||'').trim()))fail(`ข้อมูล Monthly Plan Link ของธุรกรรม ${t.id} ไม่ถูกต้อง`);
  }
  checkIds(x.assets,'สินทรัพย์');
  for(const a of x.assets){
    if(typeof a.name!=='string'||!a.name.trim())fail('ชื่อสินทรัพย์ / หนี้สินต้องไม่ว่าง');
    if(a.kind!==undefined&&!['asset','debt'].includes(a.kind))fail(`ประเภทสินทรัพย์ ${a.name||''} ไม่ถูกต้อง`);
    if(a.category!==undefined&&!ASSET_TYPES.some(t=>t.id===a.category))fail(`หมวดสินทรัพย์ ${a.name||''} ไม่ถูกต้อง`);
    if(a.value!==undefined&&!validAmount(a.value,true))fail(`มูลค่าสินทรัพย์ ${a.name||''} ไม่ถูกต้อง`);
  }
  const plans=safeArray(x.plannedExpenses);checkIds(plans,'Planned Expense');
  for(const p of plans){
    if(typeof p.name!=='string'||!p.name.trim()||!validAmount(p.amount,false)||!validDate(p.date))fail(`ข้อมูล Planned Expense ${p.id||''} ไม่ถูกต้อง`);
    if(p.method!==undefined&&!['cash','bank','card'].includes(p.method))fail(`ช่องทางของ Planned Expense ${p.name} ไม่ถูกต้อง`);
    if(p.repeat!==undefined&&!['once','monthly','yearly'].includes(p.repeat))fail(`รูปแบบการเกิดซ้ำของ Planned Expense ${p.name} ไม่ถูกต้อง`);
    if(p.until!==undefined&&p.until!==''&&(!validDate(p.until)||p.until<p.date))fail(`วันสิ้นสุดของ Planned Expense ${p.name} ไม่ถูกต้อง`);
    if(p.status!==undefined&&!['active','cancelled'].includes(p.status))fail(`สถานะ Planned Expense ${p.name} ไม่ถูกต้อง`);
    if(p.planGroupStart!==undefined&&p.planGroupStart!==''&&!validDate(p.planGroupStart))fail(`วันเริ่มต้นกลุ่ม Planned ${p.name} ไม่ถูกต้อง`);
    if(p.planGroupEnd!==undefined&&p.planGroupEnd!==''&&!validDate(p.planGroupEnd))fail(`วันสิ้นสุดกลุ่ม Planned ${p.name} ไม่ถูกต้อง`);
    if(p.planGroupFrequency!==undefined&&!['daily','weekdays','weekends','custom'].includes(p.planGroupFrequency))fail(`ความถี่กลุ่ม Planned ${p.name} ไม่ถูกต้อง`);
  }
  if(x.completedSchedules!==undefined){
    const seenSchedules=new Set();
    for(const value of x.completedSchedules){
      if(typeof value!=='string'||!value.includes('|'))fail('ข้อมูล Completed Schedules ไม่ถูกต้อง');
      const split=value.lastIndexOf('|'),id=value.slice(0,split),month=value.slice(split+1);
      if(!id||!validMonth(month)||seenSchedules.has(value))fail('ข้อมูล Completed Schedules มี ID/เดือนผิดหรือซ้ำ');
      seenSchedules.add(value);
    }
  }
  const checkBudgetRows=(rows,label,uniqueNames=true)=>{
    if(!Array.isArray(rows))fail(`${label} ต้องเป็น Array`);
    checkIds(rows,label);
    const names=new Set();
    for(const row of rows){
      if(typeof row.name!=='string'||!row.name.trim())fail(`${label} มีชื่อหมวดว่าง`);
      const key=categoryKey(row.name);
      if(uniqueNames&&names.has(key))fail(`${label} มีชื่อหมวดซ้ำ: ${row.name}`);
      names.add(key);
      for(const field of ['amount','cashAmount','cardAmount'])if(row[field]!==undefined&&!validAmount(row[field],true))fail(`${label} หมวด ${row.name} มี ${field} ไม่ถูกต้อง`);
    }
  };
  for(const [month,budget] of Object.entries(x.budgets)){
    if(!validMonth(month)||!isRecord(budget))fail(`โครงสร้างงบเดิมของเดือน ${month} ไม่ถูกต้อง`);
    for(const channel of ['cash','card'])if(budget[channel]!==undefined)checkBudgetRows(budget[channel],`งบ ${month} ${channel}`);
  }
  for(const [month,rows] of Object.entries(x.monthlyBudgets||{})){
    if(!validMonth(month))fail(`เดือนใน Monthly Budgets ไม่ถูกต้อง: ${month}`);
    checkBudgetRows(rows,`Monthly Budget ${month}`);
  }
  if(x.budgetTemplates!==undefined){
    checkBudgetRows(x.budgetTemplates,'Budget Template',false);
    const activeNames=new Set();
    for(const template of x.budgetTemplates.filter(row=>row.active!==false)){const key=categoryKey(template.name);if(activeNames.has(key))fail(`Budget Template มีชื่อหมวดที่เปิดใช้งานซ้ำ: ${template.name}`);activeNames.add(key);}
  }
  const ledger=safeArray(x.savingsLedger);checkIds(ledger,'Savings Ledger');
  for(const row of ledger){
    if(!validMonth(row.month)||!validAmount(row.amount,true,true))fail('ข้อมูล Savings Ledger ไม่ถูกต้อง');
    if(row.channel!==undefined&&!['cash','card'].includes(row.channel))fail('ช่องทาง Savings Ledger ไม่ถูกต้อง');
  }
  for(const [month,closing] of Object.entries(x.monthlyClosings||{})){
    if(!validMonth(month)||!isRecord(closing))fail(`ข้อมูล Monthly Closing เดือน ${month} ไม่ถูกต้อง`);
    if(closing.month!==undefined&&closing.month!==month)fail(`เดือนภายใน Monthly Closing ไม่ตรงกับ Key: ${month}`);
    if(closing.status!==undefined&&closing.status!=='closed')fail(`สถานะ Monthly Closing เดือน ${month} ไม่ถูกต้อง`);
    if(closing.transferAmount!==undefined&&!validAmount(closing.transferAmount,true,true))fail(`ยอดปิดเดือน ${month} ไม่ถูกต้อง`);
    if(closing.plannedReserve!==undefined&&!validAmount(closing.plannedReserve,true,true))fail(`ยอด Planned Reserve ${month} ไม่ถูกต้อง`);
  }
  return true;
}
function saveTransaction(oldItem=null,keepOpen=false) {
  const amount=Number($('txAmount').value),date=$('txDate').value,type=$('txType').value;
  if(!Number.isFinite(amount)||amount<=0||!validDate(date)){notify('กรุณาตรวจสอบจำนวนเงินและวันที่');return;}
  const category=type==='expense'?$('txCategory').value.trim():type==='payment'?'ชำระบัตรเครดิต':type==='income'?($('incomeClass').value==='special'?'รายรับพิเศษ':'รายรับประจำ'):$('txNote').value.trim()||type;
  if(type==='expense'&&!category){notify('กรุณาเลือกหมวดงบ');return;}
  const item={id:$('txId').value||uid(),type,amount,date,status:oldItem?.status||'ACTUAL',category,method:type==='expense'?$('txMethod').value:'cash',incomeClass:type==='income'?$('incomeClass').value:'regular',note:$('txNote').value.trim(),...(oldItem?.monthlyPlanMonth&&oldItem?.monthlyPlanLineId?{monthlyPlanMonth:oldItem.monthlyPlanMonth,monthlyPlanLineId:oldItem.monthlyPlanLineId}:pendingMonthlyPlanLink?{monthlyPlanMonth:pendingMonthlyPlanLink.month,monthlyPlanLineId:pendingMonthlyPlanLink.lineId}:{})};
  const transactionMonth=date.slice(0,7);
  if(type==='expense'&&actual(item)&&item.method!=='card'&&state.monthlyClosings[transactionMonth]?.status==='closed'&&!isBudgetedCategory(transactionMonth,category)){notify('บันทึกไม่ได้: เดือนนี้ปิดแล้ว กรุณาเลือกหมวด Cash/Bank ที่มีงบ หรือปรับงบเดือนนั้นก่อน');return;}
  const previousState=JSON.stringify(state);
  const oldMonth=oldItem?.date?.slice(0,7);const scheduleRef=oldItem?.scheduleId?{id:oldItem.scheduleId,month:oldItem.scheduleMonth}:pendingScheduleLink?{id:pendingScheduleLink.id,month:pendingScheduleLink.month}:null;
  if(scheduleRef&&type==='expense'){item.scheduleId=scheduleRef.id;item.scheduleMonth=scheduleRef.month;}
  if(oldItem){const idx=state.transactions.findIndex(t=>t.id===oldItem.id);if(idx>=0)state.transactions[idx]=item;else state.transactions.push(item);}else state.transactions.push(item);
  if(scheduleRef)syncScheduleCompletion(scheduleRef,type,item.status);
  const newMonth=date.slice(0,7);const adjusted=syncClosedMonths([oldMonth,newMonth,scheduleRef?.month]);
  if(saveState()){
    selectedMonth=newMonth;$('monthPick').value=selectedMonth;$('budgetMonth').value=selectedMonth;syncMonthPickerLabels(selectedMonth);
    pendingScheduleLink=null;pendingMonthlyPlanLink=null;renderAll();
    if(keepOpen&&!oldItem){openTransaction();notify(adjusted?'บันทึกแล้ว · ปรับยอด Savings เดือนที่ปิดไว้':'บันทึกแล้ว เพิ่มรายการถัดไปได้เลย');}
    else {closeDialog('txDialog');if($('budgetDetailPage').classList.contains('active'))renderBudgetDetail(activeCategoryId);notify(adjusted?'บันทึกรายการแล้ว และปรับยอด Savings ของเดือนที่ปิดไว้':'บันทึกรายการแล้ว');}
  } else {state=JSON.parse(previousState);renderAll();}
}

function bindEvents() {
  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>switchPage(b.dataset.page)));
  document.querySelectorAll('[data-dashboard-toggle]').forEach(input=>input.addEventListener('change',()=>{
    const key=input.dataset.dashboardToggle,prefs=dashboardPreferences(),previous=prefs.visible[key],previousPreset=prefs.preset;prefs.visible[key]=input.checked;prefs.preset='custom';
    if(!saveState()){if(previous===undefined)delete prefs.visible[key];else prefs.visible[key]=previous;prefs.preset=previousPreset;input.checked=previous!==false;}
    applyDashboardPreferences();
  }));
  document.querySelectorAll('[data-dashboard-collapse]').forEach(el=>el.addEventListener('toggle',()=>saveDashboardCollapseState(el.dataset.dashboardCollapse,el.open,el)));
  $('dashboardExpandAllBtn').addEventListener('click',()=>{
    const prefs=dashboardPreferences(),previous=JSON.stringify(prefs.collapsed);document.querySelectorAll('[data-dashboard-collapse]').forEach(el=>{el.open=true;prefs.collapsed[el.dataset.dashboardCollapse]=false;});
    if(!saveState()){prefs.collapsed=JSON.parse(previous);applyDashboardPreferences();}
  });
  $('dashboardCollapseAllBtn').addEventListener('click',()=>{
    const prefs=dashboardPreferences(),previous=JSON.stringify(prefs.collapsed);document.querySelectorAll('[data-dashboard-collapse]').forEach(el=>{el.open=false;prefs.collapsed[el.dataset.dashboardCollapse]=true;});
    if(!saveState()){prefs.collapsed=JSON.parse(previous);applyDashboardPreferences();}
  });
  $('dashboardResetBtn').addEventListener('click',()=>{if(applyDashboardPreset('simple'))notify('คืนค่ามุมมอง Dashboard แบบกระชับแล้ว');});
  document.querySelectorAll('[data-dashboard-preset]').forEach(button=>button.addEventListener('click',()=>{if(applyDashboardPreset(button.dataset.dashboardPreset))notify(`เปลี่ยนมุมมอง Dashboard เป็น ${button.textContent.trim()} แล้ว`);}));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>switchPage(b.dataset.go)));
  $('monthPick').addEventListener('change',e=>selectMonth(e.target.value));
  $('budgetMonth').addEventListener('change',e=>selectMonth(e.target.value));
  $('themeBtn').addEventListener('click',()=>{
    document.body.classList.toggle('dark');localStorage.setItem(KEY+'_theme',document.body.classList.contains('dark')?'dark':'light');$('themeIcon').textContent=document.body.classList.contains('dark')?'☀':'◐';
  });
  $('settingsBtn').addEventListener('click',()=>switchPage('settingsPage'));
  $('navAddBtn').addEventListener('click',()=>openTransaction());$('addTransactionBtn').addEventListener('click',()=>openTransaction());
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.dataset.close)));
  $('txType').addEventListener('change',()=>{syncTxFields();renderQuickEntry();});
  $('txDate').addEventListener('change',()=>{const month=$('txDate').value.slice(0,7);if(month){const selected=$('txCategory').value;budgetRowsForEntry(month);fillCategorySelect('txCategory',selected,month);renderQuickEntry();}});
  document.querySelectorAll('[data-quick-type]').forEach(b=>b.addEventListener('click',()=>setQuickType(b.dataset.quickType)));
  document.querySelectorAll('[data-quick-method]').forEach(b=>b.addEventListener('click',()=>{$('txMethod').value=b.dataset.quickMethod;renderQuickEntry();}));
  $('quickCategoryChoices').addEventListener('click',e=>{const b=e.target.closest('[data-quick-category]');if(b){$('txCategory').value=b.dataset.quickCategory;renderQuickEntry();}});
  $('quickCategoryAll').addEventListener('click',e=>{const b=e.target.closest('[data-quick-category]');if(b){$('txCategory').value=b.dataset.quickCategory;renderQuickEntry();}});
  $('quickCategoryAllToggle').addEventListener('click',()=>{quickShowAllCategories=!quickShowAllCategories;renderQuickEntry();});
  $('quickRecent').addEventListener('click',e=>{const b=e.target.closest('[data-use-recent]');if(!b)return;const t=state.transactions.find(x=>x.id===b.dataset.useRecent);if(!t)return;$('txAmount').value=t.amount;$('txCategory').value=t.category;$('txMethod').value=t.method||'cash';$('txNote').value=t.note||'';renderQuickEntry();$('txAmount').focus({preventScroll:true});});
  $('txOtherType').addEventListener('change',e=>{if(e.target.value)setQuickType(e.target.value);});
  $('txForm').addEventListener('submit',e=>{e.preventDefault();const id=$('txId').value;const old=id?state.transactions.find(t=>t.id===id):null;saveTransaction(old,e.submitter?.dataset?.saveAnother==='true');});
  $('categoryForm').addEventListener('submit',e=>{
    e.preventDefault();const mode=$('categoryMode').value,id=$('categoryId').value,name=$('categoryName').value.trim(),cashAmount=Number($('categoryCashAmount').value||0),cardAmount=Number($('categoryCardAmount').value||0),icon=$('categoryIcon').value;
    if(!name||!Number.isFinite(cashAmount)||cashAmount<0||!Number.isFinite(cardAmount)||cardAmount<0){notify('กรุณาตรวจสอบชื่อหมวดและวงเงินทั้งสองช่องทาง');return;}
    const previousState=JSON.stringify(state);
    if(mode==='month'){
      const renamed=renameBudgetCategory(id,name,icon,selectedMonth);if(!renamed.ok)return notify(renamed.message);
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
    else {state=JSON.parse(previousState);renderAll();}
  });
  $('manageTemplateBtn').addEventListener('click',openTemplateManager);
  $('addCategoryBtn').addEventListener('click',()=>openCategory('template'));
  $('addTemplateCategoryBtn').addEventListener('click',()=>{closeDialog('templateDialog');openCategory('template');});
  $('templateList').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-template]'),remove=e.target.closest('[data-remove-template]');
    if(edit){const t=state.budgetTemplates.find(x=>x.id===edit.dataset.editTemplate);if(t){closeDialog('templateDialog');openCategory('template',t);}}
    if(remove){const t=state.budgetTemplates.find(x=>x.id===remove.dataset.removeTemplate);if(t&&confirm(`นำ “${t.name}” ออกจาก Template สำหรับเดือนใหม่? ข้อมูลเดือนเก่าจะยังอยู่`)){const previousState=JSON.stringify(state);t.active=false;if(saveState()){openTemplateManager();renderAll();notify('นำออกจาก Template แล้ว');}else{state=JSON.parse(previousState);renderAll();}}}
  });
  $('budgetCategories').addEventListener('click',e=>{const b=e.target.closest('[data-open-budget]');if(b)renderBudgetDetail(b.dataset.openBudget);});
  $('homeBudgetList').addEventListener('click',e=>{const b=e.target.closest('[data-open-budget]');if(b){switchPage('budgetPage');renderBudgetDetail(b.dataset.openBudget);}});
  $('detailBack').addEventListener('click',()=>switchPage('budgetPage'));
  $('editMonthBudgetBtn').addEventListener('click',()=>{const cat=getMonthBudget().find(x=>x.id===activeCategoryId);if(cat)openCategory('month',cat);});
  $('removeMonthCategoryBtn').addEventListener('click',()=>{if(!confirm('นำหมวดนี้ออกจากเดือนที่เลือกหรือไม่? Template ของเดือนใหม่จะยังคงอยู่'))return;const previousState=JSON.stringify(state);const result=removeMonthCategory($('categoryId').value,selectedMonth);if(!result.ok){notify(result.message);return;}if(saveState()){closeDialog('categoryDialog');switchPage('budgetPage');renderAll();notify(`นำ “${result.name}” ออกจากเดือนนี้แล้ว (Template เดือนใหม่ยังอยู่)`);}else{state=JSON.parse(previousState);renderAll();notify('บันทึกไม่สำเร็จ ระบบคืนข้อมูลเดิมแล้ว');}});
  $('detailAddExpenseBtn').addEventListener('click',()=>{const cat=getMonthBudget().find(x=>x.id===activeCategoryId);openTransaction(null,null);if(cat){$('txCategory').value=cat.name;}});
  $('addPlanBtn').addEventListener('click',()=>openPlan());
  document.querySelectorAll('[data-plan-mode]').forEach(b=>b.addEventListener('click',()=>setPlanMode(b.dataset.planMode)));
  ['planStartDate','planEndDate','planAmount'].forEach(id=>$(id).addEventListener('input',()=>{if(id==='planStartDate'&&validDate($('planStartDate').value)){$('planDate').value=$('planStartDate').value;const keep=$('planCategory').value;fillCategorySelect('planCategory',keep,$('planStartDate').value.slice(0,7));renderPlanEntry();}renderPlanRangePreview();}));
  $('planRangeFrequency').addEventListener('change',()=>{ $('planWeekdayChoices').hidden=$('planRangeFrequency').value!=='custom';renderPlanRangePreview(); });
  $('planWeekdayChoices').addEventListener('change',renderPlanRangePreview);
  $('planDate').addEventListener('change',()=>{const month=$('planDate').value.slice(0,7);if(month){const selected=$('planCategory').value;budgetRowsForEntry(month);fillCategorySelect('planCategory',selected,month);renderPlanEntry();}});
  $('planCategoryChoices').addEventListener('click',e=>{const b=e.target.closest('[data-plan-category]');if(b){$('planCategory').value=b.dataset.planCategory;renderPlanEntry();}});
  document.querySelectorAll('[data-plan-method]').forEach(b=>b.addEventListener('click',()=>{$('planMethod').value=b.dataset.planMethod;renderPlanEntry();}));
  document.querySelectorAll('[data-plan-repeat]').forEach(b=>b.addEventListener('click',()=>{$('planRepeat').value=b.dataset.planRepeat;renderPlanEntry();if(b.dataset.planRepeat!=='once')$('planMore').open=true;}));
  $('planForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('planId').value,name=$('planName').value.trim(),category=$('planCategory').value,amount=Number($('planAmount').value),date=$('planDate').value;
    const method=$('planMethod').value,repeat=$('planRepeat').value,until=$('planUntil').value,rangeMode=!$('planRangeFields').hidden;
    const range=rangeMode?planRangeDates():{dates:[date],error:''};
    if(!name||!category||!Number.isFinite(amount)||amount<=0||(!rangeMode&&!validDate(date))||range.error||!['cash','bank','card'].includes(method)||(!rangeMode&&!['once','monthly','yearly'].includes(repeat))||(!rangeMode&&until&&(!validDate(until)||until<date))){notify(range.error||'กรุณาตรวจสอบชื่อ จำนวนเงิน วันที่ ช่องทาง และช่วงเวลาของแผน');return;}
    if(id&&rangeMode){notify('การแก้ไขรายการเดิมยังเป็นแบบรายรายการ กรุณาเปิดแผนใหม่เพื่อสร้างชุดหลายวัน');return;}
    const previousState=JSON.stringify(state);
    const common={name,category,amount,method,note:$('planNote').value.trim(),status:'active'};
    const savedPlanIds=[];
    if(rangeMode){
      const planGroupId=uid();
      for(const occurrenceDate of range.dates){
        const planId=uid();
        state.plannedExpenses.push({...common,id:planId,date:occurrenceDate,repeat:'once',until:'',planGroupId,planGroupStart:$('planStartDate').value,planGroupEnd:$('planEndDate').value,planGroupFrequency:$('planRangeFrequency').value});
        savedPlanIds.push(planId);
      }
    }else{
      const existingPlan=id?state.plannedExpenses.find(p=>p.id===id):null;
      const plan={...(existingPlan||{}),...common,id:id||uid(),date,repeat,until};
      if(id){const idx=state.plannedExpenses.findIndex(p=>p.id===id);if(idx>=0)state.plannedExpenses[idx]=plan;else state.plannedExpenses.push(plan);}else state.plannedExpenses.push(plan);
      savedPlanIds.push(plan.id);
    }
    // Validate every newly-created occurrence. Multi-date plans have no single `plan` variable.
    const unbudgetedClosedPlan=savedPlanIds.some(planId=>hasUnbudgetedClosedCashPlan(planId));
    if(unbudgetedClosedPlan){state=JSON.parse(previousState);notify('บันทึกไม่ได้: แผน Cash/Bank ที่อยู่ในเดือนปิดแล้วต้องเลือกหมวดที่มีงบในเดือนนั้น');return;}
    const adjusted=syncClosedMonths(Object.keys(state.monthlyClosings));
    if(saveState()){closeDialog('planDialog');renderAll();notify(adjusted?'บันทึกแผนและปรับ Savings ของเดือนที่ปิดแล้ว':'บันทึกแผนรายจ่ายแล้ว');}
    else {state=JSON.parse(previousState);renderAll();}
  });
  $('plannedList').addEventListener('click',e=>{
    const record=e.target.closest('[data-record-plan]'),edit=e.target.closest('[data-edit-plan]'),cancel=e.target.closest('[data-cancel-plan]');
    if(record){const p=state.plannedExpenses.find(x=>x.id===record.dataset.recordPlan);if(p){const month=record.dataset.occMonth;const day=Math.min(Number(p.date.slice(-2)),monthEnd(month));openTransaction(null,{...p,date:p.repeat==='once'?p.date:`${month}-${String(day).padStart(2,'0')}`,month,category:p.category||p.name});}}
    if(edit){const p=state.plannedExpenses.find(x=>x.id===edit.dataset.editPlan);if(p)openPlan(p);}
    if(cancel){const p=state.plannedExpenses.find(x=>x.id===cancel.dataset.cancelPlan);const group=p?.planGroupId?state.plannedExpenses.filter(x=>x.planGroupId===p.planGroupId&&x.status!=='cancelled'):[p];const prompt=p?.planGroupId?`ยกเลิก Planned ที่ยังค้างอยู่ทั้งหมดในชุดนี้ (${group.length} รายการ) หรือไม่?`:p&&p.repeat&&p.repeat!=='once'?'หยุดแผนนี้และงวดที่เกิดขึ้นในอนาคตทั้งหมดหรือไม่?':'ยกเลิกแผนรายจ่ายนี้หรือไม่?';if(p&&confirm(prompt)){const previousState=JSON.stringify(state);group.filter(Boolean).forEach(x=>x.status='cancelled');const adjusted=syncClosedMonths(Object.keys(state.monthlyClosings));if(saveState()){renderAll();notify(adjusted?'ยกเลิกแผนและปรับ Savings ของเดือนที่ปิดแล้ว':'ยกเลิกแผนแล้ว');}else{state=JSON.parse(previousState);renderAll();}}}
  });
  $('addAssetBtn').addEventListener('click',()=>openAsset());
  $('assetForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('assetId').value,kind=$('assetKind').value,category=$('assetCategory').value,name=$('assetName').value.trim(),value=Number($('assetValue').value),unitsRaw=$('assetUnits').value,units=unitsRaw===''?null:Number(unitsRaw),valuationDate=$('assetValuationDate').value;
    if(!name||!Number.isFinite(value)||value<0||(unitsRaw!==''&&(!Number.isFinite(units)||units<0))||(valuationDate&&!validDate(valuationDate))){notify('กรุณาตรวจสอบชื่อ มูลค่า จำนวนหน่วย และวันที่ประเมิน');return;}
    const duplicate=state.assets.find(a=>a.id!==id&&a.kind===kind&&categoryKey(a.name)===categoryKey(name));
    if(duplicate&&!confirm(`มีรายการประเภทเดียวกันชื่อ “${duplicate.name}” อยู่แล้ว อาจทำให้มูลค่าสินทรัพย์ซ้ำ ต้องการบันทึกเป็นอีกรายการหรือไม่?`))return;
    const previousState=JSON.stringify(state);
    const existing=id?state.assets.find(x=>x.id===id):null;const item={...(existing||{}),id:id||uid(),kind,category,name,value,assetClass:$('assetClass').value.trim(),units,unitLabel:$('assetUnitLabel').value.trim(),valuationDate,note:$('assetNote').value.trim()};if(id){const idx=state.assets.findIndex(x=>x.id===id);if(idx>=0)state.assets[idx]=item;}else state.assets.push(item);syncPortfolioHoldingForAsset(item);
    if(saveState()){closeDialog('assetDialog');renderAll();notify('บันทึกข้อมูลแล้ว');}else{state=JSON.parse(previousState);renderAll();}
  });
  $('assetList').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-asset]'),del=e.target.closest('[data-delete-asset]');
    if(edit){const a=state.assets.find(x=>x.id===edit.dataset.editAsset);if(a)openAsset(a);}
    if(del&&confirm('ลบข้อมูลนี้หรือไม่?')){const previousState=JSON.stringify(state),assetId=del.dataset.deleteAsset;state.assets=state.assets.filter(x=>x.id!==assetId);state.portfolioHoldings=state.portfolioHoldings.filter(x=>x.assetId!==assetId);if(saveState()){renderAll();notify('ลบข้อมูลแล้ว');}else{state=JSON.parse(previousState);renderAll();}}
  });
  $('reviewClosingBtn').addEventListener('click',openingClosing);$('confirmClosingBtn').addEventListener('click',()=>{if(confirm('ยืนยันปิดเดือนนี้หรือไม่? ระบบจะบันทึกเฉพาะยอด Cash/Bank หลังหัก Actual และ Planned ที่ยังค้างในหมวดงบ โดยไม่รวม Credit Card'))closeMonth();});
  $('transactionList').addEventListener('click',handleTransactionActions);
  $('detailTransactions').addEventListener('click',handleTransactionActions);
  $('homeRecent').addEventListener('click',handleTransactionActions);
  $('searchInput').addEventListener('input',renderTransactions);$('typeFilter').addEventListener('change',renderTransactions);$('showVoidedTransactions').addEventListener('change',renderTransactions);
  $('monthlyPlanMonth').addEventListener('change',renderMonthlyPlan);
  $('addMonthlyPlanMonthBtn').addEventListener('click',openMonthlyPlanMonthDialog);
  $('copyMonthlyPlanMonthBtn').addEventListener('click',openMonthlyPlanMonthDialog);
  $('monthlyPlanMonthForm').addEventListener('submit',createMonthlyPlanMonth);
  $('addGoalBtn').addEventListener('click',()=>openGoal());
  $('goalForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('goalId').value,name=$('goalName').value.trim(),target=Number($('goalTargetAmount').value),saved=Number($('goalSavedAmount').value||0),targetDate=$('goalTargetDate').value,monthlyRaw=$('goalMonthlyContribution').value,monthly=monthlyRaw===''?null:Number(monthlyRaw),fundingSource=$('goalFundingSource').value.trim()||'Not assigned';
    if(!name||!Number.isFinite(target)||target<=0||!Number.isFinite(saved)||saved<0||(monthly!==null&&(!Number.isFinite(monthly)||monthly<0))||(targetDate&&!validDate(targetDate))){notify('กรุณาตรวจสอบชื่อ เป้าหมาย จำนวนเงิน และวันที่');return;}
    const previousState=JSON.stringify(state),goal={id:id||uid(),name,targetAmount:round2(target),savedAmount:round2(saved),targetDate,monthlyContribution:monthly,fundingSource};
    if(id){const index=state.goals.findIndex(g=>g.id===id);if(index>=0)state.goals[index]={...state.goals[index],...goal};else state.goals.push(goal);}else state.goals.push(goal);
    if(saveState()){closeDialog('goalDialog');renderGoals();renderFinancialOverview();notify('บันทึกเป้าหมายแล้ว');}else{state=JSON.parse(previousState);renderGoals();}
  });
  $('goalsList').addEventListener('click',e=>{
    const edit=e.target.closest('[data-edit-goal]'),del=e.target.closest('[data-delete-goal]');
    if(edit){const goal=state.goals.find(g=>g.id===edit.dataset.editGoal);if(goal)openGoal(goal);}
    if(del){const goal=state.goals.find(g=>g.id===del.dataset.deleteGoal);if(goal&&confirm(`ลบเป้าหมาย “${goal.name}” หรือไม่?`)){const previousState=JSON.stringify(state);state.goals=state.goals.filter(g=>g.id!==goal.id);if(saveState()){renderGoals();notify('ลบเป้าหมายแล้ว');}else{state=JSON.parse(previousState);renderGoals();}}}
  });
  const readRetirementInputs=()=>{
    const ids=['retCurrentAge','retTargetAge','retStartingCapital','retMonthlyContribution','retAnnualReturn','retInflation'];
    const raw=ids.map(id=>$(id).value);
    if(raw.some(value=>String(value??'').trim()===''))return {valid:false,message:'กรุณากรอกสมมติฐานให้ครบ',assumptions:null};
    const assumptions={currentAge:Number(raw[0]),targetAge:Number(raw[1]),startingCapital:Number(raw[2]),monthlyContribution:Number(raw[3]),annualReturn:Number(raw[4])/100,inflation:Number(raw[5])/100};
    const validation=validateRetirementAssumptions(assumptions);
    return {...validation,assumptions};
  };
  $('retirementInputs').addEventListener('input',()=>{
    const result=readRetirementInputs();
    if(!result.valid){setText('retirementStatus',result.message);setText('retProjectedValue','—');setText('retRealValue','—');$('retirementChart').innerHTML='<div class="empty">กรอกสมมติฐานให้ครบเพื่อดูผลจำลอง</div>';$('retirementScenarios').innerHTML='';return;}
    renderRetirementResults(calculateRetirementProjection(result.assumptions),result.assumptions);
  });
  $('saveRetirementBtn').addEventListener('click',()=>{
    const result=readRetirementInputs();if(!result.valid){notify(result.message);return;}const assumptions=result.assumptions;
    const previousState=JSON.stringify(state);state.retirementAssumptions={...state.retirementAssumptions,...assumptions};
    if(saveState()){renderRetirement();notify('บันทึกสมมติฐานการเกษียณแล้ว');}else{state=JSON.parse(previousState);renderRetirement();}
  });
  $('openWorkbookImportBtn').addEventListener('click',openWorkbookImport);
  $('monthlyPlanContent').addEventListener('click',e=>{const bulk=e.target.closest('[data-bulk-month-actual]'),edit=e.target.closest('[data-edit-month-line]'),income=e.target.closest('[data-edit-month-income]'),del=e.target.closest('[data-delete-month-line]'),add=e.target.closest('#addMonthPlanLineBtn');if(bulk){recordMonthlyPlanAllActual(bulk.dataset.bulkMonthActual);return;}if(income){openMonthlyPlanLine('income');return;}if(add){openMonthlyPlanLine();return;}if(edit){openMonthlyPlanLine(edit.dataset.editMonthLine);return;}if(del){const month=del.dataset.month,plan=state.monthlyPlans?.[month],lineId=del.dataset.deleteMonthLine,index=plan?.lines.findIndex(x=>x.id===lineId)??-1;if(plan&&index>=0&&confirm(`ลบรายการ “${plan.lines[index].name}” ออกจากแผนเดือนนี้หรือไม่?`)){const previousState=JSON.stringify(state);plan.lines.splice(index,1);recalculateMonthlyPlan(plan);if(saveState()){renderMonthlyPlan();notify('ลบรายการและคำนวณยอดใหม่แล้ว');}else{state=JSON.parse(previousState);renderMonthlyPlan();}}}});
  $('monthLineForm').addEventListener('submit',saveMonthlyPlanLine);
  $('confirmWorkbookImportBtn').addEventListener('click',()=>{const result=importWorkbookSeed();if(result.ok){closeDialog('workbookImportDialog');renderAll();notify(`${result.alreadyImported?'ตรวจสอบแล้ว':'นำเข้าแล้ว'} · เพิ่มสินทรัพย์ ${result.stats.assetsAdded} · เชื่อมข้อมูลเดิม ${result.stats.assetsLinked} · เป้าหมาย ${result.stats.goalsAdded} · แผน ${result.stats.monthlyPlansAdded} เดือน`);}else notify(result.message);});
  $('exportBtn').addEventListener('click',formatStorageBackup);
  $('monthlyPlanCsvFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const result=importMonthlyPlanCsv(await file.text());if(!result.cancelled){renderAll();notify(`นำเข้าแผนรายเดือน ${result.months.length} เดือนแล้ว`);}}catch(err){notify(err.message||'นำเข้า CSV ไม่สำเร็จ');}finally{e.target.value='';}});
  $('importFile').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{const data=JSON.parse(await file.text());validateBackup(data);if(!confirm('นำเข้า Backup และแทนที่ข้อมูล STARK ปัจจุบันหรือไม่?'))return;const previousState=state;state=normalizeState(data);if(saveState()){addMonthBudgetIfMissing(selectedMonth);renderAll();notify('นำเข้า Backup สำเร็จ');}else{state=previousState;renderAll();}}
    catch(err){notify(err.message||'นำเข้า Backup ไม่สำเร็จ');}finally{e.target.value='';}
  });
}
function handleTransactionActions(e) {
  const edit=e.target.closest('[data-edit-tx]'),voidBtn=e.target.closest('[data-void-tx]'),deleteBtn=e.target.closest('[data-delete-tx]');
  if(edit){const t=state.transactions.find(x=>x.id===edit.dataset.editTx);if(t)openTransaction(t);}
  if(voidBtn){const t=state.transactions.find(x=>x.id===voidBtn.dataset.voidTx);if(t){
    const previousState=JSON.stringify(state),month=t.date?.slice(0,7),wasVoid=String(t.status||'ACTUAL').toUpperCase()==='VOID';
    t.status=wasVoid?'ACTUAL':'VOID';
    if(t.scheduleId&&t.scheduleMonth){const key=scheduleKey(t.scheduleId,t.scheduleMonth);if(wasVoid){if(!state.completedSchedules.includes(key))state.completedSchedules.push(key);}else state.completedSchedules=state.completedSchedules.filter(k=>k!==key);}
    const adjusted=syncClosedMonths([month,t.scheduleMonth]);
    if(saveState()){renderAll();notify(adjusted?'อัปเดตสถานะและปรับยอด Savings แล้ว':wasVoid?'คืนรายการแล้ว':'ยกเลิกรายการแล้ว');}else{state=JSON.parse(previousState);renderAll();}
  }}
  if(deleteBtn){const t=state.transactions.find(x=>x.id===deleteBtn.dataset.deleteTx);if(t&&confirm(`ลบรายการ “${t.category||'ธุรกรรม'}” จำนวน ${money(t.amount)} ถาวรหรือไม่? การลบนี้ย้อนกลับไม่ได้`)){
    const previousState=JSON.stringify(state),month=t.date?.slice(0,7);state.transactions=state.transactions.filter(x=>x.id!==t.id);
    if(t.scheduleId&&t.scheduleMonth)state.completedSchedules=state.completedSchedules.filter(k=>k!==scheduleKey(t.scheduleId,t.scheduleMonth));
    const adjusted=syncClosedMonths([month,t.scheduleMonth]);
    if(saveState()){renderAll();notify(adjusted?'ลบรายการและปรับยอด Savings แล้ว':'ลบรายการถาวรแล้ว');}else{state=JSON.parse(previousState);renderAll();}
  }}
}

function init() {
  if(localStorage.getItem(KEY+'_theme')==='dark')document.body.classList.add('dark');
  $('themeIcon').textContent=document.body.classList.contains('dark')?'☀':'◐';
  addMonthBudgetIfMissing(selectedMonth);
  bindEvents();
  syncTxFields();
  renderAll();
  if(startupNotice)notify(startupNotice);
}
init();
})();
