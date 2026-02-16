import { DEFAULT_AUTO_RUN_MS, SCHEMA_VERSION } from '../../domain/constants';
import { gameStateSchema, snapshotEnvelopeSchema } from '../../domain/schema';
import { initGameState } from '../../domain/initGameState';
import type { GameState } from '../../domain/types';

function migrateLegacyState(state: unknown): GameState | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }

  const legacy = state as Record<string, unknown>;
  const defaults = initGameState();
  const withDefaults: Record<string, unknown> = {
    ...legacy,
    meta: {
      ...(legacy.meta as object),
      schemaVersion: SCHEMA_VERSION,
    },
    clock: {
      ...(legacy.clock as object),
      autoRunMs: (legacy.clock as { autoRunMs?: number } | undefined)?.autoRunMs ?? DEFAULT_AUTO_RUN_MS,
    },
    github: (legacy.github as object | undefined) ?? defaults.github,
  };

  const parsed = gameStateSchema.safeParse(withDefaults);
  return parsed.success ? parsed.data : null;
}

export function migrateSnapshot(snapshot: unknown): GameState | null {
  const parsedEnvelope = snapshotEnvelopeSchema.safeParse(snapshot);
  if (!parsedEnvelope.success) {
    return null;
  }

  const { schemaVersion, state } = parsedEnvelope.data;
  if (schemaVersion > SCHEMA_VERSION) {
    return null;
  }

  if (schemaVersion === SCHEMA_VERSION) {
    const parsedState = gameStateSchema.safeParse(state);
    return parsedState.success ? parsedState.data : null;
  }

  return migrateLegacyState(state);
}

export function restoreOrInitState(snapshot: unknown): GameState {
  return migrateSnapshot(snapshot) ?? initGameState();
}
