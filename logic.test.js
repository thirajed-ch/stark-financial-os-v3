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
// Template allocation must copy both channel envelopes to the new month.
state.budgetTemplates=[{id:'food',name:'อาหาร',icon:'🍜',cashAmount:2500,cardAmount:1500,active:true}];
delete state.monthlyBudgets['2027-01'];
t.addMonthBudgetIfMissing('2027-01');
const next=state.monthlyBudgets['2027-01'][0];
if(next.cashAmount!==2500||next.cardAmount!==1500) throw new Error('Template did not allocate both channels');
// Schema 4 migration must prefer the original channel arrays over its summed category amount.
const v4={...old,schemaVersion:4,budgetTemplates:[{id:'legacy-food',name:'ค่าใช้จ่ายประจำวัน',amount:8000,active:true}],monthlyBudgets:{'2026-12':[{id:'legacy-food',name:'ค่าใช้จ่ายประจำวัน',amount:8000}]}};
const migrated4=t.migrateLegacyState(v4);
const row4=migrated4.monthlyBudgets['2026-12'][0];
if(row4.cashAmount!==5000||row4.cardAmount!==3000||row4.id!=='legacy-food') throw new Error(`Schema4 recovery failed: ${JSON.stringify(row4)}`);
console.log(JSON.stringify({status:'PASS',schema:5,expected,ledger,templateAllocation:next,schema4Recovery:row4},null,2));
