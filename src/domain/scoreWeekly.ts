import type { GameState, Role, WeeklyScore } from './types';
import { ROLES } from './types';
import { clamp } from './math';

function averageGoalProgress(state: GameState): number {
  if (state.goals.length === 0) {
    return 60;
  }

  const total = state.goals.reduce((sum, goal) => sum + goal.progress, 0);
  return total / state.goals.length;
}

function roleScore(state: GameState, role: Role, week: number): WeeklyScore {
  const agent = state.agents[role];
  const expectedWeeklyOutput = agent.baseOutput * 7 * 0.8;

  const output = clamp(Math.round((agent.weeklyOutput / expectedWeeklyOutput) * 100), 0, 100);
  const communication = clamp(Math.round(agent.communication * 100), 0, 100);
  const morale = clamp(Math.round(agent.morale * 100), 0, 100);
  const goalContribution = clamp(Math.round(averageGoalProgress(state)), 0, 100);

  const score = clamp(
    Math.round(output * 0.45 + goalContribution * 0.25 + communication * 0.15 + morale * 0.15),
    0,
    100,
  );

  return {
    week,
    role,
    score,
    output,
    goalContribution,
    communication,
    morale,
  };
}

export function scoreWeekly(state: GameState, week: number): WeeklyScore[] {
  return ROLES.map((role) => roleScore(state, role, week));
}
