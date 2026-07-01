import type { AppBackup, CompanionRuntime, CompanionSystem, ConflictReport, SyncSettings } from '../types';

const DB_NAME = 'companion-system-builder';
const DB_VERSION = 2;
const SYSTEM_STORE = 'systems';
const SETTINGS_STORE = 'settings';
const RUNTIME_STORE = 'runtimes';
const SETTINGS_KEY = 'sync';

let dbPromise: Promise<IDBDatabase> | undefined;

// All persistence flows through IndexedDB so the app remains usable offline and avoids localStorage.
function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SYSTEM_STORE)) {
        db.createObjectStore(SYSTEM_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE);
      }
      if (!db.objectStoreNames.contains(RUNTIME_STORE)) {
        db.createObjectStore(RUNTIME_STORE, { keyPath: 'id' });
      }
    };

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });

  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function store<T>(
  name: string,
  mode: IDBTransactionMode,
  callback: (objectStore: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  const transaction = db.transaction(name, mode);
  return requestToPromise(callback(transaction.objectStore(name)));
}

export async function getSystems(): Promise<CompanionSystem[]> {
  return store<CompanionSystem[]>(SYSTEM_STORE, 'readonly', (s) => s.getAll());
}

export async function getSystem(id: string): Promise<CompanionSystem | undefined> {
  return store<CompanionSystem | undefined>(SYSTEM_STORE, 'readonly', (s) => s.get(id));
}

export async function saveSystem(system: CompanionSystem): Promise<void> {
  await store<IDBValidKey>(SYSTEM_STORE, 'readwrite', (s) => s.put(system));
}

export async function deleteSystem(id: string): Promise<void> {
  await store<undefined>(SYSTEM_STORE, 'readwrite', (s) => s.delete(id));
}

export async function getSyncSettings(): Promise<SyncSettings> {
  const settings = await store<SyncSettings | undefined>(SETTINGS_STORE, 'readonly', (s) => s.get(SETTINGS_KEY));
  return settings ?? { serverUrl: '', token: '' };
}

export async function saveSyncSettings(settings: SyncSettings): Promise<void> {
  await store<IDBValidKey>(SETTINGS_STORE, 'readwrite', (s) => s.put(settings, SETTINGS_KEY));
}

export function runtimeId(systemId: string, characterId: string): string {
  return `${systemId}:${characterId}`;
}

export async function getRuntime(systemId: string, characterId: string): Promise<CompanionRuntime | undefined> {
  return store<CompanionRuntime | undefined>(RUNTIME_STORE, 'readonly', (s) => s.get(runtimeId(systemId, characterId)));
}

export async function saveRuntime(runtime: CompanionRuntime): Promise<void> {
  await store<IDBValidKey>(RUNTIME_STORE, 'readwrite', (s) => s.put(runtime));
}

export async function getRuntimes(): Promise<CompanionRuntime[]> {
  return store<CompanionRuntime[]>(RUNTIME_STORE, 'readonly', (s) => s.getAll());
}

export async function exportBackup(): Promise<AppBackup> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    systems: await getSystems(),
    settings: await getSyncSettings(),
    runtimes: await getRuntimes(),
  };
}

export async function importBackup(backup: AppBackup): Promise<ConflictReport> {
  if (backup.version !== 1 || !Array.isArray(backup.systems)) {
    throw new Error('不支持的备份文件');
  }
  if (backup.settings) {
    await saveSyncSettings(backup.settings);
  }
  if (backup.runtimes) {
    await mergeRuntimesByUpdatedAt(backup.runtimes);
  }
  return mergeSystemsByUpdatedAt(backup.systems);
}

export async function mergeSystemsByUpdatedAt(incoming: CompanionSystem[]): Promise<ConflictReport> {
  const localSystems = await getSystems();
  const localById = new Map(localSystems.map((system) => [system.id, system]));
  const report: ConflictReport = { keptLocal: [], acceptedRemote: [] };

  for (const remote of incoming) {
    const local = localById.get(remote.id);
    if (!local || Date.parse(remote.updatedAt) > Date.parse(local.updatedAt)) {
      await saveSystem(remote);
      report.acceptedRemote.push(remote.name);
    } else {
      report.keptLocal.push(local.name);
    }
  }

  return report;
}

export async function mergeRuntimesByUpdatedAt(incoming: CompanionRuntime[]): Promise<void> {
  for (const remote of incoming) {
    const local = await getRuntime(remote.systemId, remote.characterId);
    if (!local || Date.parse(remote.updatedAt) > Date.parse(local.updatedAt)) {
      await saveRuntime(remote);
    }
  }
}
