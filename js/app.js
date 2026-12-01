/* ===== FinTrack – Personal Finance Tracker ===== */

const STORAGE_KEY = 'fintrack_data_v1';
const COLORS = ['#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16','#f97316','#6366f1'];
const CURRENCY = '₹';

const DEFAULT_CATEGORIES = [
  { name: 'Salary', type: 'income', color: '#10b981', icon: '💰' },
  { name: 'Freelance', type: 'income', color: '#0ea5e9', icon: '💻' },
  { name: 'Investments', type: 'income', color: '#8b5cf6', icon: '📈' },
  { name: 'Food & Dining', type: 'expense', color: '#f59e0b', icon: '🍔' },
  { name: 'Transport', type: 'expense', color: '#06b6d4', icon: '🚗' },
  { name: 'Shopping', type: 'expense', color: '#ec4899', icon: '🛍️' },
  { name: 'Bills & Utilities', type: 'expense', color: '#ef4444', icon: '🧾' },
  { name: 'Entertainment', type: 'expense', color: '#8b5cf6', icon: '🎬' },
  { name: 'Health', type: 'expense', color: '#10b981', icon: '🏥' },
  { name: 'Education', type: 'expense', color: '#6366f1', icon: '📚' },
];

const DEFAULT_ACCOUNTS = [
  { name: 'Cash', type: 'cash', color: '#10b981' },
  { name: 'Bank Account', type: 'bank', color: '#0ea5e9' },
  { name: 'UPI / Wallet', type: 'wallet', color: '#8b5cf6' },
];

// ---------- State ----------
let state = {
  transactions: [],
  categories: [],
  accounts: [],
  theme: 'light',
  currentMonth: null,   // { year, month } 0-indexed month
  reportMonth: null
};

// ---------- Helpers ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    transactions: state.transactions,
    categories: state.categories,
    accounts: state.accounts,
    theme: state.theme
  }));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      state.transactions = data.transactions || [];
      state.categories = data.categories || [];
      state.accounts = data.accounts || [];
      state.theme = data.theme || 'light';
    }
  } catch (e) { console.warn(e); }
  applyTheme();
}

function applyTheme() {
  document.body.classList.toggle('dark', state.theme === 'dark');
}

function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  $('#toastContainer').appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 300);
  }, 2800);
}

