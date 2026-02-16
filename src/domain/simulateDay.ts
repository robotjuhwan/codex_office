import { getFallbackMessage } from '../adapters/text/fallbackMessage';
import {
  DEFAULT_CREATED_AT,
  FEED_RETENTION_LIMIT,
  GITHUB_ACTIVITY_RETENTION_LIMIT,
  GITHUB_NEW_ISSUES_PER_DAY,
  MESSAGE_LIBRARY,
  METRIC_HISTORY_LIMIT,
  SIMULATION,
  WEEKDAY_NAMES,
} from './constants';
import { clamp, roundTo } from './math';
import { nextChoice, nextInt } from './rng';
import { scoreWeekly } from './scoreWeekly';
import {
  ROLES,
  type DayOfWeek,
  type GameState,
  type GithubIssue,
  type Message,
  type MessageGenerator,
  type Role,
  type WorkflowLane,
} from './types';

export interface SimulateDayOptions {
  messageGenerator?: MessageGenerator;
}

interface AgentEffortResult {
  role: Role;
  effort: number;
}

interface GithubSimulationResult {
  github: GameState['github'];
  nextRngState: number;
}

interface GithubIdSequence {
  nextIssueNumber: number;
  nextPullRequestNumber: number;
  nextCommitNumber: number;
}

const GITHUB_ISSUE_LIBRARY = [
  'Ship onboarding checklist',
  'Refine activation analytics',
  'Improve subscription conversion',
  'Harden release workflow',
  'Polish mobile responsiveness',
  'Reduce support triage time',
] as const;

const GITHUB_COMMIT_LIBRARY = [
  'feat: progress workflow implementation',
  'refactor: simplify task handoff path',
  'test: add deterministic regression coverage',
  'chore: sync lane metadata',
  'fix: resolve review feedback',
] as const;

const FALLBACK_CREATED_AT_MS = Date.parse(DEFAULT_CREATED_AT);
const COMMIT_DAY_MULTIPLIER = 100;

function nextClock(game: GameState): GameState['clock'] {
  const nextDay = game.clock.day + 1;
  const nextDayOfWeek = ((game.clock.dayOfWeek % 7) + 1) as DayOfWeek;

  return {
    ...game.clock,
    day: nextDay,
    dayOfWeek: nextDayOfWeek,
    week: game.clock.dayOfWeek === 7 ? game.clock.week + 1 : game.clock.week,
  };
}

function goalMetricValue(state: GameState, metric: 'USERS' | 'REVENUE' | 'RUNWAY'): number {
  switch (metric) {
    case 'USERS':
      return state.startup.users;
    case 'REVENUE':
      return state.startup.mrr;
    case 'RUNWAY':
      return state.startup.runway;
  }
}

function calculateGoalProgress(startValue: number, targetValue: number, currentValue: number): number {
  if (targetValue === startValue) {
    return currentValue >= targetValue ? 100 : 0;
  }

  const totalDelta = targetValue - startValue;
  const currentDelta = currentValue - startValue;
  return clamp((currentDelta / totalDelta) * 100, 0, 100);
}

function safeBaseTimestampMs(createdAt: string): number {
  const parsed = Date.parse(createdAt);
  if (Number.isFinite(parsed)) {
    return parsed;
  }

  if (Number.isFinite(FALLBACK_CREATED_AT_MS)) {
    return FALLBACK_CREATED_AT_MS;
  }

  return 0;
}

function createMessageTimestamp(createdAt: string, day: number, slot: number): string {
  const baseMs = safeBaseTimestampMs(createdAt);
  const dayMs = (day - 1) * 24 * 60 * 60 * 1000;
  const hourMs = (9 + slot * 2) * 60 * 60 * 1000;
  return new Date(baseMs + dayMs + hourMs).toISOString();
}

function standupSummary(day: number, usersDelta: number, mrrDelta: number): string {
  return `Standup day ${day}: users ${usersDelta >= 0 ? '+' : ''}${usersDelta}, MRR ${mrrDelta >= 0 ? '+' : ''}${mrrDelta}.`;
}

function weeklyReviewSummary(week: number, scores: ReturnType<typeof scoreWeekly>): string {
  const top = [...scores].sort((a, b) => b.score - a.score)[0];
  return `Week ${week} review: top contributor ${top.role} with score ${top.score}.`;
}

