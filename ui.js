import { getCache, getPendingOps } from './storage.js';

const CATEGORIES = {
  expense: ['食物', '交通', '娛樂', '購物', '工作', '其他'],
  income: ['薪資', '獎金', '兼職', '投資', '其他']
};

let currentType = 'expense';
let currentMonth = new Date();

function monthStr() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth() + 1;
  return `${year} 年 ${month} 月`;
}

function setType(type) {
  currentType = type;
  const categorySelect = document.getElementById('inputCategory');
  categorySelect.innerHTML = CATEGORIES[type].map(cat => 
    `<option value="${cat}">${cat}</option>`
  ).join('');

  document.querySelectorAll('[data-type]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-type') === type);
  });
}

function openModal() {
  const modal = document.getElementById('modalOverlay');
  modal.classList.add('open');
  document.getElementById('inputAmount').focus();
}

function closeModal() {
  const modal = document.getElementById('modalOverlay');
  modal.classList.remove('open');
  document.getElementById('inputAmount').value = '';
  document.getElementById('inputDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('inputNote').value = '';
}

function toggleDrawer() {
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawerOverlay');
  drawer.classList.toggle('open');
  overlay.classList.toggle('open');
}

function closeDrawer() {
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawerOverlay');
  drawer.classList.remove('open');
  overlay.classList.remove('open');
}

function initUI() {
  setType('expense');
  document.getElementById('inputDate').valueAsDate = new Date();
  document.getElementById('monthDisplay').textContent = monthStr();
}

function renderPendingCount() {
  const pendingOps = getPendingOps();
  const countEl = document.getElementById('pendingCount');
  const indicator = document.getElementById('syncIndicator');
  
  if (navigator.onLine) {
    indicator.classList.remove('offline');
    if (pendingOps.length > 0) {
      countEl.textContent = `待同步: ${pendingOps.length}`;
    } else {
      countEl.textContent = '';
    }
  } else {
    indicator.classList.add('offline');
    countEl.textContent = `離線 - 待同步: ${pendingOps.length}`;
  }
}

function renderSummary(records) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  const monthRecords = records.filter(r => {
    const d = new Date(r.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  const expenses = monthRecords
    .filter(r => r.type === 'expense')
    .reduce((sum, r) => sum + r.amount, 0);
  
  const income = monthRecords
    .filter(r => r.type === 'income')
    .reduce((sum, r) => sum + r.amount, 0);

  document.getElementById('sumExpense').textContent = `$${expenses.toLocaleString()}`;
  document.getElementById('sumIncome').textContent = `$${income.toLocaleString()}`;
  document.getElementById('sumBalance').textContent = `$${(income - expenses).toLocaleString()}`;
}

function renderRecords(records) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  let filtered = records.filter(r => {
    const d = new Date(r.date);
    return d.getFullYear() === year && 
           d.getMonth() === month && 
           r.type === currentType;
  });

  const sortOrder = document.getElementById('sortSelect').value;
  filtered = filtered.sort((a, b) => {
    const aDate = new Date(a.date);
    const bDate = new Date(b.date);
    return sortOrder === 'desc' ? bDate - aDate : aDate - bDate;
  });

  const grouped = {};
  filtered.forEach(r => {
    const d = new Date(r.date);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().split('T')[0];
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r);
  });

  const container = document.getElementById('recordsList');
  container.innerHTML = '';

  Object.entries(grouped).sort(([a], [b]) => 
    sortOrder === 'desc' ? new Date(b) - new Date(a) : new Date(a) - new Date(b)
  ).forEach(([weekKey, weekRecords]) => {
    const weekDiv = document.createElement('div');
    weekDiv.className = 'week-group';

    const weekStart = new Date(weekKey);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const weekTitle = `${weekStart.getMonth() + 1}/${weekStart.getDate()} - ${weekEnd.getMonth() + 1}/${weekEnd.getDate()}`;

    weekDiv.innerHTML = `<div class="week-title">${weekTitle}</div>`;

    weekRecords.forEach(record => {
      const recordEl = document.createElement('div');
      recordEl.className = `record-item ${record.type}`;
      recordEl.innerHTML = `
        <div class="record-info">
          <div class="record-date">${record.date}</div>
          <div class="record-category">${record.category}</div>
          <div class="record-note">${record.note}</div>
        </div>
        <div class="record-amount ${record.type}">$${record.amount.toLocaleString()}</div>
        <button class="record-delete" data-id="${record.id}">刪除</button>
      `;
      weekDiv.appendChild(recordEl);
    });

    container.appendChild(weekDiv);
  });

  // Re-attach delete listeners
  document.querySelectorAll('.record-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.getAttribute('data-id');
      window.APP_HANDLERS.onDelete(id);
    });
  });
}

