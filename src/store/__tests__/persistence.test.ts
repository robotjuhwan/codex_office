import { createGameStore } from '../gameStore';
import { STORAGE_KEY } from '../../infrastructure/persistence/localStorageAdapter';

describe('game store persistence', () => {
  it('persists and restores full state from localStorage', () => {
    const store = createGameStore({ storage: window.localStorage, seed: 1234 });

    store.getState().nextDay();
    const addOne = store.getState().addGoal({
      metric: 'USERS',
      label: 'Reach 300 users',
      targetValue: 300,
    });

    expect(addOne).toBe(true);

    const persistedRaw = window.localStorage.getItem(STORAGE_KEY);
    expect(persistedRaw).toBeTruthy();

    const restored = createGameStore({ storage: window.localStorage });
    expect(restored.getState().game.clock.day).toBe(2);
    expect(restored.getState().game.goals).toHaveLength(1);
    expect(restored.getState().game.messages.length).toBeGreaterThanOrEqual(3);
    expect(restored.getState().game.github.issues.length).toBeGreaterThan(0);
  });

  it('blocks more than 3 active goals', () => {
    const store = createGameStore({ storage: window.localStorage, seed: 50 });

    expect(
      store.getState().addGoal({ metric: 'USERS', label: 'Users 1', targetValue: 250 }),
    ).toBe(true);
    expect(
      store.getState().addGoal({ metric: 'REVENUE', label: 'MRR 1', targetValue: 6000 }),
    ).toBe(true);
    expect(
      store.getState().addGoal({ metric: 'RUNWAY', label: 'Runway 1', targetValue: 15 }),
    ).toBe(true);

    const fourth = store
      .getState()
      .addGoal({ metric: 'USERS', label: 'Users 2', targetValue: 320 });

    expect(fourth).toBe(false);
    expect(store.getState().error).toContain('Maximum 3 active goals');
  });

  it('safely falls back to initial state on corrupted snapshot', () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken-json');

    const store = createGameStore({ storage: window.localStorage, seed: 404 });

    expect(store.getState().game.clock.day).toBe(1);
    expect(store.getState().game.agents.CEO.avatar).toBeTruthy();
  });
});
