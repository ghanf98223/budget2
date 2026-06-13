import { getCache, setCache, addCache, deleteCache, clearCache, getPendingOps, setPendingOps, addPendingOp, clearPendingOps } from './storage.js';
import { fetchRecords, createRecord, deleteRecord as deleteRemote, clearRecords } from './sync.js';
import { renderApp, bindUIActions, initUI } from './ui.js';

function normalizeRecord(data) {
  return {
    id: data.id || crypto.randomUUID(),
    date: data.date,
    amount: Number(data.amount),
    category: data.category,
    note: data.note || '',
    type: data.type,
    timestamp: data.timestamp || Date.now()
  };
}

async function processPendingQueue() {
  const pendingOps = getPendingOps();
  if (pendingOps.length === 0) return;

  for (const op of pendingOps) {
    try {
      if (op.type === 'create') {
        await createRecord(op.record);
      } else if (op.type === 'delete') {
        await deleteRemote(op.id);
      } else if (op.type === 'clear') {
        await clearRecords();
      }
    } catch (error) {
      console.error('Failed to process pending operation:', error);
      break;
    }
  }
}

async function syncFromServer() {
  try {
    await processPendingQueue();
    const records = await fetchRecords();
    setCache(records);
    clearPendingOps();
    renderApp(getCache());
  } catch (error) {
    console.error('Sync error:', error);
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('Service Worker registered'))
      .catch(err => console.log('Service Worker registration failed:', err));
  }
}

function onSave(record) {
  const normalized = normalizeRecord(record);
  addCache(normalized);
  renderApp(getCache());

  if (navigator.onLine) {
    createRecord(normalized)
      .catch(error => {
        console.error('Save failed:', error);
        addPendingOp({ type: 'create', record: normalized });
      });
  } else {
    addPendingOp({ type: 'create', record: normalized });
  }
}

function onDelete(id) {
  deleteCache(id);
  renderApp(getCache());

  if (navigator.onLine) {
    deleteRemote(id)
      .catch(error => {
        console.error('Delete failed:', error);
        addPendingOp({ type: 'delete', id });
      });
  } else {
    addPendingOp({ type: 'delete', id });
  }
}

function onClear() {
  clearCache();
  renderApp(getCache());

  if (navigator.onLine) {
    clearRecords()
      .catch(error => {
        console.error('Clear failed:', error);
        addPendingOp({ type: 'clear' });
      });
  } else {
    addPendingOp({ type: 'clear' });
  }
}

function onTabSwitch(tab) {
  renderApp(getCache(), tab);
}

function onExport() {
  const records = getCache();
  const csv = [
    ['日期', '分類', '金額', '備註', '類型']
  ];
  records.forEach(r => {
    csv.push([
      r.date,
      r.category,
      r.amount,
      r.note,
      r.type
    ]);
  });
  const csvStr = csv.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
  const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
  const link = document.getElementById('exportLink');
  link.href = URL.createObjectURL(blob);
  link.download = `budget-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
}

async function initApp() {
  initUI();
  bindUIActions({
    onSave,
    onDelete,
    onClear,
    onTabSwitch,
    onExport
  });
  renderApp(getCache());

  window.addEventListener('online', () => {
    console.log('Online detected, syncing...');
    syncFromServer();
  });

  registerServiceWorker();

  if (navigator.onLine) {
    syncFromServer();
  }
}

// Start app
initApp();
