const STORAGE_KEY = "food_bachao_local_sync_v1";

function emptyState() {
  return {
    addedInstitutions: [],
    deletedInstitutionIds: [],
    addedNGOs: [],
    deletedNGOIds: [],
    addedInventory: [],
    inventoryUpdates: {}, // id -> updated row
    addedProduction: [],
    addedSurplus: [],
    surplusOverrides: {}, // id -> updated row
    addedPredictions: [],
    trendOverrides: {}, // date -> { date, wasted_kg, prevented_kg, redistributed_kg }
    addedReports: [],
    deletedReportIds: [],
  };
}

export function loadLocalSync() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    return { ...emptyState(), ...parsed };
  } catch {
    return emptyState();
  }
}

export function saveLocalSync(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalSync() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return emptyState();
}

export function mergeById(serverRows = [], addedRows = [], overrides = {}, deletedIds = []) {
  const deletedSet = new Set(deletedIds || []);
  const map = new Map();
  for (const row of serverRows || []) {
    if (!row || deletedSet.has(row.id)) continue;
    map.set(row.id, overrides[row.id] ? { ...row, ...overrides[row.id] } : row);
  }
  for (const row of addedRows || []) {
    if (!row || deletedSet.has(row.id)) continue;
    if (!map.has(row.id)) {
      map.set(row.id, overrides[row.id] ? { ...row, ...overrides[row.id] } : row);
    } else if (overrides[row.id]) {
      map.set(row.id, { ...map.get(row.id), ...overrides[row.id] });
    }
  }
  return Array.from(map.values());
}

export function mergePrependById(serverRows = [], addedRows = [], overrides = {}, deletedIds = []) {
  const deletedSet = new Set(deletedIds || []);
  const seen = new Set();
  const out = [];
  for (const row of addedRows || []) {
    if (!row || deletedSet.has(row.id) || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(overrides[row.id] ? { ...row, ...overrides[row.id] } : row);
  }
  for (const row of serverRows || []) {
    if (!row || deletedSet.has(row.id) || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(overrides[row.id] ? { ...row, ...overrides[row.id] } : row);
  }
  return out;
}

export function mergeTrends(serverTrends = [], trendOverrides = {}) {
  const map = new Map();
  for (const t of serverTrends || []) {
    map.set(t.date, trendOverrides[t.date] ? { ...t, ...trendOverrides[t.date] } : t);
  }
  for (const [date, row] of Object.entries(trendOverrides || {})) {
    if (!map.has(date)) {
      map.set(date, row);
    }
  }
  return Array.from(map.values());
}