function formatMoney(amount) {
  return CURRENCY + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function monthLabel(y, m) {
  return new Date(y, m).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getMonthRange(y, m) {
  const start = `${y}-${String(m+1).padStart(2,'0')}-01`;
  const lastDay = new Date(y, m+1, 0).getDate();
  const end = `${y}-${String(m+1).padStart(2,'0')}-${lastDay}`;
  return { start, end };
}

function txInMonth(tx, y, m) {
  const { start, end } = getMonthRange(y, m);
  return tx.date >= start && tx.date <= end;
}

// ---------- Seed ----------
function seedIfEmpty() {
  if (state.categories.length === 0) {
    state.categories = DEFAULT_CATEGORIES.map(c => ({ ...c, id: uid() }));
  }
  if (state.accounts.length === 0) {
    state.accounts = DEFAULT_ACCOUNTS.map(a => ({ ...a, id: uid(), balance: 0 }));
  }
  if (state.transactions.length === 0) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const cat = (name) => state.categories.find(c => c.name === name)?.id;
    const acc = (name) => state.accounts.find(a => a.name === name)?.id;

    const samples = [
      { type: 'income', amount: 75000, categoryId: cat('Salary'), accountId: acc('Bank Account'), description: 'Monthly salary', date: `${y}-${String(m+1).padStart(2,'0')}-01` },
      { type: 'income', amount: 12000, categoryId: cat('Freelance'), accountId: acc('Bank Account'), description: 'Website project', date: `${y}-${String(m+1).padStart(2,'0')}-05` },
      { type: 'expense', amount: 4500, categoryId: cat('Food & Dining'), accountId: acc('UPI / Wallet'), description: 'Groceries & restaurants', date: `${y}-${String(m+1).padStart(2,'0')}-03` },
      { type: 'expense', amount: 2800, categoryId: cat('Transport'), accountId: acc('UPI / Wallet'), description: 'Fuel + metro', date: `${y}-${String(m+1).padStart(2,'0')}-04` },
      { type: 'expense', amount: 6500, categoryId: cat('Bills & Utilities'), accountId: acc('Bank Account'), description: 'Electricity + Internet', date: `${y}-${String(m+1).padStart(2,'0')}-07` },
      { type: 'expense', amount: 3200, categoryId: cat('Shopping'), accountId: acc('UPI / Wallet'), description: 'Clothes', date: `${y}-${String(m+1).padStart(2,'0')}-10` },
      { type: 'expense', amount: 1500, categoryId: cat('Entertainment'), accountId: acc('Cash'), description: 'Movie night', date: `${y}-${String(m+1).padStart(2,'0')}-12` },
      { type: 'expense', amount: 2200, categoryId: cat('Health'), accountId: acc('Bank Account'), description: 'Medicines', date: `${y}-${String(m+1).padStart(2,'0')}-15` },
    ];
    state.transactions = samples.map(t => ({ ...t, id: uid(), createdAt: Date.now() }));
    recalculateBalances();
  }
  save();
}

function recalculateBalances() {
  state.accounts.forEach(a => a.balance = 0);
  state.transactions.forEach(tx => {
    const acc = state.accounts.find(a => a.id === tx.accountId);
    if (!acc) return;
    if (tx.type === 'income') acc.balance += Number(tx.amount);
    else acc.balance -= Number(tx.amount);
  });
}

// ---------- Navigation ----------
function showView(name) {
  $$('.view').forEach(v => v.classList.remove('active'));
  $$('.nav-item').forEach(n => n.classList.remove('active'));
  const view = $(`#view-${name}`);
  const nav = $(`.nav-item[data-view="${name}"]`);
  if (view) view.classList.add('active');
  if (nav) nav.classList.add('active');
  $('#sidebar').classList.remove('open');

  if (name === 'dashboard') renderDashboard();
  if (name === 'transactions') renderTransactions();
  if (name === 'categories') renderCategories();
  if (name === 'accounts') renderAccounts();
  if (name === 'reports') renderReports();
}

// ---------- Modal ----------
function openModal(title, bodyHtml, footerHtml) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHtml;
  $('#modalFooter').innerHTML = footerHtml;
  $('#modalOverlay').classList.add('open');
}
function closeModal() {
  $('#modalOverlay').classList.remove('open');
}

// ---------- Dashboard ----------
function renderDashboard() {
  const { year, month } = state.currentMonth;
  $('#currentMonthLabel').textContent = monthLabel(year, month);

  const txs = state.transactions.filter(t => txInMonth(t, year, month));
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  $('#statIncome').textContent = formatMoney(income);
  $('#statExpense').textContent = formatMoney(expense);
  $('#statBalance').textContent = formatMoney(income - expense);
  $('#statAccounts').textContent = state.accounts.length;

  // Recent transactions
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 6);
  const container = $('#recentTransactions');
  if (recent.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>No transactions yet</p></div>';
  } else {
    container.innerHTML = recent.map(tx => {
      const cat = state.categories.find(c => c.id === tx.categoryId);
      return `
        <div class="tx-item">
          <div class="tx-icon ${tx.type}">${cat?.icon || (tx.type === 'income' ? '↑' : '↓')}</div>
          <div class="tx-info">
            <h4>${escapeHtml(tx.description || cat?.name || 'Transaction')}</h4>
            <p>${formatDate(tx.date)} · ${cat?.name || 'Uncategorized'}</p>
          </div>
          <div class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : '-'}${formatMoney(tx.amount)}</div>
        </div>`;
    }).join('');
  }

  // Category breakdown (expenses this month)
  const expTxs = txs.filter(t => t.type === 'expense');
  const byCat = {};
  expTxs.forEach(t => {
    byCat[t.categoryId] = (byCat[t.categoryId] || 0) + Number(t.amount);
  });
  const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const totalExp = expense || 1;
  const bars = $('#categoryBreakdown');
  if (sorted.length === 0) {
    bars.innerHTML = '<div class="empty-state"><p>No expenses this month</p></div>';
  } else {
    bars.innerHTML = sorted.map(([catId, amt]) => {
      const cat = state.categories.find(c => c.id === catId);
      const pct = Math.round((amt / totalExp) * 100);
      return `
        <div class="cat-bar-row">
          <div class="cat-bar-header">
            <span>${cat?.icon || ''} ${escapeHtml(cat?.name || 'Other')}</span>
            <span>${formatMoney(amt)}</span>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${pct}%;background:${cat?.color || '#94a3b8'}"></div>
          </div>
        </div>`;
    }).join('');
  }
}

