'use strict';
const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(__dirname + '/../app.js', 'utf8').replace('init();\n})();', `globalThis.__STARK_TEST__ = {
  migrateLegacyState, normalizeState, monthBudgetStats, getMonthBudget,
  addMonthBudgetIfMissing, syncClosedMonth, state:()=>state,
  setState:(v)=>{state=v;}, setMonth:(v)=>{selectedMonth=v;},
  occurrencesForMonth, categoryState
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
if(!changed||ledger.length!==1||ledger[0].channel!=='cash'||ledger[0].amount!==3800) throw new Error(`Closing transfer wrong: ${JSON.stringify(ledger)}`);
const count=state.savingsLedger.length;t.syncClosedMonth('2026-12');
if(state.savingsLedger.length!==count) throw new Error('Closing sync is not idempotent');
// 3.1.2: all Planned occurrences count, even if the category is not in the budget template.
// Category matching tolerates leading/trailing spaces and canonical Unicode normalization.
state.plannedExpenses.push(
  {id:'p3',name:'งานเลี้ยง',category:'งานเลี้ยงที่ไม่ได้ตั้งงบ',amount:250,date:'2026-12-24',method:'cash',repeat:'once',status:'active'},
  {id:'p4',name:'อาหาร',category:' ค่าใช้จ่ายประจำวัน ',amount:50,date:'2026-12-25',method:'cash',repeat:'once',status:'active'}
);
const forecast=t.monthBudgetStats('2026-12');
if(forecast.planned!==1400||forecast.plannedCash!==1000||forecast.plannedCard!==400) throw new Error(`Planned total incomplete: ${JSON.stringify({planned:forecast.planned,cash:forecast.plannedCash,card:forecast.plannedCard})}`);
if(forecast.unbudgetedPlanned!==250||forecast.unbudgetedPlanCount!==1) throw new Error('Unbudgeted planned item was not surfaced');
if(forecast.forecastCashRemaining!==3050||forecast.forecastCashOver!==250) throw new Error(`Cash forecast wrong: ${JSON.stringify({remaining:forecast.forecastCashRemaining,over:forecast.forecastCashOver})}`);
if(forecast.forecastCardRemaining!==0||forecast.forecastCardOver!==900) throw new Error(`Card forecast wrong: ${JSON.stringify({remaining:forecast.forecastCardRemaining,over:forecast.forecastCardOver})}`);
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
console.log(JSON.stringify({status:'PASS',release:'3.1.2',schema:5,expected,forecast:{planned:forecast.planned,cashRemaining:forecast.forecastCashRemaining,cashOver:forecast.forecastCashOver,cardRemaining:forecast.forecastCardRemaining,cardOver:forecast.forecastCardOver,unbudgetedPlanned:forecast.unbudgetedPlanned},januaryExample:{budget:jan.total,planned:jan.planned,cashRemaining:jan.forecastCashRemaining,cardRemaining:jan.forecastCardRemaining},ledger,templateAllocation:next,schema4Recovery:row4},null,2));
