import { GOAL_METRIC_LABELS, MAX_ACTIVE_GOALS } from '../domain/constants';
import { simulateDay, type SimulateDayOptions } from '../domain/simulateDay';
import type { GameState } from '../domain/types';
import type { GoalInput } from '../domain/schema';

interface CommandResult {
  state: GameState;
  error?: string;
}

function metricValue(state: GameState, metric: GoalInput['metric']): number {
  switch (metric) {
    case 'USERS':
      return state.startup.users;
    case 'REVENUE':
      return state.startup.mrr;
    case 'RUNWAY':
      return state.startup.runway;
  }
}

export function nextDayCommand(state: GameState, options?: SimulateDayOptions): GameState {
  return simulateDay(state, options);
}

export function addGoalCommand(state: GameState, input: GoalInput): CommandResult {
  const activeGoalCount = state.goals.filter((goal) => goal.active).length;
  if (activeGoalCount >= MAX_ACTIVE_GOALS) {
    return {
      state,
      error: 'Maximum 3 active goals are allowed.',
    };
  }

  const baseline = metricValue(state, input.metric);
  if (input.targetValue <= baseline) {
    return {
      state,
      error: `Target must be greater than current ${GOAL_METRIC_LABELS[input.metric]} (${baseline.toFixed(1)}).`,
    };
  }

  const id = `goal-${state.clock.day}-${state.goals.length + 1}`;
  const label = input.label.trim() || `Grow ${GOAL_METRIC_LABELS[input.metric]}`;

  return {
    state: {
      ...state,
      goals: [
        {
          id,
          metric: input.metric,
          label,
          targetValue: input.targetValue,
          startValue: baseline,
          progress: 0,
          active: true,
          createdDay: state.clock.day,
        },
        ...state.goals,
      ],
    },
  };
}

export function archiveGoalCommand(state: GameState, goalId: string): GameState {
  return {
    ...state,
    goals: state.goals.map((goal) => {
      if (goal.id !== goalId) {
        return goal;
      }

      return {
        ...goal,
        active: false,
      };
    }),
  };
}
