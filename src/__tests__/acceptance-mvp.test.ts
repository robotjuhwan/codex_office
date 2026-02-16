import { initGameState } from '../domain/initGameState';
import { simulateDay } from '../domain/simulateDay';
import { addGoalCommand } from '../store/commands';
import { createGameStore } from '../store/gameStore';

describe('MVP acceptance checks', () => {
  it('satisfies deterministic simulation and core product criteria', () => {
    const initial = initGameState({ seed: 2026 });

    // 1) fixed 5 roles with avatars
    expect(Object.keys(initial.agents)).toHaveLength(5);
    expect(Object.values(initial.agents).every((agent) => agent.avatar.length > 0)).toBe(true);

    // 2) next day progression and activity
    const day2 = simulateDay(initial);
    expect(day2.clock.day).toBe(2);

    // 3) at least 3 messages/day with sender/time
    const day2Messages = day2.messages.filter((message) => message.day === 2);
    expect(day2Messages.length).toBeGreaterThanOrEqual(3);
    expect(day2Messages.every((message) => message.sender.length > 0 && message.time.length > 0)).toBe(true);

    // 4) meetings created by schedule
    expect(day2.meetings.some((meeting) => meeting.type === 'DAILY_STANDUP')).toBe(true);
    expect(day2.github.issues.some((issue) => issue.assignee.length > 0)).toBe(true);
    expect(day2.github.commits.filter((commit) => commit.day === 2).length).toBeGreaterThan(0);

    let day7 = day2;
    for (let i = 0; i < 5; i += 1) {
      day7 = simulateDay(day7);
    }

    expect(day7.clock.day).toBe(7);
    expect(day7.meetings.some((meeting) => meeting.type === 'WEEKLY_REVIEW' && meeting.day === 7)).toBe(true);
    expect(day7.github.pullRequests.some((pr) => pr.status === 'MERGED')).toBe(true);

    // 5) investor can define up to 3 active goals
    const withGoal1 = addGoalCommand(day2, { metric: 'USERS', label: 'Users 300', targetValue: 300 });
    const withGoal2 = addGoalCommand(withGoal1.state, {
      metric: 'REVENUE',
      label: 'MRR 7000',
      targetValue: 7000,
    });
    const withGoal3 = addGoalCommand(withGoal2.state, {
      metric: 'RUNWAY',
      label: 'Runway 15',
      targetValue: 15,
    });
    const blockedGoal = addGoalCommand(withGoal3.state, {
      metric: 'USERS',
      label: 'Users 600',
      targetValue: 600,
    });

    expect(withGoal3.state.goals.filter((goal) => goal.active)).toHaveLength(3);
    expect(blockedGoal.error).toContain('Maximum 3 active goals');

    // 6) goal progress updates daily
    const goalProgressBefore = withGoal1.state.goals[0]?.progress ?? 0;
    const goalProgressAfter = simulateDay(withGoal1.state).goals[0]?.progress ?? 0;
    expect(goalProgressAfter).toBeGreaterThanOrEqual(goalProgressBefore);

    // 7) weekly scores for each role
    const weekOneScores = day7.weeklyScores.filter((score) => score.week === 1);
    expect(weekOneScores).toHaveLength(5);

    // 8) dashboard KPI data exists with history trend
    const latestMetric = day7.metricsHistory.at(-1);
    expect(latestMetric?.users).toBeTypeOf('number');
    expect(latestMetric?.mrr).toBeTypeOf('number');
    expect(latestMetric?.runway).toBeTypeOf('number');

    // 9) local storage restore
    const store = createGameStore({ storage: window.localStorage, initialState: day7 });
    store.getState().nextDay();
    const restored = createGameStore({ storage: window.localStorage });
    expect(restored.getState().game.clock.day).toBe(8);

    // 10) fallback message on generator failures
    const fallbackState = simulateDay(initial, {
      messageGenerator: () => {
        throw new Error('generator failed');
      },
    });
    expect(fallbackState.messages.every((message) => message.text.includes('fallback'))).toBe(true);
  });
});
