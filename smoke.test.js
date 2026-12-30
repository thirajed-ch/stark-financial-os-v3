'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
const idSet = new Set(ids);
if (idSet.size !== ids.length) throw new Error('Duplicate HTML id detected');
for (const match of js.matchAll(/\$\('([^']+)'\)/g)) {
  if (!idSet.has(match[1])) throw new Error(`app.js references missing HTML id: ${match[1]}`);
}
for (const asset of ['stark.css', 'app.js', 'manifest.webmanifest', 'icon.svg']) {
  if (!fs.existsSync(path.join(root, asset))) throw new Error(`Missing local asset: ${asset}`);
}
if (!html.includes('STARK Financial OS 4.1.3') || !html.includes('app.js?v=4.1.3') || !html.includes('stark.css?v=4.1.3')) {
  throw new Error('UI version/cache-busting version is inconsistent');
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
if (manifest.name !== 'STARK Financial OS 4.1.3') throw new Error('Manifest version is inconsistent');
const css = fs.readFileSync(path.join(root, 'stark.css'), 'utf8');
if (!css.includes('min-height:49px') || !css.includes('env(safe-area-inset-bottom)') || !css.includes('font-size:16px')) throw new Error('iPhone mobile UX styles are incomplete');
if (!js.includes('validateRetirementAssumptions') || !js.includes('readRetirementInputs') || !js.includes('...(existingPlan||{})')) throw new Error('Retirement validation or Multi-date group preservation missing');
if (!html.includes('data-plan-mode="range"') || !html.includes('id="planStartDate"') || !html.includes('id="planEndDate"') || !html.includes('id="planRangeFrequency"') || !js.includes('planGroupId')) throw new Error('Multi-date Planning controls or group tracking are incomplete');
if (!js.includes('savedPlanIds.some(planId=>hasUnbudgetedClosedCashPlan(planId))') || js.includes('hasUnbudgetedClosedCashPlan(plan.id)')) throw new Error('Multi-date submit validation must check created plan IDs, not an out-of-scope plan variable');
if (!html.includes('id="quickCategoryChoices"') || !html.includes('data-quick-type="expense"') || !html.includes('data-save-another="true"') || !html.includes('id="homeActualBreakdown"') || !html.includes('id="detailPlannedItems"') || !html.includes('id="planCategoryChoices"') || !html.includes('data-plan-repeat="monthly"')) {
  throw new Error('Quick Entry / cashflow / planned detail UI is incomplete');
}
if (!html.includes('id="goalFundingSource"') || !html.includes('id="monthlyPlanPage"') || !html.includes('id="goalsPage"') || !html.includes('id="retirementPage"') || !html.includes('id="openWorkbookImportBtn"') || !html.includes('id="portfolioList"') || !html.includes('data-go="goalsPage"')) throw new Error('Financial OS 4.0 pages / workbook import UI are incomplete');
if (!js.includes('JARVIS_WORKBOOK_SEED') || !js.includes('portfolioHoldings') || !js.includes('calculateRetirementProjection') || !js.includes('liabilitiesVerified:false')) throw new Error('Workbook integration / reconciliation protections are incomplete');
if (!html.includes('id="dashboardViewSettings"') || !html.includes('data-dashboard-toggle="networth"') || !html.includes('id="dashboardExpandAllBtn"') || !html.includes('id="dashboardCollapseAllBtn"') || !html.includes('id="modelIntegrityCounts"')) throw new Error('Configurable Dashboard / model-integrity UI is incomplete');
if (!js.includes('normalizeMonthlyPlans') || !js.includes('auditStateModels') || !js.includes('syncPortfolioHoldingForAsset') || !js.includes('lineIds.has')) throw new Error('Model normalization or relationship audit is incomplete');
if (!html.includes('id="monthLineForm"') || !html.includes('id="monthlyPlanCsvFile"') || !js.includes('recalculateMonthlyPlan') || !js.includes('importMonthlyPlanCsv') || !js.includes('data-edit-month-line')) throw new Error('Monthly plan editing / CSV import controls are incomplete');
if (!html.includes('id="showVoidedTransactions"') || !html.includes('id="removeMonthCategoryBtn"') || !js.includes('data-delete-tx=') || !js.includes('คืนรายการ') || !js.includes('row-action-menu') || html.includes('id="txStatus"') || js.includes('txStatus')) {
  throw new Error('Transaction management controls are incomplete');
}

class FakeClassList {
  constructor(){ this.values = new Set(); }
  add(value){ this.values.add(value); }
  remove(value){ this.values.delete(value); }
  contains(value){ return this.values.has(value); }
  toggle(value, force){
    const next = force === undefined ? !this.values.has(value) : !!force;
    if (next) this.values.add(value); else this.values.delete(value);
    return next;
  }
}
class FakeElement {
  constructor(id){
    this.id=id; this.value=''; this.textContent=''; this.innerHTML=''; this.hidden=false;
    this.dataset={}; this.style={}; this.classList=new FakeClassList(); this.listeners={};
    this.open=false; this.parentElement={hidden:false}; this.checked=false; this.disabled=false;
  }
  addEventListener(type,fn){ this.listeners[type]=fn; }
  reset(){}
  focus(){}
  showModal(){ this.open=true; }
  close(){ this.open=false; }
}
const elements = new Map(ids.map(id => [id, new FakeElement(id)]));
const storage = new Map();
const startupLegacy = {
  schemaVersion:5, transactions:[{id:'upgrade-cash',type:'expense',amount:1200,date:'2026-08-05',status:'ACTUAL',category:'อาหาร',method:'cash'}],
  budgets:{}, assets:[], plannedExpenses:[{id:'upgrade-plan',name:'ซื้อของ',category:'อาหาร',amount:700,date:'2026-08-20',method:'cash',repeat:'once',status:'active'}],
  completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2026-08':[{id:'upgrade-food',name:'อาหาร',cashAmount:5000,cardAmount:3000}]},
  savingsLedger:[{id:'upgrade-cash-ledger',month:'2026-08',categoryId:'upgrade-food',categoryName:'อาหาร',channel:'cash',amount:3800,kind:'surplus'},{id:'upgrade-card-ledger',month:'2026-08',categoryId:'upgrade-food',categoryName:'อาหาร',channel:'card',amount:3000,kind:'surplus'}],
  monthlyClosings:{'2026-08':{id:'upgrade-close',month:'2026-08',status:'closed',initialSyncDone:true,transferAmount:6800}}
};
storage.set('stark_financial_os_v3_core',JSON.stringify(startupLegacy));
const document = {
  body: new FakeElement('body'),
  getElementById(id){ return elements.get(id) || null; },
  querySelectorAll(){ return []; },
  createElement(tag){ return new FakeElement(tag); }
};
const context = {
  console, Date, Math, Number, String, Array, Object, Map, Set, JSON, Intl,
  document, window:{scrollTo(){}},
  localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v))},
  crypto:{randomUUID:()=>`smoke-${Math.random().toString(16).slice(2)}`},
  setTimeout:()=>1, clearTimeout:()=>{}, confirm:()=>true,
};
context.globalThis=context;
const instrumented = js.replace('init();\n})();', `globalThis.__STARK_TEST__={setState:v=>{state=v;},state:()=>state,setMonth:v=>{selectedMonth=v;},month:()=>selectedMonth,openTransaction,openPlan,renderPlanEntry,renderMonthlyPlan,recalculateMonthlyPlan,importMonthlyPlanCsv,saveMonthlyPlanLine,openingClosing,closeMonth,saveTransaction,init};\n})();`);
if(instrumented===js) throw new Error('Could not instrument app bootstrap');
vm.runInNewContext(instrumented, context, {filename:'app.js'});
const upgradedAtStartup=JSON.parse(storage.get('stark_financial_os_v3_core'));
if(upgradedAtStartup.monthlyClosings['2026-08'].transferAmount!==3100||upgradedAtStartup.savingsLedger.filter(x=>x.channel==='card').reduce((s,x)=>s+x.amount,0)!==0) {
  throw new Error('App startup did not reconcile old closed-month Savings Ledger');
}
context.__STARK_TEST__.init();