function defaultMessageForRole(
  role: Role,
  state: GameState,
  effort: number,
  deltaUsers: number,
  deltaMrr: number,
  deltaRunway: number,
): { text: string; nextRngState: number } {
  const templatePick = nextChoice(state.meta.rngState, MESSAGE_LIBRARY[role]);
  const trend =
    deltaUsers > 0
      ? `Users +${deltaUsers}`
      : deltaUsers < 0
        ? `Users ${deltaUsers}`
        : 'Users flat';
  const mrrText = deltaMrr >= 0 ? `MRR +${deltaMrr}` : `MRR ${deltaMrr}`;
  const runwayText = deltaRunway >= 0 ? `Runway +${deltaRunway.toFixed(1)}m` : `Runway ${deltaRunway.toFixed(1)}m`;

  return {
    text: `${templatePick.value} (${trend}, ${mrrText}, ${runwayText}, effort ${effort.toFixed(1)}).`,
    nextRngState: templatePick.nextState,
  };
}

function createDailyMessages(
  state: GameState,
  clock: GameState['clock'],
  efforts: AgentEffortResult[],
  deltas: { users: number; mrr: number; runway: number },
  messageGenerator?: MessageGenerator,
): { messages: Message[]; nextRngState: number } {
  const senders: Role[] = clock.dayOfWeek === 7 ? ['CEO', 'CTO', 'ENGINEER', 'CODER'] : ['CEO', 'CTO', 'ENGINEER'];

  let rngState = state.meta.rngState;
  const messages = senders.map((role, index) => {
    const effort = efforts.find((entry) => entry.role === role)?.effort ?? 0;
    let text: string;

    try {
      if (messageGenerator) {
        text = messageGenerator({
          role,
          day: clock.day,
          week: clock.week,
          dayOfWeek: clock.dayOfWeek,
          effort,
          deltaUsers: deltas.users,
          deltaMrr: deltas.mrr,
          deltaRunway: deltas.runway,
          agent: state.agents[role],
        });
      } else {
        const generated = defaultMessageForRole(role, { ...state, meta: { ...state.meta, rngState } }, effort, deltas.users, deltas.mrr, deltas.runway);
        text = generated.text;
        rngState = generated.nextRngState;
      }
    } catch {
      text = getFallbackMessage(role, clock.day);
    }

    if (!text.trim()) {
      text = getFallbackMessage(role, clock.day);
    }

    return {
      id: `message-${clock.day}-${index + 1}`,
      day: clock.day,
      week: clock.week,
      dayOfWeek: clock.dayOfWeek,
      sender: role,
      time: createMessageTimestamp(state.meta.createdAt, clock.day, index),
      text,
    } satisfies Message;
  });

  return {
    messages,
    nextRngState: rngState,
  };
}

function laneForIssue(currentDay: number, issue: GithubIssue): WorkflowLane {
  const age = Math.max(0, currentDay - issue.dayCreated);
  if (age <= 0) {
    return 'TODO';
  }
  if (age === 1) {
    return 'IN_PROGRESS';
  }
  if (age === 2) {
    return 'IN_REVIEW';
  }
  return 'DONE';
}

function reviewerForRole(role: Role): Role {
  const roleIndex = ROLES.indexOf(role);
  return ROLES[(roleIndex + 1) % ROLES.length];
}

function parseIssueSequence(id: string): number | null {
  const modern = /^issue-(\d+)$/.exec(id);
  if (modern) {
    return Number.parseInt(modern[1], 10);
  }

  const legacy = /^issue-\d+-(\d+)$/.exec(id);
  if (legacy) {
    return Number.parseInt(legacy[1], 10);
  }

  return null;
}

function parsePullRequestSequence(id: string): number | null {
  const modern = /^pr-(\d+)$/.exec(id);
  if (modern) {
    return Number.parseInt(modern[1], 10);
  }

  const legacy = /^pr-issue-(?:\d+-)?(\d+)$/.exec(id);
  if (legacy) {
    return Number.parseInt(legacy[1], 10);
  }

  return null;
}

