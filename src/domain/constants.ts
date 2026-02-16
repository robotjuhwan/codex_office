import type { GoalMetric, Role, StartupState, WorkflowLane } from './types';

export const SCHEMA_VERSION = 2;
export const DEFAULT_SEED = 2026;
export const DEFAULT_CREATED_AT = '2026-01-01T09:00:00.000Z';
export const DEFAULT_AUTO_RUN_MS = 750;

export const MAX_ACTIVE_GOALS = 3;
export const METRIC_HISTORY_LIMIT = 84;
export const FEED_RETENTION_LIMIT = 120;
export const GITHUB_ACTIVITY_RETENTION_LIMIT = 180;
export const GITHUB_NEW_ISSUES_PER_DAY = 2;

export const GOAL_METRIC_LABELS: Record<GoalMetric, string> = {
  USERS: 'Users',
  REVENUE: 'MRR',
  RUNWAY: 'Runway',
};

export const WORKFLOW_LANE_LABELS: Record<WorkflowLane, string> = {
  TODO: 'Todo',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};

export const ROLE_PROFILES: Record<
  Role,
  {
    name: string;
    avatar: string;
    baseOutput: number;
    morale: number;
    energy: number;
    focus: number;
    communication: number;
  }
> = {
  CEO: {
    name: 'CEO',
    avatar: '🧑‍💼',
    baseOutput: 10,
    morale: 0.86,
    energy: 0.83,
    focus: 0.82,
    communication: 0.95,
  },
  CTO: {
    name: 'CTO',
    avatar: '🧠',
    baseOutput: 11,
    morale: 0.82,
    energy: 0.8,
    focus: 0.88,
    communication: 0.86,
  },
  COFOUNDER: {
    name: 'Co-Founder',
    avatar: '🤝',
    baseOutput: 9,
    morale: 0.84,
    energy: 0.82,
    focus: 0.8,
    communication: 0.9,
  },
  ENGINEER: {
    name: 'Engineer',
    avatar: '🛠️',
    baseOutput: 13,
    morale: 0.8,
    energy: 0.78,
    focus: 0.9,
    communication: 0.76,
  },
  CODER: {
    name: 'Coder',
    avatar: '💻',
    baseOutput: 12,
    morale: 0.79,
    energy: 0.8,
    focus: 0.87,
    communication: 0.72,
  },
};

export const STARTUP_BASELINE: StartupState = {
  users: 120,
  mrr: 4200,
  burnRate: 30000,
  cash: 360000,
  runway: 12,
  churn: 2,
};

export const SIMULATION = {
  dailyStandupPenalty: 0.06,
  weeklyReviewPenalty: 0.08,
  userGrowthPerEffort: 0.85,
  dailyChurnRate: 0.012,
  arpuPerUser: 28,
  mrrPerEffort: 4.2,
  baseBurnRate: 30000,
  minBurnRate: 18000,
  burnEfficiencyFactor: 35,
  energyDrainPerDay: 0.03,
  mondayRecoveryBoost: 0.07,
  moraleWeeklyReviewPenalty: 0.02,
  moraleDailyBoost: 0.01,
} as const;

export const MESSAGE_LIBRARY: Record<Role, string[]> = {
  CEO: [
    'Investor update sent. Team focus is on conversion improvements.',
    'Prioritizing user growth experiments while preserving runway.',
    'Aligned everyone on today\'s top objective and blockers.',
  ],
  CTO: [
    'Architecture review complete. We can ship safely with current scope.',
    'Tech debt kept under control while feature velocity stays steady.',
    'Shipping cadence looks healthy after standup alignment.',
  ],
  COFOUNDER: [
    'Customer calls indicate retention is improving with onboarding tweaks.',
    'Partnership outreach is active and moving into follow-up.',
    'GTM work is synchronized with product milestones.',
  ],
  ENGINEER: [
    'Core implementation moved forward and testability improved.',
    'Resolved key blockers and raised confidence for delivery.',
    'Performance bottleneck reduced in today\'s sprint work.',
  ],
  CODER: [
    'Completed task batch and opened the next implementation slice.',
    'Refactor landed cleanly with deterministic behavior intact.',
    'Code quality stayed stable while shipping incremental improvements.',
  ],
};

export const WEEKDAY_NAMES: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};