// Quick Add should preserve selected month while user changes the transaction date, and default to recent category/channel.
const quickEntryState={schemaVersion:5,transactions:[
  {id:'quick-recent-bank',type:'expense',amount:75,date:'2026-12-28',status:'ACTUAL',category:'ค่าใช้จ่ายประจำวัน',method:'bank',note:'อาหาร'}
],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{
  '2026-12':[{id:'quick-food',name:'ค่าใช้จ่ายประจำวัน',icon:'🍜',cashAmount:8000,cardAmount:0},{id:'quick-net',name:'Internet',icon:'📶',cashAmount:1000,cardAmount:0}],
  '2027-01':[{id:'quick-food-jan',name:'อาหาร',icon:'🍜',cashAmount:7000,cardAmount:0}]
},savingsLedger:[],monthlyClosings:{}};
context.__STARK_TEST__.setState(quickEntryState);context.__STARK_TEST__.setMonth('2026-12');
context.__STARK_TEST__.openTransaction();
if(elements.get('txCategory').value!=='ค่าใช้จ่ายประจำวัน'||elements.get('txMethod').value!=='bank') throw new Error('Quick Add did not default to the most recent valid expense category and method');
if(!elements.get('quickCategoryChoices').innerHTML.includes('ค่าใช้จ่ายประจำวัน')||!elements.get('quickRecent').innerHTML.includes('quick-recent-bank')) throw new Error('Quick Add category / recent transaction shortcuts were not rendered');
elements.get('txDate').value='2027-01-15';elements.get('txDate').listeners.change();
if(context.__STARK_TEST__.month()!=='2026-12') throw new Error('Changing the Quick Add date should not switch the selected dashboard month before save');

