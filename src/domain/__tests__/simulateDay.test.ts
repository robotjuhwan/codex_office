import { initGameState } from '../initGameState';
import { simulateDay } from '../simulateDay';

describe('simulateDay', () => {
  it('is deterministic for identical seed and actions', () => {
    let left = initGameState({ seed: 77, createdAt: '2026-01-01T00:00:00.000Z' });
    let right = initGameState({ seed: 77, createdAt: '2026-01-01T00:00:00.000Z' });

    for (let i = 0; i < 10; i += 1) {
      left = simulateDay(left);
      right = simulateDay(right);
    }

    expect(left).toEqual(right);
  });

  it('advances day, creates standup, and emits deterministic GitHub collaboration artifacts', () => {
    const start = initGameState({ seed: 90 });
    const next = simulateDay(start);

    expect(next.clock.day).toBe(2);
    expect(next.meetings.some((meeting) => meeting.type === 'DAILY_STANDUP' && meeting.day === 2)).toBe(true);
    expect(next.messages.filter((message) => message.day === 2)).toHaveLength(3);
    expect(next.metricsHistory.at(-1)?.day).toBe(2);
    expect(next.github.issues.some((issue) => issue.assignee.length > 0)).toBe(true);
    expect(next.github.commits.filter((commit) => commit.day === 2).length).toBeGreaterThan(0);
    expect(next.github.issues.some((issue) => issue.lane === 'IN_PROGRESS')).toBe(true);
  });

  it('creates weekly review and scores on day 7', () => {
    let state = initGameState({ seed: 123 });

    for (let i = 0; i < 6; i += 1) {
      state = simulateDay(state);
    }

    expect(state.clock.day).toBe(7);
    expect(state.meetings.some((meeting) => meeting.type === 'WEEKLY_REVIEW' && meeting.day === 7)).toBe(true);

    const weekOneScores = state.weeklyScores.filter((score) => score.week === 1);
    expect(weekOneScores).toHaveLength(5);
    expect(weekOneScores.every((score) => score.score >= 0 && score.score <= 100)).toBe(true);
  });

  it('falls back to deterministic message when generator fails', () => {
    const start = initGameState({ seed: 999 });
    const next = simulateDay(start, {
      messageGenerator: () => {
        throw new Error('generation failed');
      },
    });

    const dayMessages = next.messages.filter((message) => message.day === 2);
    expect(dayMessages).toHaveLength(3);
    expect(dayMessages.every((message) => message.text.includes('fallback'))).toBe(true);
  });

  it('opens and merges pull requests through lane progression', () => {
    let state = initGameState({ seed: 2026 });

    state = simulateDay(state); // day 2
    state = simulateDay(state); // day 3

    expect(state.github.pullRequests.some((pr) => pr.status === 'OPEN')).toBe(true);

    state = simulateDay(state); // day 4
    expect(state.github.pullRequests.some((pr) => pr.status === 'MERGED')).toBe(true);
    expect(state.github.issues.some((issue) => issue.lane === 'DONE')).toBe(true);
  });

  it('keeps GitHub IDs unique and PR linkage consistent over long-horizon simulations', () => {
    let state = initGameState({ seed: 8080 });

    for (let i = 0; i < 130; i += 1) {
      state = simulateDay(state);
    }

    const issueIds = state.github.issues.map((issue) => issue.id);
    const pullRequestIds = state.github.pullRequests.map((pr) => pr.id);
    const commitIds = state.github.commits.map((commit) => commit.id);

    expect(new Set(issueIds).size).toBe(issueIds.length);
    expect(new Set(pullRequestIds).size).toBe(pullRequestIds.length);
    expect(new Set(commitIds).size).toBe(commitIds.length);

    const issueById = new Map(state.github.issues.map((issue) => [issue.id, issue]));
    for (const pr of state.github.pullRequests) {
      const linkedIssue = issueById.get(pr.issueId);
      expect(linkedIssue).toBeDefined();
      expect(pr.title).toBe(`feat: ${linkedIssue?.title.toLowerCase()}`);
    }
  });

  it('uses a safe timestamp fallback when persisted createdAt is invalid', () => {
    const invalidCreatedAt = initGameState({ seed: 314, createdAt: 'not-a-date' });

    expect(() => simulateDay(invalidCreatedAt)).not.toThrow();
    const next = simulateDay(invalidCreatedAt);

    expect(Number.isNaN(Date.parse(next.meta.lastSavedAt))).toBe(false);
    expect(next.messages.every((message) => Number.isNaN(Date.parse(message.time)) === false)).toBe(true);
  });
});
