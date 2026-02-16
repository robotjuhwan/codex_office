import { DEFAULT_AUTO_RUN_MS, SCHEMA_VERSION } from '../../../domain/constants';
import { initGameState } from '../../../domain/initGameState';
import { migrateSnapshot } from '../migrations';

describe('migrateSnapshot', () => {
  it('hydrates v1 snapshots missing github and autoRunMs', () => {
    const baseline = initGameState({ seed: 4242 });
    const legacyState = structuredClone(baseline) as unknown as Record<string, unknown>;

    const legacyClock = legacyState.clock as { autoRunMs?: number };
    delete legacyClock.autoRunMs;
    delete (legacyState as { github?: unknown }).github;

    const legacyMeta = legacyState.meta as { schemaVersion?: number };
    legacyMeta.schemaVersion = 1;

    const migrated = migrateSnapshot({
      schemaVersion: 1,
      state: legacyState,
    });

    expect(migrated).not.toBeNull();
    expect(migrated?.meta.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated?.clock.autoRunMs).toBe(DEFAULT_AUTO_RUN_MS);
    expect(migrated?.github.issues.length).toBeGreaterThan(0);
    expect(migrated?.github.nextIssueNumber).toBeGreaterThan(0);
    expect(migrated?.github.nextPullRequestNumber).toBe(1);
    expect(migrated?.github.nextCommitNumber).toBe(1);
  });
});
