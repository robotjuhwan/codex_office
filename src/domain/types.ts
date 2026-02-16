export const ROLES = ['CEO', 'CTO', 'COFOUNDER', 'ENGINEER', 'CODER'] as const;
export const GOAL_METRICS = ['USERS', 'REVENUE', 'RUNWAY'] as const;
export const MEETING_TYPES = ['DAILY_STANDUP', 'WEEKLY_REVIEW'] as const;
export const WORKFLOW_LANES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
export const PULL_REQUEST_STATUSES = ['OPEN', 'MERGED'] as const;

export type Role = (typeof ROLES)[number];
export type GoalMetric = (typeof GOAL_METRICS)[number];
export type MeetingType = (typeof MEETING_TYPES)[number];
export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type WorkflowLane = (typeof WORKFLOW_LANES)[number];
export type PullRequestStatus = (typeof PULL_REQUEST_STATUSES)[number];

export interface AgentState {
  role: Role;
  name: string;
  avatar: string;
  morale: number;
  energy: number;
  focus: number;
  communication: number;
  baseOutput: number;
  weeklyOutput: number;
}

export interface StartupState {
  users: number;
  mrr: number;
  burnRate: number;
  cash: number;
  runway: number;
  churn: number;
}

export interface Goal {
  id: string;
  metric: GoalMetric;
  label: string;
  targetValue: number;
  startValue: number;
  progress: number;
  active: boolean;
  createdDay: number;
  completedDay?: number;
}

export interface Meeting {
  id: string;
  type: MeetingType;
  day: number;
  week: number;
  dayOfWeek: DayOfWeek;
  participantRoles: Role[];
  summary: string;
}

export type MessageSender = Role | 'SYSTEM';

export interface Message {
  id: string;
  day: number;
  week: number;
  dayOfWeek: DayOfWeek;
  sender: MessageSender;
  time: string;
  text: string;
}

export interface WeeklyScore {
  week: number;
  role: Role;
  score: number;
  output: number;
  goalContribution: number;
  communication: number;
  morale: number;
}

export interface MetricPoint {
  day: number;
  users: number;
  mrr: number;
  runway: number;
}

export interface GithubIssue {
  id: string;
  title: string;
  assignee: Role;
  dayCreated: number;
  weekCreated: number;
  lane: WorkflowLane;
  closedDay?: number;
}

export interface GithubPullRequest {
  id: string;
  issueId: string;
  title: string;
  author: Role;
  reviewer: Role;
  status: PullRequestStatus;
  openedDay: number;
  mergedDay?: number;
}

export interface GithubCommit {
  id: string;
  day: number;
  week: number;
  role: Role;
  issueId: string;
  message: string;
}

export interface GithubCollaborationState {
  issues: GithubIssue[];
  pullRequests: GithubPullRequest[];
  commits: GithubCommit[];
  nextIssueNumber?: number;
  nextPullRequestNumber?: number;
  nextCommitNumber?: number;
}

export interface GameState {
  meta: {
    schemaVersion: number;
    createdAt: string;
    lastSavedAt: string;
    seed: number;
    rngState: number;
  };
  clock: {
    day: number;
    week: number;
    dayOfWeek: DayOfWeek;
    autoRun: boolean;
    autoRunMs: number;
  };
  startup: StartupState;
  agents: Record<Role, AgentState>;
  goals: Goal[];
  meetings: Meeting[];
  messages: Message[];
  weeklyScores: WeeklyScore[];
  metricsHistory: MetricPoint[];
  github: GithubCollaborationState;
}

export interface MessageContext {
  role: Role;
  day: number;
  week: number;
  dayOfWeek: DayOfWeek;
  effort: number;
  deltaUsers: number;
  deltaMrr: number;
  deltaRunway: number;
  agent: AgentState;
}

export type MessageGenerator = (context: MessageContext) => string;
