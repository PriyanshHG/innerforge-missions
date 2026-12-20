import { backupJson } from './exporters';
import type { TrackerState } from '../domain/types';

export interface SyncFileHandle {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

declare global {
  interface Window {
    showOpenFilePicker?: (options?: unknown) => Promise<SyncFileHandle[]>;
    showSaveFilePicker?: (options?: unknown) => Promise<SyncFileHandle>;
  }
}

const DB_NAME = 'innerforge-missions-sync';
const STORE = 'handles';

const pickerOptions = {
  suggestedName: 'innerforge-missions-sync.json',
  types: [{ description: 'InnerForge Missions backup', accept: { 'application/json': ['.json'] } }],
};

export const fileSyncSupported = (): boolean =>
  typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeHandle(handle: SyncFileHandle | null): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    const store = transaction.objectStore(STORE);
    if (handle) store.put(handle, 'sync');
    else store.delete('sync');
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

export async function loadStoredHandle(): Promise<SyncFileHandle | null> {
  const db = await openDb();
  const handle = await new Promise<SyncFileHandle | null>((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get('sync');
    request.onsuccess = () => resolve((request.result as SyncFileHandle | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return handle;
}

export async function pickSyncFile(): Promise<SyncFileHandle | null> {
  if (!fileSyncSupported() || !window.showOpenFilePicker) return null;
  try {
    const [handle] = await window.showOpenFilePicker(pickerOptions);
    await storeHandle(handle);
    return handle;
  } catch {
    return null;
  }
}

export async function createSyncFile(state: TrackerState): Promise<SyncFileHandle | null> {
  if (!fileSyncSupported() || !window.showSaveFilePicker) return null;
  try {
    const handle = await window.showSaveFilePicker(pickerOptions);
    await writeSyncFile(handle, state);
    await storeHandle(handle);
    return handle;
  } catch {
    return null;
  }
}

export async function writeSyncFile(handle: SyncFileHandle, state: TrackerState): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(backupJson(state));
  await writable.close();
}

export async function readSyncFile(handle: SyncFileHandle): Promise<unknown> {
  const file = await handle.getFile();
  return JSON.parse(await file.text());
}
