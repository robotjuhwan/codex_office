import { z } from 'zod';
import { GOAL_METRICS, MEETING_TYPES, PULL_REQUEST_STATUSES, ROLES, WORKFLOW_LANES } from './types';

const dayOfWeekSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);

export const roleSchema = z.enum(ROLES);
export const goalMetricSchema = z.enum(GOAL_METRICS);
export const meetingTypeSchema = z.enum(MEETING_TYPES);
const workflowLaneSchema = z.enum(WORKFLOW_LANES);
const pullRequestStatusSchema = z.enum(PULL_REQUEST_STATUSES);

const agentStateSchema = z.object({
  role: roleSchema,
  name: z.string(),
  avatar: z.string(),
  morale: z.number(),
  energy: z.number(),
  focus: z.number(),
  communication: z.number(),
  baseOutput: z.number(),
  weeklyOutput: z.number(),
});

const startupSchema = z.object({
  users: z.number(),
  mrr: z.number(),
  burnRate: z.number(),
  cash: z.number(),
  runway: z.number(),
  churn: z.number(),
});

const goalSchema = z.object({
  id: z.string(),
  metric: goalMetricSchema,
  label: z.string(),
  targetValue: z.number(),
  startValue: z.number(),
  progress: z.number(),
  active: z.boolean(),
  createdDay: z.number().int(),
  completedDay: z.number().int().optional(),
});

const meetingSchema = z.object({
  id: z.string(),
  type: meetingTypeSchema,
  day: z.number().int(),
  week: z.number().int(),
  dayOfWeek: dayOfWeekSchema,
  participantRoles: z.array(roleSchema),
  summary: z.string(),
});

const messageSchema = z.object({
  id: z.string(),
  day: z.number().int(),
  week: z.number().int(),
  dayOfWeek: dayOfWeekSchema,
  sender: z.union([roleSchema, z.literal('SYSTEM')]),
  time: z.string(),
  text: z.string(),
});

const weeklyScoreSchema = z.object({
  week: z.number().int(),
  role: roleSchema,
  score: z.number(),
  output: z.number(),
  goalContribution: z.number(),
  communication: z.number(),
  morale: z.number(),
});

const metricPointSchema = z.object({
  day: z.number().int(),
  users: z.number(),
  mrr: z.number(),
  runway: z.number(),
});

const githubIssueSchema = z.object({
  id: z.string(),
  title: z.string(),
  assignee: roleSchema,
  dayCreated: z.number().int(),
  weekCreated: z.number().int(),
  lane: workflowLaneSchema,
  closedDay: z.number().int().optional(),
});

const githubPullRequestSchema = z.object({
  id: z.string(),
  issueId: z.string(),
  title: z.string(),
  author: roleSchema,
  reviewer: roleSchema,
  status: pullRequestStatusSchema,
  openedDay: z.number().int(),
  mergedDay: z.number().int().optional(),
});

const githubCommitSchema = z.object({
  id: z.string(),
  day: z.number().int(),
  week: z.number().int(),
  role: roleSchema,
  issueId: z.string(),
  message: z.string(),
});

export const gameStateSchema = z.object({
  meta: z.object({
    schemaVersion: z.number().int(),
    createdAt: z.string(),
    lastSavedAt: z.string(),
    seed: z.number().int(),
    rngState: z.number().int(),
  }),
  clock: z.object({
    day: z.number().int().min(1),
    week: z.number().int().min(1),
    dayOfWeek: dayOfWeekSchema,
    autoRun: z.boolean(),
    autoRunMs: z.number().int().min(100),
  }),
  startup: startupSchema,
  agents: z.object({
    CEO: agentStateSchema,
    CTO: agentStateSchema,
    COFOUNDER: agentStateSchema,
    ENGINEER: agentStateSchema,
    CODER: agentStateSchema,
  }),
  goals: z.array(goalSchema),
  meetings: z.array(meetingSchema),
  messages: z.array(messageSchema),
  weeklyScores: z.array(weeklyScoreSchema),
  metricsHistory: z.array(metricPointSchema),
  github: z.object({
    issues: z.array(githubIssueSchema),
    pullRequests: z.array(githubPullRequestSchema),
    commits: z.array(githubCommitSchema),
    nextIssueNumber: z.number().int().min(1).optional(),
    nextPullRequestNumber: z.number().int().min(1).optional(),
    nextCommitNumber: z.number().int().min(1).optional(),
  }),
});

export const goalInputSchema = z.object({
  metric: goalMetricSchema,
  label: z.string().trim().min(1).max(80),
  targetValue: z.number().positive(),
});

export const snapshotEnvelopeSchema = z.object({
  schemaVersion: z.number().int(),
  state: z.unknown(),
});

export type GoalInput = z.infer<typeof goalInputSchema>;
