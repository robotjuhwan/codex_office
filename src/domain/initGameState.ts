import {
  DEFAULT_AUTO_RUN_MS,
  DEFAULT_CREATED_AT,
  DEFAULT_SEED,
  ROLE_PROFILES,
  SCHEMA_VERSION,
  STARTUP_BASELINE,
} from './constants';
import { ROLES, type AgentState, type GameState, type GithubCollaborationState, type Role } from './types';

function createInitialAgents(): Record<Role, AgentState> {
  return {
    CEO: {
      role: 'CEO',
      name: ROLE_PROFILES.CEO.name,
      avatar: ROLE_PROFILES.CEO.avatar,
      morale: ROLE_PROFILES.CEO.morale,
      energy: ROLE_PROFILES.CEO.energy,
      focus: ROLE_PROFILES.CEO.focus,
      communication: ROLE_PROFILES.CEO.communication,
      baseOutput: ROLE_PROFILES.CEO.baseOutput,
      weeklyOutput: 0,
    },
    CTO: {
      role: 'CTO',
      name: ROLE_PROFILES.CTO.name,
      avatar: ROLE_PROFILES.CTO.avatar,
      morale: ROLE_PROFILES.CTO.morale,
      energy: ROLE_PROFILES.CTO.energy,
      focus: ROLE_PROFILES.CTO.focus,
      communication: ROLE_PROFILES.CTO.communication,
      baseOutput: ROLE_PROFILES.CTO.baseOutput,
      weeklyOutput: 0,
    },
    COFOUNDER: {
      role: 'COFOUNDER',
      name: ROLE_PROFILES.COFOUNDER.name,
      avatar: ROLE_PROFILES.COFOUNDER.avatar,
      morale: ROLE_PROFILES.COFOUNDER.morale,
      energy: ROLE_PROFILES.COFOUNDER.energy,
      focus: ROLE_PROFILES.COFOUNDER.focus,
      communication: ROLE_PROFILES.COFOUNDER.communication,
      baseOutput: ROLE_PROFILES.COFOUNDER.baseOutput,
      weeklyOutput: 0,
    },
    ENGINEER: {
      role: 'ENGINEER',
      name: ROLE_PROFILES.ENGINEER.name,
      avatar: ROLE_PROFILES.ENGINEER.avatar,
      morale: ROLE_PROFILES.ENGINEER.morale,
      energy: ROLE_PROFILES.ENGINEER.energy,
      focus: ROLE_PROFILES.ENGINEER.focus,
      communication: ROLE_PROFILES.ENGINEER.communication,
      baseOutput: ROLE_PROFILES.ENGINEER.baseOutput,
      weeklyOutput: 0,
    },
    CODER: {
      role: 'CODER',
      name: ROLE_PROFILES.CODER.name,
      avatar: ROLE_PROFILES.CODER.avatar,
      morale: ROLE_PROFILES.CODER.morale,
      energy: ROLE_PROFILES.CODER.energy,
      focus: ROLE_PROFILES.CODER.focus,
      communication: ROLE_PROFILES.CODER.communication,
      baseOutput: ROLE_PROFILES.CODER.baseOutput,
      weeklyOutput: 0,
    },
  };
}

function createInitialGithubState(): GithubCollaborationState {
  return {
    issues: ROLES.map((role, index) => ({
      id: `issue-1-${index + 1}`,
      title: `Bootstrap ${ROLE_PROFILES[role].name} roadmap`,
      assignee: role,
      dayCreated: 1,
      weekCreated: 1,
      lane: 'TODO' as const,
    })),
    pullRequests: [],
    commits: [],
    nextIssueNumber: ROLES.length + 1,
    nextPullRequestNumber: 1,
    nextCommitNumber: 1,
  };
}

export interface InitGameOptions {
  seed?: number;
  createdAt?: string;
}

export function initGameState(options: InitGameOptions = {}): GameState {
  const seed = (options.seed ?? DEFAULT_SEED) >>> 0;
  const createdAt = options.createdAt ?? DEFAULT_CREATED_AT;

  return {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      createdAt,
      lastSavedAt: createdAt,
      seed,
      rngState: seed,
    },
    clock: {
      day: 1,
      week: 1,
      dayOfWeek: 1,
      autoRun: false,
      autoRunMs: DEFAULT_AUTO_RUN_MS,
    },
    startup: { ...STARTUP_BASELINE },
    agents: createInitialAgents(),
    goals: [],
    meetings: [],
    messages: [],
    weeklyScores: [],
    metricsHistory: [
      {
        day: 1,
        users: STARTUP_BASELINE.users,
        mrr: STARTUP_BASELINE.mrr,
        runway: STARTUP_BASELINE.runway,
      },
    ],
    github: createInitialGithubState(),
  };
}