function renderPie(monthRecords) {
  const expenses = monthRecords.filter(r => r.type === 'expense');
  const categories = {};
  expenses.forEach(r => {
    categories[r.category] = (categories[r.category] || 0) + r.amount;
  });

  const ctx = document.getElementById('pieChart').getContext('2d');
  if (window.pieChartInstance) window.pieChartInstance.destroy();
  window.pieChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categories),
      datasets: [{
        data: Object.values(categories),
        backgroundColor: ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#06b6d4']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderBar(monthRecords) {
  const days = {};
  monthRecords.forEach(r => {
    const d = r.date;
    if (!days[d]) days[d] = { expense: 0, income: 0 };
    days[d][r.type] += r.amount;
  });

  const sortedDays = Object.keys(days).sort();
  const expenseData = sortedDays.map(d => days[d].expense);
  const incomeData = sortedDays.map(d => days[d].income);

  const ctx = document.getElementById('barChart').getContext('2d');
  if (window.barChartInstance) window.barChartInstance.destroy();
  window.barChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sortedDays,
      datasets: [
        {
          label: '支出',
          data: expenseData,
          backgroundColor: '#ef4444'
        },
        {
          label: '收入',
          data: incomeData,
          backgroundColor: '#10b981'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderLine(records) {
  const last30 = new Date();
  last30.setDate(last30.getDate() - 30);
  
  const days = {};
  records.filter(r => new Date(r.date) >= last30).forEach(r => {
    const d = r.date;
    if (!days[d]) days[d] = { expense: 0, income: 0 };
    days[d][r.type] += r.amount;
  });

  const sortedDays = Object.keys(days).sort();
  const expenseData = sortedDays.map(d => days[d].expense);
  const incomeData = sortedDays.map(d => days[d].income);

  const ctx = document.getElementById('lineChart').getContext('2d');
  if (window.lineChartInstance) window.lineChartInstance.destroy();
  window.lineChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: sortedDays,
      datasets: [
        {
          label: '支出',
          data: expenseData,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)'
        },
        {
          label: '收入',
          data: incomeData,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

function renderApp(records, tab = 'records') {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthRecords = records.filter(r => {
    const d = new Date(r.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  if (tab === 'records' || tab === undefined) {
    document.getElementById('recordsPage').classList.add('active');
    document.getElementById('chartsPage').classList.remove('active');
    renderSummary(records);
    renderRecords(records);
  } else if (tab === 'charts') {
    document.getElementById('recordsPage').classList.remove('active');
    document.getElementById('chartsPage').classList.add('active');
    renderPie(monthRecords);
    renderBar(monthRecords);
    renderLine(records);
  }

  renderPendingCount();
}

function bindUIActions(userHandlers) {
  window.APP_HANDLERS = userHandlers;

  // Burger menu
  document.getElementById('burgerBtn').addEventListener('click', toggleDrawer);
  document.getElementById('drawerOverlay').addEventListener('click', closeDrawer);

  // Drawer navigation
  document.querySelectorAll('[data-tab]').forEach(link => {
    link.addEventListener('click', (e) => {
      const tab = e.target.getAttribute('data-tab');
      userHandlers.onTabSwitch(tab);
      closeDrawer();
    });
  });

  // Month navigation
  document.getElementById('prevMonth').addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() - 1);
    document.getElementById('monthDisplay').textContent = monthStr();
    renderApp(getCache());
  });

  document.getElementById('nextMonth').addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    document.getElementById('monthDisplay').textContent = monthStr();
    renderApp(getCache());
  });

  // Modal
  document.getElementById('openModalLink').addEventListener('click', openModal);
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelBtn').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Modal type tabs
  document.querySelectorAll('.modal-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      setType(e.target.getAttribute('data-type'));
    });
  });

  // Save button
  document.getElementById('saveBtn').addEventListener('click', () => {
    const record = {
      date: document.getElementById('inputDate').value,
      amount: document.getElementById('inputAmount').value,
      category: document.getElementById('inputCategory').value,
      note: document.getElementById('inputNote').value,
      type: currentType
    };
    userHandlers.onSave(record);
    closeModal();
  });

  // Sort
  document.getElementById('sortSelect').addEventListener('change', () => {
    renderApp(getCache());
  });

  // Export
  document.getElementById('exportLink').addEventListener('click', userHandlers.onExport);

  // Clear all
  document.getElementById('clearAllLink').addEventListener('click', () => {
    if (confirm('確定要清除所有資料嗎？')) {
      userHandlers.onClear();
    }
  });

  // Online/Offline indicator
  window.addEventListener('online', () => renderPendingCount());
  window.addEventListener('offline', () => renderPendingCount());
}

export { renderApp, bindUIActions, initUI };
