const GAS_URL = 'https://script.google.com/macros/s/AKfycbx07fGQfn7PIgqKxyLtJIXsFvJPei8UtbPTcqsWaa650MjnSSwX7TRi9D3B53vJIYDyvg/exec';

async function request(payload) {
  const response = await fetch(GAS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  return await response.json();
}

async function fetchRecords() {
  try {
    const result = await request({ action: 'fetch' });
    return result.records || [];
  } catch (error) {
    console.error('fetchRecords error:', error);
    throw error;
  }
}

async function createRecord(record) {
  try {
    await request({ action: 'create', record });
  } catch (error) {
    console.error('createRecord error:', error);
    throw error;
  }
}

async function deleteRecord(id) {
  try {
    await request({ action: 'delete', id });
  } catch (error) {
    console.error('deleteRecord error:', error);
    throw error;
  }
}

async function clearRecords() {
  try {
    await request({ action: 'clear' });
  } catch (error) {
    console.error('clearRecords error:', error);
    throw error;
  }
}

async function updateRecord(record) {
  try {
    await request({ action: 'update', record });
  } catch (error) {
    console.error('updateRecord error:', error);
    throw error;
  }
}

export { fetchRecords, createRecord, deleteRecord, clearRecords, updateRecord };