function parseCommitSequence(id: string): number | null {
  const modern = /^commit-(\d+)$/.exec(id);
  if (modern) {
    return Number.parseInt(modern[1], 10);
  }

  const legacy = /^commit-(\d+)-(\d+)$/.exec(id);
  if (legacy) {
    const day = Number.parseInt(legacy[1], 10);
    const slot = Number.parseInt(legacy[2], 10);
    return day * COMMIT_DAY_MULTIPLIER + slot;
  }

  return null;
}

function maxSequence(ids: string[], parser: (id: string) => number | null): number {
  let max = 0;
  for (const id of ids) {
    const parsed = parser(id);
    if (!parsed || !Number.isInteger(parsed) || parsed <= 0) {
      continue;
    }

    max = Math.max(max, parsed);
  }

  return max;
}

function normalizeNextSequence(value: number | undefined, fallback: number): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return Math.max(value, fallback);
  }

  return fallback;
}

function resolveGithubIdSequence(github: GameState['github']): GithubIdSequence {
  const issueIds = [
    ...github.issues.map((issue) => issue.id),
    ...github.pullRequests.map((pr) => pr.issueId),
  ];
  const highestIssueSequence = maxSequence(issueIds, parseIssueSequence);
  const highestPullRequestSequence = maxSequence(
    github.pullRequests.map((pr) => pr.id),
    parsePullRequestSequence,
  );
  const highestCommitSequence = maxSequence(
    github.commits.map((commit) => commit.id),
    parseCommitSequence,
  );

  return {
    nextIssueNumber: normalizeNextSequence(github.nextIssueNumber, highestIssueSequence + 1),
    nextPullRequestNumber: normalizeNextSequence(github.nextPullRequestNumber, highestPullRequestSequence + 1),
    nextCommitNumber: normalizeNextSequence(github.nextCommitNumber, highestCommitSequence + 1),
  };
}

function simulateGithubCollaboration(
  state: GameState,
  clock: GameState['clock'],
  incomingRngState: number,
): GithubSimulationResult {
  let rngState = incomingRngState;
  const idSequence = resolveGithubIdSequence(state.github);
  let nextIssueNumber = idSequence.nextIssueNumber;
  let nextPullRequestNumber = idSequence.nextPullRequestNumber;
  let nextCommitNumber = idSequence.nextCommitNumber;

  const dailyIssues: GithubIssue[] = [];
  for (let i = 0; i < GITHUB_NEW_ISSUES_PER_DAY; i += 1) {
    const assigneePick = nextChoice(rngState, ROLES);
    rngState = assigneePick.nextState;
    const titlePick = nextChoice(rngState, GITHUB_ISSUE_LIBRARY);
    rngState = titlePick.nextState;

    const issueNumber = nextIssueNumber;
    nextIssueNumber += 1;
    dailyIssues.push({
      id: `issue-${issueNumber}`,
      title: titlePick.value,
      assignee: assigneePick.value,
      dayCreated: clock.day,
      weekCreated: clock.week,
      lane: 'TODO',
    });
  }

  const progressedIssues = [...state.github.issues, ...dailyIssues]
    .map((issue) => {
      const lane = laneForIssue(clock.day, issue);
      return {
        ...issue,
        lane,
        closedDay: lane === 'DONE' ? issue.closedDay ?? clock.day : undefined,
      };
    })
    .slice(-GITHUB_ACTIVITY_RETENTION_LIMIT);
  const retainedIssueIds = new Set(progressedIssues.map((issue) => issue.id));

  const pullRequestByIssue = new Map(state.github.pullRequests.map((pr) => [pr.issueId, pr]));
  for (const issue of progressedIssues) {
    if (issue.lane !== 'IN_REVIEW' && issue.lane !== 'DONE') {
      continue;
    }

    const existing = pullRequestByIssue.get(issue.id);
    if (!existing) {
      const openedDay = issue.lane === 'DONE' ? Math.max(issue.dayCreated + 2, clock.day - 1) : clock.day;
      const pullRequestNumber = nextPullRequestNumber;
      nextPullRequestNumber += 1;
      pullRequestByIssue.set(issue.id, {
        id: `pr-${pullRequestNumber}`,
        issueId: issue.id,
        title: `feat: ${issue.title.toLowerCase()}`,
        author: issue.assignee,
        reviewer: reviewerForRole(issue.assignee),
        status: issue.lane === 'DONE' ? 'MERGED' : 'OPEN',
        openedDay,
        mergedDay: issue.lane === 'DONE' ? clock.day : undefined,
      });
      continue;
    }

    if (issue.lane === 'DONE' && existing.status === 'OPEN') {
      pullRequestByIssue.set(issue.id, {
        ...existing,
        status: 'MERGED',
        mergedDay: clock.day,
      });
    }
  }

  const pullRequests = [...pullRequestByIssue.values()]
    .filter((pr) => retainedIssueIds.has(pr.issueId))
    .sort((left, right) => left.openedDay - right.openedDay || left.id.localeCompare(right.id))
    .slice(-GITHUB_ACTIVITY_RETENTION_LIMIT);

  const commitsToday = progressedIssues
    .filter((issue) => issue.lane !== 'DONE')
    .map((issue) => {
      const commitTemplate = nextChoice(rngState, GITHUB_COMMIT_LIBRARY);
      rngState = commitTemplate.nextState;
      const commitNumber = nextCommitNumber;
      nextCommitNumber += 1;

      return {
        id: `commit-${commitNumber}`,
        day: clock.day,
        week: clock.week,
        role: issue.assignee,
        issueId: issue.id,
        message: `${commitTemplate.value} (#${issue.id})`,
      };
    });

  const commits = [...state.github.commits, ...commitsToday]
    .filter((commit) => retainedIssueIds.has(commit.issueId))
    .slice(-GITHUB_ACTIVITY_RETENTION_LIMIT);

  return {
    github: {
      issues: progressedIssues,
      pullRequests,
      commits,
      nextIssueNumber,
      nextPullRequestNumber,
      nextCommitNumber,
    },
    nextRngState: rngState,
  };
}

