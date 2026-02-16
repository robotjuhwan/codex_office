import type { GameState } from '../../domain/types';
import { migrateSnapshot } from './migrations';

export const STORAGE_KEY = 'codex-office:state';
export const BACKUP_STORAGE_KEY = 'codex-office:state:backup';

function resolveStorage(provided?: Storage): Storage | undefined {
  if (provided) {
    return provided;
  }

  if (typeof window === 'undefined') {
    return undefined;
  }

  return window.localStorage;
}

export function saveGameState(state: GameState, providedStorage?: Storage): void {
  const storage = resolveStorage(providedStorage);
  if (!storage) {
    return;
  }

  const nextSnapshot = JSON.stringify({
    schemaVersion: state.meta.schemaVersion,
    state,
  });

  const previous = storage.getItem(STORAGE_KEY);
  if (previous) {
    storage.setItem(BACKUP_STORAGE_KEY, previous);
  }

  storage.setItem(STORAGE_KEY, nextSnapshot);
}

function parseSnapshot(raw: string | null): unknown {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadGameState(providedStorage?: Storage): GameState | null {
  const storage = resolveStorage(providedStorage);
  if (!storage) {
    return null;
  }

  const primary = parseSnapshot(storage.getItem(STORAGE_KEY));
  const migratedPrimary = migrateSnapshot(primary);
  if (migratedPrimary) {
    return migratedPrimary;
  }

  const backup = parseSnapshot(storage.getItem(BACKUP_STORAGE_KEY));
  return migrateSnapshot(backup);
}

export function clearStoredGameState(providedStorage?: Storage): void {
  const storage = resolveStorage(providedStorage);
  if (!storage) {
    return;
  }

  storage.removeItem(STORAGE_KEY);
  storage.removeItem(BACKUP_STORAGE_KEY);
}
