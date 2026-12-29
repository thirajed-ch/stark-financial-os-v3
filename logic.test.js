'use strict';
const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(__dirname + '/../app.js', 'utf8').replace('init();\n})();', `globalThis.__STARK_TEST__ = {
  migrateLegacyState, normalizeState, monthBudgetStats, getMonthBudget,
  addMonthBudgetIfMissing, syncClosedMonth, state:()=>state,
  setState:(v)=>{state=v;}, setMonth:(v)=>{selectedMonth=v;},
  occurrencesForMonth, categoryState, validateBackup, syncClosedMonths, validDate, validMonth, openingClosing, closeMonth, renderCategoryCard, syncScheduleCompletion, reconcileClosedMonthsOnStartup, hasUnbudgetedCash, isBudgetedCategory, closedMonthHasUnbudgetedCash, hasUnbudgetedClosedCashPlan
};\n})();`);
if (source === fs.readFileSync(__dirname + '/../app.js','utf8')) throw new Error('Test export hook not found');
if (!source.includes("const KEY = 'stark_financial_os_v3_core';") || !source.includes('const SCHEMA = 5;')) throw new Error('V3 storage namespace or schema unexpectedly changed');
const storage = new Map();
const context = {
  console, Date, Math, Number, String, Array, Object, Map, Set, JSON, Intl,
  setTimeout, clearTimeout,
  localStorage: {getItem:k=>storage.has(k)?storage.get(k):null, setItem:(k,v)=>storage.set(k,String(v))},
  crypto: {randomUUID:()=>`test-${Math.random().toString(16).slice(2)}`},
};
context.globalThis=context;
vm.runInNewContext(source, context, {filename:'app.js'});
const t=context.__STARK_TEST__;
const old={
  schemaVersion:3,
  transactions:[
    {id:'c1',type:'expense',amount:1000,date:'2026-12-10',status:'ACTUAL',category:'ค่าใช้จ่ายประจำวัน',method:'cash'},
    {id:'cc1',type:'expense',amount:3500,date:'2026-12-11',status:'ACTUAL',category:'ค่าใช้จ่ายประจำวัน',method:'card'},
    {id:'b1',type:'expense',amount:200,date:'2026-12-12',status:'ACTUAL',category:'ค่าใช้จ่ายประจำวัน',method:'bank'},
    {id:'i1',type:'income',amount:20000,date:'2026-12-01',status:'ACTUAL',incomeClass:'regular'}
  ],
  budgets:{'2026-12':{
    cash:[{name:'ค่าใช้จ่ายประจำวัน',amount:5000}],
    card:[{name:'ค่าใช้จ่ายประจำวัน',amount:3000}]
  }},
  assets:[{id:'a1',kind:'asset',name:'เงินฝาก',value:100000}],
  plannedExpenses:[
    {id:'p1',name:'ของใช้ประจำ',category:'ค่าใช้จ่ายประจำวัน',amount:700,date:'2026-12-20',method:'cash',repeat:'once',status:'active'},
    {id:'p2',name:'สั่งอาหาร',category:'ค่าใช้จ่ายประจำวัน',amount:400,date:'2026-12-22',method:'card',repeat:'once',status:'active'}
  ], completedSchedules:[]
};
const migrated=t.migrateLegacyState(old);
const row=migrated.monthlyBudgets['2026-12'][0];
const normalizedLegacy3=t.normalizeState(old);
if(normalizedLegacy3.monthlyBudgets['2026-12'][0].cashAmount!==5000||normalizedLegacy3.monthlyBudgets['2026-12'][0].cardAmount!==3000) throw new Error('Schema 3 backup validation/normalization failed');
const legacyNoId={...old,schemaVersion:3,transactions:[{type:'expense',amount:100,date:'2026-12-10',status:'ACTUAL',category:'ค่าใช้จ่ายประจำวัน',method:'cash'}]};
if(t.validateBackup(legacyNoId)!==true||!t.normalizeState(legacyNoId).transactions[0].id) throw new Error('Legacy Schema 3 transaction without ID should migrate safely');
if(row.cashAmount!==5000||row.cardAmount!==3000) throw new Error(`Migration combined budgets: ${JSON.stringify(row)}`);
if(migrated.transactions.length!==4||migrated.assets.length!==1) throw new Error('Migration did not retain core records');
t.setState(migrated);t.setMonth('2026-12');
const stats=t.monthBudgetStats('2026-12');
const expected={total:8000,cashTotal:5000,cardTotal:3000,actual:4700,cashActual:1200,cardActual:3500,planned:1100,surplus:3800,over:500,overCount:1};
for(const [k,v] of Object.entries(expected)) if(stats[k]!==v) throw new Error(`${k}: got ${stats[k]} expected ${v}`);
// Closing must preserve the cash surplus and must not offset it with the card deficit.
const state=t.state();state.monthlyClosings['2026-12']={id:'close1',month:'2026-12',status:'closed'};
const changed=t.syncClosedMonth('2026-12');
const ledger=state.savingsLedger.filter(x=>x.month==='2026-12');
if(!changed||ledger.length!==1||ledger[0].channel!=='cash'||ledger[0].amount!==3100) throw new Error(`Closing transfer must reserve pending cash Planned: ${JSON.stringify(ledger)}`);
const count=state.savingsLedger.length;t.syncClosedMonth('2026-12');
if(state.savingsLedger.length!==count) throw new Error('Closing sync is not idempotent');
// 3.1.3 baseline: all Planned occurrences count, even if the category is not in the budget template.
// Category matching tolerates leading/trailing spaces and canonical Unicode normalization.
state.plannedExpenses.push(
  {id:'p3',name:'งานเลี้ยง',category:'งานเลี้ยงที่ไม่ได้ตั้งงบ',amount:250,date:'2026-12-24',method:'cash',repeat:'once',status:'active'},
  {id:'p4',name:'อาหาร',category:' ค่าใช้จ่ายประจำวัน ',amount:50,date:'2026-12-25',method:'cash',repeat:'once',status:'active'}
);
const forecast=t.monthBudgetStats('2026-12');
if(forecast.planned!==1400||forecast.plannedCash!==1000||forecast.plannedCard!==400) throw new Error(`Planned total incomplete: ${JSON.stringify({planned:forecast.planned,cash:forecast.plannedCash,card:forecast.plannedCard})}`);
if(forecast.unbudgetedPlanned!==250||forecast.unbudgetedPlanCount!==1) throw new Error('Unbudgeted planned item was not surfaced');
if(!t.hasUnbudgetedCash(forecast)) throw new Error('Unbudgeted Cash Planned should block month closing');
const onlyCardUnbudgeted={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[{id:'card-outside',name:'Card purchase',category:'Not Budgeted',amount:600,date:'2026-12-27',method:'card',repeat:'once',status:'active'}],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2026-12':[]},savingsLedger:[],monthlyClosings:{}};
t.setState(onlyCardUnbudgeted);if(t.hasUnbudgetedCash(t.monthBudgetStats('2026-12'))) throw new Error('Unbudgeted Credit Card should not block Cash Savings closing');
t.setState(migrated);
if(forecast.forecastCashRemaining!==3050||forecast.forecastCashOver!==250) throw new Error(`Cash forecast wrong: ${JSON.stringify({remaining:forecast.forecastCashRemaining,over:forecast.forecastCashOver})}`);
if(forecast.forecastCardRemaining!==0||forecast.forecastCardOver!==900) throw new Error(`Card forecast wrong: ${JSON.stringify({remaining:forecast.forecastCardRemaining,over:forecast.forecastCardOver})}`);
const projectedOnly={id:'forecast-only',name:'แผนล่วงหน้า',cashAmount:100,cardAmount:0};
state.monthlyBudgets['2026-12'].push(projectedOnly);
state.plannedExpenses.push({id:'forecast-only-plan',name:'จองล่วงหน้า',category:'แผนล่วงหน้า',amount:150,date:'2026-12-26',method:'cash',repeat:'once',status:'active'});
const projectedCard=t.renderCategoryCard(projectedOnly,'2026-12');
if(!projectedCard.includes('คาดว่าจะเกิน')) throw new Error('Category card does not flag forecast-only over-budget state');
state.monthlyBudgets['2026-12'].pop();
state.plannedExpenses.pop();
// Template allocation must copy both channel envelopes to the new month.
state.budgetTemplates=[{id:'food',name:'อาหาร',icon:'🍜',cashAmount:2500,cardAmount:1500,active:true}];
delete state.monthlyBudgets['2027-01'];
t.addMonthBudgetIfMissing('2027-01');
const next=state.monthlyBudgets['2027-01'][0];
if(next.cashAmount!==2500||next.cardAmount!==1500) throw new Error('Template did not allocate both channels');
// Exact user-facing example: three January plans total 720 THB.
const january={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[
  {id:'jan-p1',name:"Party Baan N' Pim",category:'ค่าใช้จ่ายประจำวัน',amount:400,date:'2027-01-01',method:'cash',repeat:'once',status:'active'},
  {id:'jan-p2',name:'ค่าอาหาร',category:'ค่าใช้จ่ายประจำวัน',amount:120,date:'2027-01-04',method:'cash',repeat:'once',status:'active'},
  {id:'jan-p3',name:'ค่าอาหาร',category:'ค่าใช้จ่ายประจำวัน',amount:200,date:'2027-01-05',method:'card',repeat:'once',status:'active'}
],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-01':[
  {id:'jan-food',name:'ค่าใช้จ่ายประจำวัน',cashAmount:8000,cardAmount:3000},
  {id:'jan-shop',name:'Shopping',cashAmount:1500,cardAmount:1500},
  {id:'jan-trip',name:'Travel',cashAmount:1500,cardAmount:500}
]},savingsLedger:[],monthlyClosings:{}};
t.setState(january);t.setMonth('2027-01');
const jan=t.monthBudgetStats('2027-01');
if(jan.planned!==720||jan.plannedCash!==520||jan.plannedCard!==200) throw new Error(`January Planned example wrong: ${JSON.stringify({total:jan.planned,cash:jan.plannedCash,card:jan.plannedCard})}`);
if(jan.total!==16000||jan.forecastCashRemaining!==10480||jan.forecastCardRemaining!==4800) throw new Error(`January forecast example wrong: ${JSON.stringify({budget:jan.total,cash:jan.forecastCashRemaining,card:jan.forecastCardRemaining})}`);

