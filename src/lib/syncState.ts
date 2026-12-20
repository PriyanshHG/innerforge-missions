import type { SyncFileHandle } from './fileSync';

let handle: SyncFileHandle | null = null;

export const getSyncHandle = (): SyncFileHandle | null => handle;
export const setSyncHandle = (next: SyncFileHandle | null): void => {
  handle = next;
};
