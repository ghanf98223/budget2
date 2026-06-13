const STORAGE_KEY = 'budgetRecords';
const QUEUE_KEY = 'budgetPendingOps';

function parseRecords(raw) {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function getCache() {
  return parseRecords(localStorage.getItem(STORAGE_KEY));
}

function setCache(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function addCache(record) {
  const records = getCache();
  const exists = records.findIndex(r => r.id === record.id);
  if (exists !== -1) {
    records[exists] = record;
  } else {
    records.push(record);
  }
  setCache(records);
}

function deleteCache(id) {
  const records = getCache();
  setCache(records.filter(r => r.id !== id));
}

function clearCache() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
}

function getPendingOps() {
  return parseRecords(localStorage.getItem(QUEUE_KEY));
}

function setPendingOps(ops) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(ops));
}

function addPendingOp(op) {
  const ops = getPendingOps();
  ops.push(op);
  setPendingOps(ops);
}

function clearPendingOps() {
  localStorage.setItem(QUEUE_KEY, JSON.stringify([]));
}

export { getCache, setCache, addCache, deleteCache, clearCache, getPendingOps, setPendingOps, addPendingOp, clearPendingOps };