// ---------- Transactions ----------
function populateFilters() {
  const catSel = $('#txCategoryFilter');
  const accSel = $('#txAccountFilter');
  const curCat = catSel.value;
  const curAcc = accSel.value;

  catSel.innerHTML = '<option value="all">All Categories</option>' +
    state.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  accSel.innerHTML = '<option value="all">All Accounts</option>' +
    state.accounts.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');

  catSel.value = curCat || 'all';
  accSel.value = curAcc || 'all';
}

function renderTransactions() {
  populateFilters();
  const search = ($('#txSearch').value || '').toLowerCase().trim();
  const typeF = $('#txTypeFilter').value;
  const catF = $('#txCategoryFilter').value;
  const accF = $('#txAccountFilter').value;

  let list = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  if (typeF !== 'all') list = list.filter(t => t.type === typeF);
  if (catF !== 'all') list = list.filter(t => t.categoryId === catF);
  if (accF !== 'all') list = list.filter(t => t.accountId === accF);
  if (search) {
    list = list.filter(t => {
      const cat = state.categories.find(c => c.id === t.categoryId);
      return (t.description || '').toLowerCase().includes(search) ||
             (cat?.name || '').toLowerCase().includes(search);
    });
  }

  const tbody = $('#txTableBody');
  const empty = $('#txEmpty');

  if (list.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  tbody.innerHTML = list.map(tx => {
    const cat = state.categories.find(c => c.id === tx.categoryId);
    const acc = state.accounts.find(a => a.id === tx.accountId);
    return `
      <tr>
        <td>${formatDate(tx.date)}</td>
        <td>
          <strong>${escapeHtml(tx.description || cat?.name || '—')}</strong>
        </td>
        <td>${cat ? `<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${cat.color}"></span>${escapeHtml(cat.name)}</span>` : '—'}</td>
        <td>${acc ? escapeHtml(acc.name) : '—'}</td>
        <td class="amount-cell ${tx.type}">${tx.type === 'income' ? '+' : '-'}${formatMoney(tx.amount)}</td>
        <td>
          <div class="table-actions">
            <button class="edit-tx" data-id="${tx.id}" title="Edit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </button>
            <button class="delete-tx delete" data-id="${tx.id}" title="Delete">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function openTransactionModal(tx = null) {
  const isEdit = !!tx;
  const today = new Date().toISOString().slice(0, 10);
  let selectedType = tx?.type || 'expense';

  const catOptions = (type) => state.categories
    .filter(c => c.type === type)
    .map(c => `<option value="${c.id}" ${tx?.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
    .join('');

  openModal(
    isEdit ? 'Edit Transaction' : 'Add Transaction',
    `
      <div class="form-group">
        <label>Type</label>
        <div class="type-toggle" id="typeToggle">
          <button type="button" data-type="income" class="${selectedType === 'income' ? 'active income' : ''}">Income</button>
          <button type="button" data-type="expense" class="${selectedType === 'expense' ? 'active expense' : ''}">Expense</button>
        </div>
      </div>
      <div class="form-group">
        <label>Amount *</label>
        <input type="number" id="txAmount" min="0" step="1" value="${tx?.amount || ''}" placeholder="0" />
      </div>
      <div class="form-group">
        <label>Description</label>
        <input type="text" id="txDesc" value="${escapeHtml(tx?.description || '')}" placeholder="What was this for?" />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Category</label>
          <select id="txCategory">${catOptions(selectedType)}</select>
        </div>
        <div class="form-group">
          <label>Account</label>
          <select id="txAccount">
            ${state.accounts.map(a => `<option value="${a.id}" ${tx?.accountId === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Date</label>
        <input type="date" id="txDate" value="${tx?.date || today}" />
      </div>
    `,
    `
      <button class="btn btn-secondary" id="modalCancel">Cancel</button>
      <button class="btn btn-primary" id="modalSave">${isEdit ? 'Save' : 'Add Transaction'}</button>
    `
  );

  // Type toggle
  $$('#typeToggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedType = btn.dataset.type;
      $$('#typeToggle button').forEach(b => {
        b.classList.remove('active', 'income', 'expense');
      });
      btn.classList.add('active', selectedType);
      $('#txCategory').innerHTML = catOptions(selectedType);
    });
  });

  $('#modalCancel').onclick = closeModal;
  $('#modalSave').onclick = () => {
    const amount = parseFloat($('#txAmount').value);
    if (!amount || amount <= 0) {
      toast('Enter a valid amount', 'error');
      return;
    }
    const description = $('#txDesc').value.trim();
    const categoryId = $('#txCategory').value;
    const accountId = $('#txAccount').value;
    const date = $('#txDate').value;

    if (!accountId) {
      toast('Select an account', 'error');
      return;
    }

    if (isEdit) {
      const t = state.transactions.find(x => x.id === tx.id);
      if (t) {
        t.type = selectedType;
        t.amount = amount;
        t.description = description;
        t.categoryId = categoryId;
        t.accountId = accountId;
        t.date = date;
      }
      toast('Transaction updated', 'success');
    } else {
      state.transactions.push({
        id: uid(),
        type: selectedType,
        amount,
        description,
        categoryId,
        accountId,
        date,
        createdAt: Date.now()
      });
      toast('Transaction added', 'success');
    }
    recalculateBalances();
    save();
    closeModal();
    const active = $('.view.active')?.id?.replace('view-', '');
    if (active === 'dashboard') renderDashboard();
    else if (active === 'transactions') renderTransactions();
    else if (active === 'accounts') renderAccounts();
    else if (active === 'reports') renderReports();
  };
}

// ---------- Categories ----------
function renderCategories() {
  const grid = $('#categoriesGrid');
  if (state.categories.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>No categories yet</p></div>';
    return;
  }

  grid.innerHTML = state.categories.map(c => {
    const count = state.transactions.filter(t => t.categoryId === c.id).length;
    const total = state.transactions
      .filter(t => t.categoryId === c.id)
      .reduce((s, t) => s + Number(t.amount), 0);
    return `
      <div class="cat-card">
        <div class="cat-card-top">
          <div class="cat-color" style="background:${c.color}">${c.icon || '📁'}</div>
          <div>
            <h3>${escapeHtml(c.name)}</h3>
            <p>${c.type === 'income' ? 'Income' : 'Expense'}</p>
          </div>
        </div>
        <div class="cat-meta">
          <span>${count} transaction${count !== 1 ? 's' : ''}</span>
          <span>${formatMoney(total)}</span>
        </div>
        <div class="cat-actions">
          <button class="btn btn-secondary edit-cat" data-id="${c.id}">Edit</button>
          <button class="btn btn-secondary delete-cat" data-id="${c.id}" style="color:var(--danger)">Delete</button>
        </div>
      </div>`;
  }).join('');
}

function openCategoryModal(cat = null) {
  const isEdit = !!cat;
  const color = cat?.color || COLORS[Math.floor(Math.random() * COLORS.length)];

  openModal(
    isEdit ? 'Edit Category' : 'New Category',
    `
      <div class="form-group">
        <label>Name *</label>
        <input type="text" id="catName" value="${escapeHtml(cat?.name || '')}" placeholder="e.g. Groceries" />
      </div>
      <div class="form-group">
        <label>Type</label>
        <select id="catType">
          <option value="expense" ${cat?.type !== 'income' ? 'selected' : ''}>Expense</option>
          <option value="income" ${cat?.type === 'income' ? 'selected' : ''}>Income</option>
        </select>
      </div>
      <div class="form-group">
        <label>Icon (emoji)</label>
        <input type="text" id="catIcon" value="${cat?.icon || '📁'}" maxlength="2" />
      </div>
      <div class="form-group">
        <label>Color</label>
        <div class="color-picker" id="colorPicker">
          ${COLORS.map(c => `<div class="color-option ${c === color ? 'selected' : ''}" style="background:${c}" data-color="${c}"></div>`).join('')}
        </div>
      </div>
    `,
    `
      <button class="btn btn-secondary" id="modalCancel">Cancel</button>
      <button class="btn btn-primary" id="modalSave">${isEdit ? 'Save' : 'Create'}</button>
    `
  );

  let selectedColor = color;
  $$('#colorPicker .color-option').forEach(el => {
    el.addEventListener('click', () => {
      $$('#colorPicker .color-option').forEach(o => o.classList.remove('selected'));
      el.classList.add('selected');
      selectedColor = el.dataset.color;
    });
  });

  $('#modalCancel').onclick = closeModal;
  $('#modalSave').onclick = () => {
    const name = $('#catName').value.trim();
    if (!name) { toast('Name is required', 'error'); return; }
    const type = $('#catType').value;
    const icon = $('#catIcon').value.trim() || '📁';

    if (isEdit) {
      const c = state.categories.find(x => x.id === cat.id);
      if (c) { c.name = name; c.type = type; c.icon = icon; c.color = selectedColor; }
      toast('Category updated', 'success');
    } else {
      state.categories.push({ id: uid(), name, type, icon, color: selectedColor });
      toast('Category created', 'success');
    }
    save();
    closeModal();
    renderCategories();
  };
}

// ---------- Accounts ----------
function renderAccounts() {
  recalculateBalances();
  const grid = $('#accountsGrid');
  if (state.accounts.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>No accounts yet</p></div>';
    return;
  }

  grid.innerHTML = state.accounts.map(a => `
    <div class="account-card">
      <div class="account-type">${escapeHtml(a.type)}</div>
      <h3 style="font-size:16px;font-weight:600;margin-top:4px">${escapeHtml(a.name)}</h3>
      <div class="balance-amount" style="color:${a.balance >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatMoney(a.balance)}</div>
      <div class="account-actions">
        <button class="btn btn-secondary edit-acc" data-id="${a.id}">Edit</button>
        <button class="btn btn-secondary delete-acc" data-id="${a.id}" style="color:var(--danger)">Delete</button>
      </div>
    </div>
  `).join('');
}

function openAccountModal(acc = null) {
  const isEdit = !!acc;
  openModal(
    isEdit ? 'Edit Account' : 'New Account',
    `
      <div class="form-group">
        <label>Name *</label>
        <input type="text" id="accName" value="${escapeHtml(acc?.name || '')}" placeholder="e.g. HDFC Savings" />
      </div>
      <div class="form-group">
        <label>Type</label>
        <select id="accType">
          <option value="bank" ${acc?.type === 'bank' ? 'selected' : ''}>Bank</option>
          <option value="cash" ${acc?.type === 'cash' ? 'selected' : ''}>Cash</option>
          <option value="wallet" ${acc?.type === 'wallet' ? 'selected' : ''}>Wallet / UPI</option>
          <option value="other" ${acc?.type === 'other' ? 'selected' : ''}>Other</option>
        </select>
      </div>
    `,
    `
      <button class="btn btn-secondary" id="modalCancel">Cancel</button>
      <button class="btn btn-primary" id="modalSave">${isEdit ? 'Save' : 'Create'}</button>
    `
  );

  $('#modalCancel').onclick = closeModal;
  $('#modalSave').onclick = () => {
    const name = $('#accName').value.trim();
    if (!name) { toast('Name is required', 'error'); return; }
    const type = $('#accType').value;

    if (isEdit) {
      const a = state.accounts.find(x => x.id === acc.id);
      if (a) { a.name = name; a.type = type; }
      toast('Account updated', 'success');
    } else {
      state.accounts.push({ id: uid(), name, type, balance: 0, color: COLORS[Math.floor(Math.random()*COLORS.length)] });
      toast('Account created', 'success');
    }
    save();
    closeModal();
    renderAccounts();
  };
}

// ---------- Reports ----------
function renderReports() {
  const { year, month } = state.reportMonth;
  $('#reportMonthLabel').textContent = monthLabel(year, month);

  const txs = state.transactions.filter(t => txInMonth(t, year, month));
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  $('#reportIncome').textContent = formatMoney(income);
  $('#reportExpense').textContent = formatMoney(expense);
  $('#reportNet').textContent = formatMoney(income - expense);
  $('#reportNet').style.color = (income - expense) >= 0 ? 'var(--success)' : 'var(--danger)';

  // Category bars
  const expTxs = txs.filter(t => t.type === 'expense');
  const byCat = {};
  expTxs.forEach(t => { byCat[t.categoryId] = (byCat[t.categoryId] || 0) + Number(t.amount); });
  const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const totalExp = expense || 1;
  const bars = $('#reportCategoryBars');
  if (sorted.length === 0) {
    bars.innerHTML = '<div class="empty-state"><p>No expenses this month</p></div>';
  } else {
    bars.innerHTML = sorted.map(([catId, amt]) => {
      const cat = state.categories.find(c => c.id === catId);
      const pct = Math.round((amt / totalExp) * 100);
      return `
        <div class="cat-bar-row">
          <div class="cat-bar-header">
            <span>${cat?.icon || ''} ${escapeHtml(cat?.name || 'Other')}</span>
            <span>${formatMoney(amt)} (${pct}%)</span>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${pct}%;background:${cat?.color || '#94a3b8'}"></div>
          </div>
        </div>`;
    }).join('');
  }

  // Top expenses
  const top = [...expTxs].sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5);
  const topEl = $('#reportTopExpenses');
  if (top.length === 0) {
    topEl.innerHTML = '<div class="empty-state"><p>No expenses</p></div>';
  } else {
    topEl.innerHTML = top.map(tx => {
      const cat = state.categories.find(c => c.id === tx.categoryId);
      return `
        <div class="tx-item">
          <div class="tx-icon expense">${cat?.icon || '↓'}</div>
          <div class="tx-info">
            <h4>${escapeHtml(tx.description || cat?.name || 'Expense')}</h4>
            <p>${formatDate(tx.date)}</p>
          </div>
          <div class="tx-amount expense">-${formatMoney(tx.amount)}</div>
        </div>`;
    }).join('');
  }
}

// ---------- Events ----------
function bindEvents() {
  // Nav
  $$('.nav-item').forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.view)));
  $$('[data-goto]').forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.goto)));

  // Mobile
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.add('open'));
  $('#sidebarClose').addEventListener('click', () => $('#sidebar').classList.remove('open'));

  // Theme
  const toggleTheme = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    save();
  };
  $('#themeToggle').addEventListener('click', toggleTheme);
  $('#settingsThemeBtn').addEventListener('click', toggleTheme);

  // Month navigation (dashboard)
  $('#prevMonth').addEventListener('click', () => {
    state.currentMonth.month--;
    if (state.currentMonth.month < 0) { state.currentMonth.month = 11; state.currentMonth.year--; }
    renderDashboard();
  });
  $('#nextMonth').addEventListener('click', () => {
    state.currentMonth.month++;
    if (state.currentMonth.month > 11) { state.currentMonth.month = 0; state.currentMonth.year++; }
    renderDashboard();
  });

  // Report month nav
  $('#reportPrevMonth').addEventListener('click', () => {
    state.reportMonth.month--;
    if (state.reportMonth.month < 0) { state.reportMonth.month = 11; state.reportMonth.year--; }
    renderReports();
  });
  $('#reportNextMonth').addEventListener('click', () => {
    state.reportMonth.month++;
    if (state.reportMonth.month > 11) { state.reportMonth.month = 0; state.reportMonth.year++; }
    renderReports();
  });

  // Quick add / New buttons
  $('#quickAddBtn').addEventListener('click', () => openTransactionModal());
  $('#newTxBtn').addEventListener('click', () => openTransactionModal());
  $('#newCategoryBtn').addEventListener('click', () => openCategoryModal());
  $('#newAccountBtn').addEventListener('click', () => openAccountModal());

  // Filters
  ['txSearch', 'txTypeFilter', 'txCategoryFilter', 'txAccountFilter'].forEach(id => {
    const el = $(`#${id}`);
    if (el) el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => renderTransactions());
  });

  // Global search
  $('#globalSearch').addEventListener('input', e => {
    const q = e.target.value.trim();
    if (!q) return;
    showView('transactions');
    $('#txSearch').value = q;
    renderTransactions();
  });

  // Delegated clicks
  document.addEventListener('click', e => {
    const editTx = e.target.closest('.edit-tx');
    if (editTx) {
      const t = state.transactions.find(x => x.id === editTx.dataset.id);
      if (t) openTransactionModal(t);
      return;
    }
    const delTx = e.target.closest('.delete-tx');
    if (delTx) {
      if (confirm('Delete this transaction?')) {
        state.transactions = state.transactions.filter(t => t.id !== delTx.dataset.id);
        recalculateBalances();
        save();
        renderTransactions();
        toast('Transaction deleted', 'success');
      }
      return;
    }
    const editCat = e.target.closest('.edit-cat');
    if (editCat) {
      const c = state.categories.find(x => x.id === editCat.dataset.id);
      if (c) openCategoryModal(c);
      return;
    }
    const delCat = e.target.closest('.delete-cat');
    if (delCat) {
      if (confirm('Delete this category? Transactions will keep the data but lose the category link.')) {
        state.categories = state.categories.filter(c => c.id !== delCat.dataset.id);
        save();
        renderCategories();
        toast('Category deleted', 'success');
      }
      return;
    }
    const editAcc = e.target.closest('.edit-acc');
    if (editAcc) {
      const a = state.accounts.find(x => x.id === editAcc.dataset.id);
      if (a) openAccountModal(a);
      return;
    }
    const delAcc = e.target.closest('.delete-acc');
    if (delAcc) {
      const hasTx = state.transactions.some(t => t.accountId === delAcc.dataset.id);
      if (hasTx) {
        toast('Cannot delete account with existing transactions', 'error');
        return;
      }
      if (confirm('Delete this account?')) {
        state.accounts = state.accounts.filter(a => a.id !== delAcc.dataset.id);
        save();
        renderAccounts();
        toast('Account deleted', 'success');
      }
      return;
    }
  });

  // Modal
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', e => { if (e.target === $('#modalOverlay')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // Settings
  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({
      transactions: state.transactions,
      categories: state.categories,
      accounts: state.accounts,
      theme: state.theme
    }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrack-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Data exported', 'success');
  });

  $('#importInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.transactions && data.categories && data.accounts) {
          state.transactions = data.transactions;
          state.categories = data.categories;
          state.accounts = data.accounts;
          if (data.theme) state.theme = data.theme;
          save();
          applyTheme();
          showView('dashboard');
          toast('Data imported successfully', 'success');
        } else toast('Invalid file format', 'error');
      } catch { toast('Failed to parse file', 'error'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  $('#clearDataBtn').addEventListener('click', () => {
    if (confirm('This will permanently delete ALL data. Are you sure?')) {
      state.transactions = [];
      state.categories = [];
      state.accounts = [];
      save();
      seedIfEmpty();
      showView('dashboard');
      toast('All data cleared', 'info');
    }
  });
}

// ---------- Init ----------
function init() {
  load();
  const now = new Date();
  state.currentMonth = { year: now.getFullYear(), month: now.getMonth() };
  state.reportMonth = { year: now.getFullYear(), month: now.getMonth() };
  seedIfEmpty();
  bindEvents();
  showView('dashboard');
}

document.addEventListener('DOMContentLoaded', init);