export function simulateDay(state: GameState, options: SimulateDayOptions = {}): GameState {
  const clock = nextClock(state);
  const meetingPenalty =
    SIMULATION.dailyStandupPenalty + (clock.dayOfWeek === 7 ? SIMULATION.weeklyReviewPenalty : 0);

  let rngState = state.meta.rngState;
  const effortResults: AgentEffortResult[] = [];

  const updatedAgents: GameState['agents'] = {
    CEO: state.agents.CEO,
    CTO: state.agents.CTO,
    COFOUNDER: state.agents.COFOUNDER,
    ENGINEER: state.agents.ENGINEER,
    CODER: state.agents.CODER,
  };

  for (const role of ROLES) {
    const agent = state.agents[role];

    const energyNoise = nextInt(rngState, -2, 2);
    rngState = energyNoise.nextState;
    const moraleNoise = nextInt(rngState, -2, 2);
    rngState = moraleNoise.nextState;
    const focusNoise = nextInt(rngState, -2, 2);
    rngState = focusNoise.nextState;
    const communicationNoise = nextInt(rngState, -1, 1);
    rngState = communicationNoise.nextState;

    const energy = clamp(
      agent.energy - SIMULATION.energyDrainPerDay + energyNoise.value / 100 + (clock.dayOfWeek === 1 ? SIMULATION.mondayRecoveryBoost : 0),
      0.35,
      1,
    );
    const morale = clamp(
      agent.morale + moraleNoise.value / 100 + (clock.dayOfWeek === 7 ? -SIMULATION.moraleWeeklyReviewPenalty : SIMULATION.moraleDailyBoost),
      0.35,
      1,
    );
    const focus = clamp(agent.focus + focusNoise.value / 100, 0.45, 1);
    const communication = clamp(agent.communication + communicationNoise.value / 100, 0.45, 1);

    const effort = agent.baseOutput * morale * energy * focus * (1 - meetingPenalty);

    effortResults.push({ role, effort });

    updatedAgents[role] = {
      ...agent,
      morale,
      energy,
      focus,
      communication,
      weeklyOutput: agent.weeklyOutput + effort,
    };
  }

  const totalEffort = effortResults.reduce((sum, entry) => sum + entry.effort, 0);

  const growthNoise = nextInt(rngState, -4, 6);
  rngState = growthNoise.nextState;
  const churnNoise = nextInt(rngState, -1, 2);
  rngState = churnNoise.nextState;
  const mrrNoise = nextInt(rngState, -180, 260);
  rngState = mrrNoise.nextState;

  const usersGained = Math.max(0, Math.round(totalEffort * SIMULATION.userGrowthPerEffort + growthNoise.value));
  const churn = Math.max(0, Math.round(state.startup.users * SIMULATION.dailyChurnRate + churnNoise.value));
  const nextUsers = Math.max(0, state.startup.users + usersGained - churn);

  const usersDelta = nextUsers - state.startup.users;
  const mrrDelta = Math.round(usersDelta * SIMULATION.arpuPerUser + totalEffort * SIMULATION.mrrPerEffort + mrrNoise.value);
  const nextMrr = Math.max(0, state.startup.mrr + mrrDelta);

  const nextBurnRate = Math.max(
    SIMULATION.minBurnRate,
    Math.round(SIMULATION.baseBurnRate - totalEffort * SIMULATION.burnEfficiencyFactor),
  );
  const nextCash = Math.max(0, state.startup.cash + nextMrr - nextBurnRate);
  const nextRunway = roundTo(nextCash / nextBurnRate, 1);
  const runwayDelta = roundTo(nextRunway - state.startup.runway, 1);

  const startup = {
    users: nextUsers,
    mrr: nextMrr,
    burnRate: nextBurnRate,
    cash: nextCash,
    runway: nextRunway,
    churn,
  };

  const withStartupState: GameState = {
    ...state,
    clock,
    startup,
    agents: updatedAgents,
  };

  const goals = state.goals.map((goal) => {
    if (!goal.active) {
      return goal;
    }

    const metricValue = goalMetricValue(withStartupState, goal.metric);
    const progress = calculateGoalProgress(goal.startValue, goal.targetValue, metricValue);
    const completed = progress >= 100;

    return {
      ...goal,
      progress,
      active: !completed,
      completedDay: completed ? clock.day : undefined,
    };
  });

  const standupMeeting = {
    id: `meeting-${clock.day}-standup`,
    type: 'DAILY_STANDUP' as const,
    day: clock.day,
    week: clock.week,
    dayOfWeek: clock.dayOfWeek,
    participantRoles: [...ROLES],
    summary: `${WEEKDAY_NAMES[clock.dayOfWeek]} ${standupSummary(clock.day, usersDelta, mrrDelta)}`,
  };

  const meetings = [...state.meetings, standupMeeting];

  const createdMessages = createDailyMessages(
    { ...withStartupState, goals },
    clock,
    effortResults,
    { users: usersDelta, mrr: mrrDelta, runway: runwayDelta },
    options.messageGenerator,
  );
  rngState = createdMessages.nextRngState;

  const messages = [...state.messages, ...createdMessages.messages].slice(-FEED_RETENTION_LIMIT);

  let weeklyScores = state.weeklyScores;
  if (clock.dayOfWeek === 7) {
    const scoredState: GameState = {
      ...withStartupState,
      goals,
      meetings,
      messages,
      weeklyScores,
      metricsHistory: state.metricsHistory,
      github: state.github,
      meta: state.meta,
    };
    const scores = scoreWeekly(scoredState, clock.week);
    weeklyScores = [...state.weeklyScores, ...scores];
    meetings.push({
      id: `meeting-${clock.day}-weekly-review`,
      type: 'WEEKLY_REVIEW',
      day: clock.day,
      week: clock.week,
      dayOfWeek: clock.dayOfWeek,
      participantRoles: [...ROLES],
      summary: weeklyReviewSummary(clock.week, scores),
    });

    for (const role of ROLES) {
      updatedAgents[role] = {
        ...updatedAgents[role],
        weeklyOutput: 0,
      };
    }
  }

  const metricsHistory = [
    ...state.metricsHistory,
    {
      day: clock.day,
      users: startup.users,
      mrr: startup.mrr,
      runway: startup.runway,
    },
  ].slice(-METRIC_HISTORY_LIMIT);

  const githubState = simulateGithubCollaboration(state, clock, rngState);
  rngState = githubState.nextRngState;

  return {
    ...state,
    meta: {
      ...state.meta,
      rngState,
      lastSavedAt: createMessageTimestamp(state.meta.createdAt, clock.day, 0),
    },
    clock,
    startup,
    agents: updatedAgents,
    goals,
    meetings: meetings.slice(-FEED_RETENTION_LIMIT),
    messages,
    weeklyScores,
    metricsHistory,
    github: githubState.github,
  };
}
