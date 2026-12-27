(() => {
  'use strict';
  const STORAGE_KEY = 'stark_financial_os_v3';
  const $ = (id) => document.getElementById(id);
  const money = (n) => new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB',maximumFractionDigits:2}).format(Number(n)||0);
  const emptyState = () => ({schemaVersion:1,appVersion:'3.0.0',createdAt:new Date().toISOString(),transactions:[]});
  let state;
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || emptyState(); }
  catch { state = emptyState(); }
  if (!Array.isArray(state.transactions)) state.transactions = [];

  const actual = (t) => t.status === 'ACTUAL';
  const isExpense = (t) => t.type === 'expense';
  const sum = (arr) => arr.reduce((s,t)=>s+Number(t.amount||0),0);
  const actualRecords = () => state.transactions.filter(actual);
  const income = () => sum(actualRecords().filter(t=>t.type==='income'));
  const expenses = () => sum(actualRecords().filter(isExpense));
  const savings = () => sum(actualRecords().filter(t=>['saving','investment'].includes(t.type)));
  const cashExpense = () => sum(actualRecords().filter(t=>isExpense(t)&&t.method==='cash'));
  const cardExpense = () => sum(actualRecords().filter(t=>isExpense(t)&&t.method==='card'));
  const persist = () => localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  const safeText = (s) => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const iconFor = (t) => ({income:'＋',expense:'−',saving:'↗',investment:'◈',transfer:'⇄',card_payment:'▣'}[t.type]||'•');
  const signed = (t) => ['income'].includes(t.type)?'+':(['expense'].includes(t.type)?'−':'');
  const renderRecord = (t) => `<div class="record"><div class="record-icon">${iconFor(t)}</div><div class="record-main"><strong>${safeText(t.description)}</strong><small>${safeText(t.category||t.type)} · ${safeText(t.method||'—')} · ${safeText(t.status)}</small></div><div class="record-amount ${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${signed(t)}${money(t.amount)}</div></div>`;
  function render(){
    $('incomeTotal').textContent=money(income()); $('expenseTotal').textContent=money(expenses());
    $('netFlow').textContent=money(income()-expenses()); $('savingTotal').textContent=money(savings());
    $('cashActual').textContent=money(cashExpense()); $('cardActual').textContent=money(cardExpense());
    $('cashActualPage').textContent=money(cashExpense()); $('cardActualPage').textContent=money(cardExpense());
    const recent=[...state.transactions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
    $('recentList').innerHTML=recent.length?recent.map(renderRecord).join(''):'<p class="helper">No records yet. Add your first transaction.</p>';
    const q=($('searchRecords')?.value||'').toLowerCase(), st=$('statusFilter')?.value||'all', ty=$('typeFilter')?.value||'all';
    const list=[...state.transactions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).filter(t=>(st==='all'||t.status===st)&&(ty==='all'||t.type===ty)&&(`${t.description} ${t.category||''}`.toLowerCase().includes(q)));
    if($('allRecords')) $('allRecords').innerHTML=list.length?list.map(renderRecord).join(''):'<p class="helper">No matching records.</p>';
  }
  function navigate(page){
    document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${page}`));
    document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    $('pageTitle').textContent=({overview:'Overview',activity:'Activity',budget:'Budget',assets:'Assets & Goals',data:'Settings & Data'})[page]||'Overview';
  }
  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
  document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.goto)));
  const dialog=$('transactionDialog');
  document.querySelectorAll('[data-open-add]').forEach(b=>b.addEventListener('click',()=>dialog.showModal()));
  $('transactionForm').addEventListener('submit',e=>{
    if(e.submitter?.value==='cancel') return;
    e.preventDefault();
    const amount=Number($('txAmount').value);
    if(!Number.isFinite(amount)||amount<=0) return;
    state.transactions.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),type:$('txType').value,description:$('txDescription').value.trim(),amount,category:$('txCategory').value.trim(),method:$('txMethod').value,status:$('txStatus').value,createdAt:new Date().toISOString()});
    persist(); e.target.reset(); dialog.close(); render(); navigate('activity');
  });
  ['searchRecords','statusFilter','typeFilter'].forEach(id=>$(id).addEventListener('input',render));
  $('exportBtn').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`stark-v3-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);
  });
  $('importBtn').addEventListener('click',async()=>{
    const f=$('importFile').files[0]; if(!f){$('importStatus').textContent='Choose a V3 JSON backup first.';return;}
    try{
      const incoming=JSON.parse(await f.text());
      if(incoming.schemaVersion!==1||!Array.isArray(incoming.transactions)) throw new Error('Unsupported backup format.');
      const preview=`Found ${incoming.transactions.length} records. Restoring will replace current V3 records only. Continue?`;
      if(confirm(preview)){state=incoming;persist();render();$('importStatus').textContent='V3 backup restored.';}
      else $('importStatus').textContent='Restore cancelled. Current V3 data unchanged.';
    }catch(err){$('importStatus').textContent=`Import failed: ${err.message}`;}
  });
  $('themeToggle').addEventListener('click',()=>document.body.classList.toggle('dark'));
  render();
})();
