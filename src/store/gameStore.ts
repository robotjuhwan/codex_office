import { z } from 'zod';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { DEFAULT_AUTO_RUN_MS } from '../domain/constants';
import { initGameState } from '../domain/initGameState';
import type { GoalInput } from '../domain/schema';
import { goalInputSchema } from '../domain/schema';
import type { GameState } from '../domain/types';
import {
  clearStoredGameState,
  loadGameState,
  saveGameState,
} from '../infrastructure/persistence/localStorageAdapter';
import { archiveGoalCommand, addGoalCommand, nextDayCommand } from './commands';
import type { SimulateDayOptions } from '../domain/simulateDay';

export interface GameStore {
  game: GameState;
  error?: string;
  initialize: (seed?: number) => void;
  nextDay: (options?: SimulateDayOptions) => void;
  toggleAutoRun: () => void;
  setAutoRunMs: (ms: number) => void;
  addGoal: (input: GoalInput) => boolean;
  archiveGoal: (goalId: string) => void;
  clearError: () => void;
  reset: (seed?: number) => void;
}

interface CreateGameStoreOptions {
  storage?: Storage;
  initialState?: GameState;
  seed?: number;
}

const autoRunMsSchema = z.number().int().min(200).max(5000);

function parseGoalInput(input: GoalInput): GoalInput | null {
  const parsed = goalInputSchema.safeParse(input);
  if (!parsed.success) {
    return null;
  }

  return parsed.data;
}

export function createGameStore(options: CreateGameStoreOptions = {}) {
  const storage = options.storage;
  const hydrated = loadGameState(storage);
  const initialState = options.initialState ?? hydrated ?? initGameState({ seed: options.seed });

  return create<GameStore>()(
    immer((set, get) => {
      const persist = () => {
        saveGameState(get().game, storage);
      };

      return {
        game: initialState,
        error: undefined,
        initialize: (seed) => {
          const restored = loadGameState(storage) ?? initGameState({ seed });
          set((draft) => {
            draft.game = restored;
            draft.error = undefined;
          });
          persist();
        },
        nextDay: (simOptions) => {
          set((draft) => {
            draft.game = nextDayCommand(draft.game, simOptions);
            draft.error = undefined;
          });
          persist();
        },
        toggleAutoRun: () => {
          set((draft) => {
            draft.game.clock.autoRun = !draft.game.clock.autoRun;
            draft.error = undefined;
          });
          persist();
        },
        setAutoRunMs: (ms) => {
          const parsed = autoRunMsSchema.safeParse(ms);
          if (!parsed.success) {
            set((draft) => {
              draft.error = 'Auto-run interval must be between 200ms and 5000ms.';
            });
            return;
          }

          set((draft) => {
            draft.game.clock.autoRunMs = parsed.data;
            draft.error = undefined;
          });
          persist();
        },
        addGoal: (input) => {
          const parsed = parseGoalInput(input);
          if (!parsed) {
            set((draft) => {
              draft.error = 'Goal input is invalid.';
            });
            return false;
          }

          let success = true;
          set((draft) => {
            const result = addGoalCommand(draft.game, parsed);
            draft.game = result.state;
            draft.error = result.error;
            if (result.error) {
              success = false;
            }
          });

          if (success) {
            persist();
          }

          return success;
        },
        archiveGoal: (goalId) => {
          set((draft) => {
            draft.game = archiveGoalCommand(draft.game, goalId);
            draft.error = undefined;
          });
          persist();
        },
        clearError: () => {
          set((draft) => {
            draft.error = undefined;
          });
        },
        reset: (seed) => {
          const fresh = initGameState({ seed });
          set((draft) => {
            draft.game = {
              ...fresh,
              clock: {
                ...fresh.clock,
                autoRunMs: DEFAULT_AUTO_RUN_MS,
              },
            };
            draft.error = undefined;
          });
          clearStoredGameState(storage);
          persist();
        },
      };
    }),
  );
}

const browserStorage = typeof window !== 'undefined' ? window.localStorage : undefined;
export const useGameStore = createGameStore({ storage: browserStorage });

export function resetGlobalGameStore(seed?: number): void {
  useGameStore.getState().reset(seed);
}