if(elements.get('txCategory').value!=='อาหาร') throw new Error('Quick Add did not refresh category options for the selected transaction month');
// Planned form defaults to one-time, uses the selected month, and exposes recurrence end date only when needed.
context.__STARK_TEST__.setMonth('2026-12');context.__STARK_TEST__.openPlan();
if(elements.get('planDate').value.slice(0,7)!=='2026-12'||elements.get('planRepeat').value!=='once'||elements.get('planUntilWrap').hidden!==true) throw new Error('Quick Planned form should default to the selected month and one-time schedule');
if(!elements.get('planCategoryChoices').innerHTML.includes('ค่าใช้จ่ายประจำวัน')) throw new Error('Quick Planned form did not render budget category choices');
elements.get('planRepeat').value='monthly';context.__STARK_TEST__.renderPlanEntry();
if(elements.get('planUntilWrap').hidden!==false) throw new Error('Recurring Planned form should reveal optional end date');
context.__STARK_TEST__.openPlan({id:'legacy-plan',name:'รายการหมวดเดิม',amount:250,date:'2026-12-12',category:'หมวดเดิมที่ไม่มีในงบ',method:'cash',repeat:'once',status:'active'});
if(elements.get('planCategory').value!=='หมวดเดิมที่ไม่มีในงบ'||!elements.get('planCategoryChoices').innerHTML.includes('นับเป็น Planned นอกงบ')) throw new Error('Editing an unmatched Planned category must preserve the original category and warn instead of silently replacing it');
// Multi-date functional regression: create weekday occurrences and preserve the set ID when editing one day.
const multiDateState={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-01':[{id:'multi-food',name:'ค่าใช้จ่ายประจำวัน',cashAmount:5000,cardAmount:0}]},savingsLedger:[],monthlyClosings:{},monthlyPlans:{},portfolioHoldings:[],goals:[],workbookImportHistory:[],workbookMeta:null,retirementAssumptions:null};
context.__STARK_TEST__.setState(multiDateState);context.__STARK_TEST__.setMonth('2027-01');context.__STARK_TEST__.openPlan();
elements.get('planId').value='';elements.get('planName').value='มื้อกลางวัน';elements.get('planAmount').value='180';elements.get('planCategory').value='ค่าใช้จ่ายประจำวัน';elements.get('planMethod').value='cash';elements.get('planDate').value='2027-01-04';elements.get('planStartDate').value='2027-01-04';elements.get('planEndDate').value='2027-01-08';elements.get('planRangeFrequency').value='weekdays';elements.get('planRangeFields').hidden=false;elements.get('planSingleFields').hidden=true;elements.get('planUntil').value='';
elements.get('planForm').listeners.submit({preventDefault(){}});
if(multiDateState.plannedExpenses.length!==5||multiDateState.plannedExpenses.some(p=>p.amount!==180)||new Set(multiDateState.plannedExpenses.map(p=>p.planGroupId)).size!==1)throw new Error('Multi-date range should create one Planned item per weekday under one planGroupId');
const firstMulti=multiDateState.plannedExpenses[0],groupId=firstMulti.planGroupId;context.__STARK_TEST__.openPlan(firstMulti);elements.get('planAmount').value='200';elements.get('planForm').listeners.submit({preventDefault(){}});
if(multiDateState.plannedExpenses.find(p=>p.id===firstMulti.id)?.planGroupId!==groupId)throw new Error('Editing a single multi-date item must preserve its planGroupId');
// Goal funding source is persisted as metadata and never alters asset totals.
const goalState={schemaVersion:5,transactions:[],budgets:{},assets:[{id:'goal-cash',kind:'asset',category:'cash',name:'เงินสำรอง',value:100000}],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{},savingsLedger:[],monthlyClosings:{},monthlyPlans:{},portfolioHoldings:[],goals:[],workbookImportHistory:[],workbookMeta:null,retirementAssumptions:null};
context.__STARK_TEST__.setState(goalState);
for(const [id,value] of Object.entries({goalId:'',goalName:'กองทุนท่องเที่ยว',goalTargetAmount:'30000',goalSavedAmount:'5000',goalTargetDate:'2027-12-31',goalMonthlyContribution:'',goalFundingSource:'บัญชีแยกท่องเที่ยว'}))elements.get(id).value=value;
elements.get('goalForm').listeners.submit({preventDefault(){}});
if(goalState.goals[0]?.fundingSource!=='บัญชีแยกท่องเที่ยว'||goalState.assets[0].value!==100000)throw new Error('Goal funding source should persist without changing Net Worth assets');
// Retirement save must reject blank fields instead of converting empty inputs to zeros.
const retirementBefore={currentAge:34,targetAge:55,startingCapital:800000,monthlyContribution:17000,annualReturn:0.05,inflation:0.025};goalState.retirementAssumptions={...retirementBefore};
for(const id of ['retCurrentAge','retTargetAge','retStartingCapital','retMonthlyContribution','retAnnualReturn','retInflation'])elements.get(id).value='';
elements.get('saveRetirementBtn').listeners.click();
if(goalState.retirementAssumptions.currentAge!==34||goalState.retirementAssumptions.startingCapital!==800000)throw new Error('Blank retirement assumptions should not overwrite saved assumptions');



// Exercise the real app bootstrap and first render against a minimal DOM shim.
const state = {
  schemaVersion:5, transactions:[
    {id:'smoke-cash',type:'expense',amount:2500,date:'2027-05-03',status:'ACTUAL',category:'อาหาร',method:'cash'},
    {id:'smoke-card',type:'expense',amount:1000,date:'2027-05-04',status:'ACTUAL',category:'อาหาร',method:'card'}
  ], budgets:{}, assets:[], plannedExpenses:[
    {id:'smoke-plan-cash',name:'ซื้อของ',category:'อาหาร',amount:3500,date:'2027-05-20',method:'cash',repeat:'once',status:'active'},
    {id:'smoke-plan-card',name:'สั่งอาหาร',category:'อาหาร',amount:500,date:'2027-05-21',method:'card',repeat:'once',status:'active'}
  ], completedSchedules:[], budgetTemplates:[],
  monthlyBudgets:{'2027-05':[{id:'smoke-food',name:'อาหาร',cashAmount:10000,cardAmount:5000}]},
  savingsLedger:[], monthlyClosings:{}
};
context.__STARK_TEST__.setState(state);
context.__STARK_TEST__.setMonth('2027-05');
context.__STARK_TEST__.openingClosing();
const total = elements.get('closingTotal').textContent;
if (total !== '฿4,000') throw new Error(`Closing UI displays wrong Cash Savings amount: ${total}`);
const rows = elements.get('closingRows').innerHTML;
if (!rows.includes('Planned ฿3,500') || !rows.includes('Credit Card · ไม่โอนเข้า Savings')) {
  throw new Error('Closing UI does not clearly show Planned reserve / non-transferable card balance');
}
context.__STARK_TEST__.closeMonth();
if (state.monthlyClosings['2027-05'].transferAmount !== 4000) {
  throw new Error('Close month did not persist planned-aware Cash Savings amount');
}
// A failed localStorage write must not leave a phantom closed month in memory.
const quotaState={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-06':[{id:'quota-food',name:'อาหาร',cashAmount:1000,cardAmount:0}]},savingsLedger:[],monthlyClosings:{}};
context.__STARK_TEST__.setState(quotaState);context.__STARK_TEST__.setMonth('2027-06');
const originalSet= context.localStorage.setItem;
context.localStorage.setItem=()=>{throw new Error('simulated quota');};
context.__STARK_TEST__.closeMonth();
if (context.__STARK_TEST__.state().monthlyClosings['2027-06']) throw new Error('Failed save left a phantom closing in memory');
context.localStorage.setItem=originalSet;
// Unbudgeted Cash/Bank expenses must block closing instead of overstating Savings.
const unbudgetedCashState={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[{id:'unbudgeted-cash-plan',name:'รายการนอกงบ',category:'หมวดที่ไม่มี',amount:300,date:'2027-07-20',method:'cash',repeat:'once',status:'active'}],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-07':[{id:'budgeted-food',name:'อาหาร',cashAmount:1000,cardAmount:0}]},savingsLedger:[],monthlyClosings:{}};
context.__STARK_TEST__.setState(unbudgetedCashState);context.__STARK_TEST__.setMonth('2027-07');context.__STARK_TEST__.openingClosing();
if(!elements.get('confirmClosingBtn').disabled) throw new Error('Close button should be disabled while unbudgeted Cash/Bank Planned exists');
context.__STARK_TEST__.closeMonth();if(unbudgetedCashState.monthlyClosings['2027-07']) throw new Error('Unbudgeted Cash/Bank should block month closing');
// An unbudgeted Cash/Bank Actual cannot be added to an already-closed month.
const closedGuardState={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-08':[{id:'closed-food',name:'อาหาร',cashAmount:1000,cardAmount:0}]},savingsLedger:[],monthlyClosings:{'2027-08':{id:'closed-aug',month:'2027-08',status:'closed',transferAmount:1000}}};
context.__STARK_TEST__.setState(closedGuardState);
for(const [id,value] of Object.entries({txId:'',txType:'expense',txAmount:'100',txDate:'2027-08-10',txCategory:'นอกงบ',txMethod:'cash',incomeClass:'regular',txNote:''})) elements.get(id).value=value;
context.__STARK_TEST__.saveTransaction(null);
if(closedGuardState.transactions.length!==0) throw new Error('Unbudgeted Cash/Bank Actual was allowed into a closed month');
// Monthly Plan rendering: do not show blank workbook Actual columns as zero; compare actual outflow only when STARK entries exist.
const monthlyPlanState={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{},savingsLedger:[],monthlyClosings:{},monthlyPlans:{'2027-01':{month:'2027-01',incomePlan:52980,consumptionExpensePlan:35550,investmentPlan:17000,totalOutflowPlan:52550,planSurplus:430,lines:[{name:'Living',amount:35550,group:'Variable expense'},{name:'Invest',amount:17000,group:'Savings / investment'}]}}};
context.__STARK_TEST__.setState(monthlyPlanState);elements.get('monthlyPlanMonth').value='2027-01';context.__STARK_TEST__.renderMonthlyPlan();
let planHtml=elements.get('monthlyPlanContent').innerHTML;
if(!planHtml.includes('ยังไม่มี Actual')||!planHtml.includes('฿52,550'))throw new Error('Monthly Plan must preserve NO ACTUALS and show total planned outflow');
if(!planHtml.includes('class="monthly-plan-line"')||!planHtml.includes('class="monthly-plan-line-icon"')||!planHtml.includes('data-edit-month-line=')||!planHtml.includes('data-delete-month-line=')||!planHtml.includes('2 รายการ'))throw new Error('Monthly Plan rendered line cards, accessible actions or group count are missing');
monthlyPlanState.transactions.push({id:'plan-income',type:'income',amount:52980,date:'2027-01-01',status:'ACTUAL'},{id:'plan-expense',type:'expense',amount:30000,date:'2027-01-02',status:'ACTUAL'},{id:'plan-saving',type:'saving',amount:17000,date:'2027-01-03',status:'ACTUAL'});
context.__STARK_TEST__.renderMonthlyPlan();planHtml=elements.get('monthlyPlanContent').innerHTML;
if(!planHtml.includes('฿47,000')||!planHtml.includes('฿5,980')||!planHtml.includes('฿-5,550'))throw new Error('Monthly Plan actual outflow / net / variance reconciliation is incorrect');



// Monthly plan edits recalculate all dependent totals; CSV import validates and persists month rows.
const editablePlan={month:'2027-01',incomePlan:10000,lines:[{name:'Rent',amount:4000,group:'Fixed expense'},{name:'Invest',amount:2000,group:'Savings / investment'}]};
context.__STARK_TEST__.recalculateMonthlyPlan(editablePlan);
if(editablePlan.consumptionExpensePlan!==4000||editablePlan.investmentPlan!==2000||editablePlan.totalOutflowPlan!==6000||editablePlan.planSurplus!==4000) throw new Error('Monthly plan totals did not reconcile after recalculation');
const csvResult=context.__STARK_TEST__.importMonthlyPlanCsv('month,incomePlan,name,amount,group\n2027-03,12000,Internet,500,Fixed expense\n2027-03,12000,Fund,1000,Savings / investment');
if(!csvResult.months.includes('2027-03')||context.__STARK_TEST__.state().monthlyPlans['2027-03'].totalOutflowPlan!==1500) throw new Error('Monthly plan CSV import did not save and calculate correctly');
for(const [id,value] of Object.entries({monthLineMonth:'2027-03',monthLineIndex:'income',monthLineName:'รายรับตามแผน',monthLineAmount:'14000',monthLineGroup:'Fixed expense'}))elements.get(id).value=value;context.__STARK_TEST__.saveMonthlyPlanLine({preventDefault(){}});if(context.__STARK_TEST__.state().monthlyPlans['2027-03'].incomePlan!==14000||context.__STARK_TEST__.state().monthlyPlans['2027-03'].planSurplus!==12500)throw new Error('Editing monthly plan income did not recalculate surplus');

// Editing a legacy PENDING entry must preserve its workflow status without exposing a technical status selector.
const pendingEditState={schemaVersion:5,transactions:[{id:'pending-edit',type:'expense',amount:75,date:'2027-11-03',status:'PENDING',category:'อาหาร',method:'cash'}],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-11':[{id:'pending-food',name:'อาหาร',cashAmount:500,cardAmount:0}]},savingsLedger:[],monthlyClosings:{}};
context.__STARK_TEST__.setState(pendingEditState);context.__STARK_TEST__.setMonth('2027-11');
for(const [id,value] of Object.entries({txId:'pending-edit',txType:'expense',txAmount:'80',txDate:'2027-11-03',txCategory:'อาหาร',txMethod:'cash',incomeClass:'regular',txNote:'ปรับรายละเอียด'})) elements.get(id).value=value;
context.__STARK_TEST__.saveTransaction(pendingEditState.transactions[0]);
if(pendingEditState.transactions[0].status!=='PENDING'||pendingEditState.transactions[0].amount!==80) throw new Error('Editing transaction changed its internal status unexpectedly');
console.log(JSON.stringify({status:'PASS',htmlIds:ids.length,staticAssetChecks:4,bootstrap:'PASS',startupReconciliation:'PASS',closingUi:'PASS',closeMonth:'PASS',failedSaveRollback:'PASS',unbudgetedCashBlock:'PASS',transferAmount:4000,monthlyPlanRender:'PASS',multiDateRange:'PASS',groupIdPreservation:'PASS'}));

// STARK 4.0.2 — additional flexibility surfaces must remain wired in the shipped UI.
const shippedHtml=fs.readFileSync(__dirname + '/../index.html','utf8');
const shippedApp=fs.readFileSync(__dirname + '/../app.js','utf8');
for(const id of ['addMonthlyPlanMonthBtn','copyMonthlyPlanMonthBtn','monthlyPlanMonthDialog','monthlyPlanMonthForm','newMonthlyPlanMonth','copyMonthlyPlanFrom','assetClass','assetUnits','assetUnitLabel','assetValuationDate','assetNote']){
  if(!shippedHtml.includes(`id=\"${id}\"`)) throw new Error(`Missing 4.0.2 flexibility control: ${id}`);
}
if(!shippedApp.includes('function createMonthlyPlanMonth')||!shippedApp.includes('function openMonthlyPlanMonthDialog')) throw new Error('Monthly Plan month creation/copy handlers are missing');
if(!shippedApp.includes("mode:alreadyImported?'fill-missing':'initial'")) throw new Error('Workbook re-review history mode is missing');

// 4.1.3 Dashboard presets, visibility controls and model audit panel are shipped in the document.
for(const preset of ['simple','full','wealth'])if(!shippedHtml.includes(`data-dashboard-preset=\"${preset}\"`))throw new Error(`Missing Dashboard preset: ${preset}`);
for(const section of ['networth','cashflow','allocation','forecast','categories','planned','recent','modules','trends'])if(!shippedHtml.includes(`data-dashboard-section=\"${section}\"`))throw new Error(`Missing Dashboard section: ${section}`);
for(const id of ['dashboardExpandAllBtn','dashboardCollapseAllBtn','dashboardResetBtn','modelIntegrityStatus','modelIntegrityCounts','modelIntegrityWarnings'])if(!shippedHtml.includes(`id=\"${id}\"`))throw new Error(`Missing model/dashboard control: ${id}`);
if(!shippedApp.includes('function applyDashboardPreset')||!shippedApp.includes('function auditStateModels'))throw new Error('Dashboard preset or full model audit logic is missing');

// 4.1.3/4.1.2 Monthly Plan hierarchy, icons and Actual conversion.
if(!shippedApp.includes('function monthlyPlanLinePresentation')||!shippedApp.includes('class=\"monthly-plan-line\"')||!shippedApp.includes('class=\"plan-group-label\"')||!shippedApp.includes('aria-label=\"แก้ไข ${safeName}\"'))throw new Error('Monthly Plan item presentation or accessible actions are missing');
for(const cssToken of ['.monthly-plan-line{','.monthly-plan-line-icon{','.monthly-plan-line-actions{','.plan-group-label{','.plan-action-btn{'])if(!css.includes(cssToken))throw new Error(`Missing Monthly Plan mobile UI style: ${cssToken}`);

// 4.1.3 one-button batch Actual conversion for income, expenses and savings.
for(const token of ['data-bulk-month-actual','บันทึกแผนทั้งหมดเป็น Actual','recordMonthlyPlanAllActual','monthlyPlanBatchPreview'])if(!shippedApp.includes(token))throw new Error(`Missing batch Actual conversion token: ${token}`);
if(shippedApp.includes('data-record-month-line'))throw new Error('Per-line Actual buttons should be replaced by one batch action');

// 4.1.3 replaces individual conversion buttons with a single batch action.
for(const token of ['monthlyPlanMonth','monthlyPlanLineId','monthlyPlanBatchPreview','recordMonthlyPlanAllActual','data-bulk-month-actual'])if(!shippedApp.includes(token))throw new Error(`Missing batch Monthly Plan Actual wiring: ${token}`);
if(shippedApp.includes('data-record-month-line')||shippedApp.includes('data-open-plan-actual'))throw new Error('Individual Actual conversion controls should not remain in the Monthly Plan UI');
for(const cssToken of ['.plan-bulk-actual{','.plan-bulk-actual-btn{','.plan-actual-mark{'])if(!css.includes(cssToken))throw new Error(`Missing batch Actual UI style: ${cssToken}`);
