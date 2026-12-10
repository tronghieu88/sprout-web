import type { PlantState, SimulationEvent } from 'floragen';

const DB_NAME = 'sprout-terrarium-db';
const DB_VERSION = 1;
const PLANT_STORE = 'plants';
const EVENTS_STORE = 'events';
const ACTIVE_PLANT_KEY = 'active-plant';

export interface StoredPlantRecord {
  key: string;
  state: PlantState;
  savedAt: number;
  lastRealSyncAt?: number;
  soilMoisture?: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PLANT_STORE)) {
        db.createObjectStore(PLANT_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(EVENTS_STORE)) {
        db.createObjectStore(EVENTS_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function savePlantState(
  state: PlantState,
  lastRealSyncAt = Date.now(),
  soilMoisture = 75
): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PLANT_STORE, 'readwrite');
    const store = tx.objectStore(PLANT_STORE);
    const record: StoredPlantRecord = {
      key: ACTIVE_PLANT_KEY,
      state,
      savedAt: Date.now(),
      lastRealSyncAt,
      soilMoisture,
    };
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadPlantRecord(): Promise<StoredPlantRecord | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PLANT_STORE, 'readonly');
    const store = tx.objectStore(PLANT_STORE);
    const request = store.get(ACTIVE_PLANT_KEY);

    request.onsuccess = () => {
      db.close();
      const record = request.result as StoredPlantRecord | undefined;
      resolve(record ?? null);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function loadPlantState(): Promise<PlantState | null> {
  const record = await loadPlantRecord();
  return record?.state ?? null;
}

export async function appendEvents(events: SimulationEvent[]): Promise<void> {
  if (events.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(EVENTS_STORE, 'readwrite');
    const store = tx.objectStore(EVENTS_STORE);
    for (const event of events) {
      store.add(event);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadRecentEvents(limit = 50): Promise<SimulationEvent[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(EVENTS_STORE, 'readonly');
    const store = tx.objectStore(EVENTS_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      db.close();
      const all = (request.result as SimulationEvent[]) ?? [];
      resolve(all.slice(-limit).reverse());
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function clearTerrariumData(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([PLANT_STORE, EVENTS_STORE], 'readwrite');
    tx.objectStore(PLANT_STORE).clear();
    tx.objectStore(EVENTS_STORE).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