// Schema 4 migration must prefer the original channel arrays over its summed category amount.
const v4={...old,schemaVersion:4,budgetTemplates:[{id:'legacy-food',name:'ค่าใช้จ่ายประจำวัน',amount:8000,active:true}],monthlyBudgets:{'2026-12':[{id:'legacy-food',name:'ค่าใช้จ่ายประจำวัน',amount:8000}]}};
const migrated4=t.migrateLegacyState(v4);
const row4=migrated4.monthlyBudgets['2026-12'][0];
if(row4.cashAmount!==5000||row4.cardAmount!==3000||row4.id!=='legacy-food') throw new Error(`Schema4 recovery failed: ${JSON.stringify(row4)}`);
const normalizedLegacy4=t.normalizeState(v4);
if(normalizedLegacy4.monthlyBudgets['2026-12'][0].cashAmount!==5000||normalizedLegacy4.monthlyBudgets['2026-12'][0].cardAmount!==3000) throw new Error('Schema 4 backup validation/normalization failed');
// 3.1.3 baseline: unused Credit Card budget is not cash and must never enter Savings.
const cardOnly={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-02':[{id:'food-card',name:'อาหาร',cashAmount:1000,cardAmount:2000}]},savingsLedger:[],monthlyClosings:{'2027-02':{id:'close-card',month:'2027-02',status:'closed',initialSyncDone:false}}};
t.setState(cardOnly);t.setMonth('2027-02');
t.syncClosedMonth('2027-02');
if(cardOnly.savingsLedger.length!==1||cardOnly.savingsLedger[0].channel!=='cash'||cardOnly.savingsLedger[0].amount!==1000) throw new Error(`Unused card budget was transferred: ${JSON.stringify(cardOnly.savingsLedger)}`);
// Existing erroneous card transfer is reversed through an adjustment, preserving ledger history.
cardOnly.savingsLedger.push({id:'legacy-card',month:'2027-02',categoryId:'food-card',categoryName:'อาหาร',channel:'card',amount:1500,kind:'surplus'});
cardOnly.monthlyClosings['2027-02'].initialSyncDone=true;
t.syncClosedMonth('2027-02');
const cardLedger=cardOnly.savingsLedger.filter(x=>x.channel==='card');
if(cardLedger.reduce((total,x)=>total+x.amount,0)!==0||cardLedger.length!==2||cardLedger[1].amount!==-1500||cardLedger[1].kind!=='adjustment') throw new Error(`Legacy card transfer not reversed: ${JSON.stringify(cardLedger)}`);
if(cardOnly.monthlyClosings['2027-02'].transferAmount!==1000) throw new Error(`Cash-only closing total wrong: ${cardOnly.monthlyClosings['2027-02'].transferAmount}`);
const cardCount=cardOnly.savingsLedger.length;t.syncClosedMonth('2027-02');
if(cardOnly.savingsLedger.length!==cardCount) throw new Error('Card reversal sync is not idempotent');
// Startup reconciliation upgrades closed months from prior versions without waiting for edits.
const oldClosed={schemaVersion:5,transactions:[{id:'old-cash',type:'expense',amount:1200,date:'2026-08-05',status:'ACTUAL',category:'อาหาร',method:'cash'}],budgets:{},assets:[],plannedExpenses:[{id:'old-plan',name:'ซื้อของ',category:'อาหาร',amount:700,date:'2026-08-20',method:'cash',repeat:'once',status:'active'}],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2026-08':[{id:'old-food',name:'อาหาร',cashAmount:5000,cardAmount:3000}]},savingsLedger:[{id:'old-cash-ledger',month:'2026-08',categoryId:'old-food',categoryName:'อาหาร',channel:'cash',amount:3800,kind:'surplus'},{id:'old-card-ledger',month:'2026-08',categoryId:'old-food',categoryName:'อาหาร',channel:'card',amount:3000,kind:'surplus'}],monthlyClosings:{'2026-08':{id:'old-close',month:'2026-08',status:'closed',initialSyncDone:true,transferAmount:6800}}};
t.setState(oldClosed);if(!t.reconcileClosedMonthsOnStartup())throw new Error('Startup reconciliation did not detect old closing');
if(oldClosed.monthlyClosings['2026-08'].transferAmount!==3100||oldClosed.savingsLedger.filter(x=>x.channel==='cash').reduce((a,x)=>a+x.amount,0)!==3100||oldClosed.savingsLedger.filter(x=>x.channel==='card').reduce((a,x)=>a+x.amount,0)!==0)throw new Error('Startup reconciliation did not correct historical cash/card ledger');
const oldClosedCount=oldClosed.savingsLedger.length;if(t.reconcileClosedMonthsOnStartup()||oldClosed.savingsLedger.length!==oldClosedCount)throw new Error('Startup reconciliation must be idempotent');
// A legacy month without a stored budget must not be populated from today's template.
const noHistoricalBudget={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[{id:'new-template',name:'New Category',cashAmount:9000,cardAmount:0}],monthlyBudgets:{},savingsLedger:[{id:'keep-cash',month:'2026-07',categoryId:'old',categoryName:'Old',channel:'cash',amount:500}],monthlyClosings:{'2026-07':{id:'no-budget-close',month:'2026-07',status:'closed',transferAmount:500}}};
t.setState(noHistoricalBudget);t.syncClosedMonth('2026-07');if(noHistoricalBudget.monthlyBudgets['2026-07']||noHistoricalBudget.savingsLedger.reduce((a,x)=>a+x.amount,0)!==500)throw new Error('Historical closing without budget was modified using current templates');
// Closed months with unbudgeted Cash/Bank activity must preserve prior Savings and require review.
const reviewState={schemaVersion:5,transactions:[{id:'review-tx',type:'expense',amount:250,date:'2027-02-10',status:'ACTUAL',category:'นอกงบ',method:'cash'}],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-02':[{id:'review-food',name:'อาหาร',cashAmount:1000,cardAmount:0}]},savingsLedger:[{id:'review-ledger',month:'2027-02',categoryId:'review-food',categoryName:'อาหาร',channel:'cash',amount:750,kind:'surplus'}],monthlyClosings:{'2027-02':{id:'review-close',month:'2027-02',status:'closed',transferAmount:750,initialSyncDone:true}}};
t.setState(reviewState);t.syncClosedMonth('2027-02');
if(reviewState.monthlyClosings['2027-02'].needsReview!==true||reviewState.monthlyClosings['2027-02'].transferAmount!==750||reviewState.savingsLedger.filter(x=>x.channel==='cash').reduce((a,x)=>a+x.amount,0)!==750)throw new Error('Unbudgeted closed-month Cash/Bank should preserve prior Savings and flag review');
// Unbudgeted Cash/Bank Planned in a closed month is detectable and must not silently adjust Savings.
reviewState.transactions=[];reviewState.plannedExpenses=[{id:'review-plan',name:'รายการนอกงบ',category:'นอกงบ',amount:100,date:'2027-02-20',method:'cash',repeat:'once',status:'active'}];
if(!t.closedMonthHasUnbudgetedCash('2027-02')||!t.hasUnbudgetedClosedCashPlan('review-plan'))throw new Error('Unbudgeted closed-month Planned was not detected');
if(t.isBudgetedCategory('2027-02','อาหาร')!==true||t.isBudgetedCategory('2027-02','นอกงบ')!==false)throw new Error('Monthly category matching failed');

// Completion follows the plan occurrence month even if the actual transaction date is edited into another month.
t.setState({schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{},savingsLedger:[],monthlyClosings:{}});
t.syncScheduleCompletion({id:'travel-plan',month:'2027-05'},'expense','ACTUAL');if(!t.state().completedSchedules.includes('travel-plan|2027-05')||t.state().completedSchedules.includes('travel-plan|2027-06'))throw new Error('Planned occurrence completion used transaction date month instead of schedule month');
t.syncScheduleCompletion({id:'travel-plan',month:'2027-05'},'income','ACTUAL');if(t.state().completedSchedules.includes('travel-plan|2027-05'))throw new Error('Non-expense transaction incorrectly completed a Planned Expense');
t.syncScheduleCompletion({id:'travel-plan',month:'2027-05'},'expense','PENDING');if(t.state().completedSchedules.includes('travel-plan|2027-05'))throw new Error('Pending transaction incorrectly completed a Planned Expense');
// 3.1.5: pending Planned reserves reduce the amount entering Savings.
const plannedClose={schemaVersion:5,transactions:[{id:'pc-tx',type:'expense',amount:2000,date:'2027-03-03',status:'ACTUAL',category:'อาหาร',method:'cash'}],budgets:{},assets:[],plannedExpenses:[
  {id:'pc-cash',name:'ซื้อของ',category:'อาหาร',amount:3000,date:'2027-03-18',method:'cash',repeat:'once',status:'active'},
  {id:'pc-card',name:'สั่งอาหาร',category:'อาหาร',amount:500,date:'2027-03-20',method:'card',repeat:'once',status:'active'}
],completedSchedules:[],budgetTemplates:[],monthlyBudgets:{'2027-03':[{id:'pc-food',name:'อาหาร',cashAmount:10000,cardAmount:2000}]},savingsLedger:[],monthlyClosings:{'2027-03':{id:'pc-close',month:'2027-03',status:'closed',initialSyncDone:false}}};
t.setState(plannedClose);t.setMonth('2027-03');
t.syncClosedMonth('2027-03');
if(plannedClose.savingsLedger.length!==1||plannedClose.savingsLedger[0].amount!==5000) throw new Error(`Pending Planned not reserved in Savings: ${JSON.stringify(plannedClose.savingsLedger)}`);
if(plannedClose.monthlyClosings['2027-03'].transferAmount!==5000) throw new Error('Closing transfer amount should include Cash only after Planned reserve');
// Adding, editing and cancelling plans after closing must update the historical ledger.
plannedClose.plannedExpenses.push({id:'pc-added',name:'ค่าเดินทาง',category:'อาหาร',amount:1000,date:'2027-03-22',method:'cash',repeat:'once',status:'active'});
if(!t.syncClosedMonths(['2027-03'])||plannedClose.monthlyClosings['2027-03'].transferAmount!==4000) throw new Error('Adding Planned after close did not reduce Savings');
plannedClose.plannedExpenses.find(x=>x.id==='pc-added').amount=2000;
t.syncClosedMonths(['2027-03']);
if(plannedClose.monthlyClosings['2027-03'].transferAmount!==3000) throw new Error('Editing Planned after close did not adjust Savings');
plannedClose.plannedExpenses.find(x=>x.id==='pc-added').status='cancelled';
t.syncClosedMonths(['2027-03']);
if(plannedClose.monthlyClosings['2027-03'].transferAmount!==5000) throw new Error('Cancelling Planned after close did not restore Savings');
// A legacy card entry must be reversed without changing the Cash-only transferAmount.
plannedClose.savingsLedger.push({id:'pc-old-card',month:'2027-03',categoryId:'pc-food',categoryName:'อาหาร',channel:'card',amount:700,kind:'surplus'});
plannedClose.monthlyClosings['2027-03'].initialSyncDone=true;
t.syncClosedMonth('2027-03');
if(plannedClose.monthlyClosings['2027-03'].transferAmount!==5000) throw new Error('Card Ledger leaked into closing.transferAmount');
if(plannedClose.savingsLedger.filter(x=>x.channel==='card').reduce((a,x)=>a+x.amount,0)!==0) throw new Error('Legacy card balance was not reversed');
// Recurring occurrences are reserved for each target month and completed occurrences stop counting.
const recurring={schemaVersion:5,transactions:[],budgets:{},assets:[],plannedExpenses:[
  {id:'monthly',name:'ค่าเดินทาง',category:'เดินทาง',amount:250,date:'2027-01-31',method:'cash',repeat:'monthly',status:'active',until:'2027-03-31'},
  {id:'yearly',name:'ประกัน',category:'สุขภาพ',amount:1200,date:'2026-03-15',method:'bank',repeat:'yearly',status:'active'}
],completedSchedules:['monthly|2027-02'],budgetTemplates:[],monthlyBudgets:{},savingsLedger:[],monthlyClosings:{}};
t.setState(recurring);t.setMonth('2027-02');
if(t.occurrencesForMonth('2027-02').some(x=>x.id==='monthly')) throw new Error('Completed recurring occurrence counted twice');
if(!t.occurrencesForMonth('2027-03').some(x=>x.id==='monthly')) throw new Error('Future monthly occurrence missing');
if(!t.occurrencesForMonth('2027-03').some(x=>x.id==='yearly')) throw new Error('Yearly occurrence missing in anniversary month');
if(t.occurrencesForMonth('2027-04').some(x=>x.id==='yearly')) throw new Error('Yearly occurrence generated outside anniversary month');
// A planned occurrence that has been booked as ACTUAL must not remain in Planned totals.
const completedPlanState={schemaVersion:5,transactions:[{id:'done-tx',type:'expense',amount:400,date:'2027-04-10',status:'ACTUAL',category:'อาหาร',method:'cash',scheduleId:'done-plan',scheduleMonth:'2027-04'}],budgets:{},assets:[],plannedExpenses:[{id:'done-plan',name:'ซื้อของ',category:'อาหาร',amount:400,date:'2027-04-10',method:'cash',repeat:'once',status:'active'}],completedSchedules:['done-plan|2027-04'],budgetTemplates:[],monthlyBudgets:{'2027-04':[{id:'done-food',name:'อาหาร',cashAmount:1000,cardAmount:0}]},savingsLedger:[],monthlyClosings:{}};
t.setState(completedPlanState);t.setMonth('2027-04');
const doneState=t.categoryState(completedPlanState.monthlyBudgets['2027-04'][0],'cash','2027-04');
if(doneState.actual!==400||doneState.planned!==0||doneState.forecast!==400) throw new Error(`Planned-to-Actual conversion counted twice: ${JSON.stringify(doneState)}`);
// Validation accepts a structurally correct current backup and rejects unsafe shapes before import.
const validBackup={schemaVersion:5,transactions:[{id:'v-tx',type:'expense',amount:10,date:'2027-04-02',status:'ACTUAL',category:'อาหาร',method:'cash'}],budgets:{'2027-04':{cash:[{name:'อาหาร',amount:100}],card:[]}},assets:[{id:'v-a',kind:'asset',name:'เงินฝาก',value:100}],plannedExpenses:[{id:'v-p',name:'ซื้อของ',category:'อาหาร',amount:20,date:'2027-04-10',method:'cash',repeat:'once',status:'active'}],completedSchedules:[],budgetTemplates:[{id:'v-tpl',name:'อาหาร',cashAmount:100,cardAmount:50}],monthlyBudgets:{'2027-04':[{id:'v-food',name:'อาหาร',cashAmount:100,cardAmount:50}]},savingsLedger:[{id:'v-ledger',month:'2027-04',categoryId:'v-food',amount:-10,channel:'cash'}],monthlyClosings:{'2027-04':{id:'v-close',status:'closed',transferAmount:20}}};
if(t.validateBackup(validBackup)!==true) throw new Error('Valid backup was rejected');
for(const [label,mutate] of [
  ['invalid month',b=>b.monthlyBudgets={'2027-13':[]}],
  ['malformed budget row',b=>b.monthlyBudgets={'2027-04':[null]}],
  ['duplicate transaction ID',b=>b.transactions.push({...b.transactions[0]})],
  ['invalid transaction date',b=>b.transactions[0].date='2027-02-30'],
  ['invalid transaction amount',b=>b.transactions[0].amount=0],
  ['invalid planned recurrence',b=>b.plannedExpenses[0].repeat='weekly'],
  ['invalid ledger channel',b=>b.savingsLedger[0].channel='card-not-real'],
  ['duplicate monthly budget category',b=>b.monthlyBudgets['2027-04'].push({...b.monthlyBudgets['2027-04'][0],id:'v-food-duplicate'})],
  ['invalid completed schedule month',b=>b.completedSchedules.push('v-p|2027-13')],
  ['duplicate completed schedule',b=>b.completedSchedules.push('v-p|2027-04','v-p|2027-04')],
  ['closing month mismatch',b=>b.monthlyClosings['2027-04'].month='2027-05']
]){
  const copy=JSON.parse(JSON.stringify(validBackup));mutate(copy);let rejected=false;try{t.validateBackup(copy);}catch(_){rejected=true;}
  if(!rejected)throw new Error(`Backup validator failed to reject ${label}`);
}
if(!t.validMonth('2027-02')||t.validMonth('2027-13')||!t.validDate('2027-02-28')||t.validDate('2027-02-30')) throw new Error('Date/month guards are incorrect');
const normalized=t.normalizeState(validBackup);
if(normalized.schemaVersion!==5||normalized.monthlyBudgets['2027-04'][0].cashAmount!==100) throw new Error('Current-schema backup normalization changed data');

console.log(JSON.stringify({status:'PASS',release:'3.1.5',schema:5,expected,forecast:{planned:forecast.planned,cashRemaining:forecast.forecastCashRemaining,cashOver:forecast.forecastCashOver,cardRemaining:forecast.forecastCardRemaining,cardOver:forecast.forecastCardOver,unbudgetedPlanned:forecast.unbudgetedPlanned},januaryExample:{budget:jan.total,planned:jan.planned,cashRemaining:jan.forecastCashRemaining,cardRemaining:jan.forecastCardRemaining},ledger,templateAllocation:next,schema4Recovery:row4},null,2));
