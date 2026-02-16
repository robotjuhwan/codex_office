import { useMemo } from 'react';
import { WORKFLOW_LANE_LABELS } from '../domain/constants';
import { WORKFLOW_LANES } from '../domain/types';
import { useGameStore } from '../store/gameStore';

export function GitHubBoardPanel() {
  const day = useGameStore((state) => state.game.clock.day);
  const issues = useGameStore((state) => state.game.github.issues);
  const pullRequests = useGameStore((state) => state.game.github.pullRequests);
  const commits = useGameStore((state) => state.game.github.commits);

  const laneItems = useMemo(
    () =>
      WORKFLOW_LANES.map((lane) => ({
        lane,
        issues: issues
          .filter((issue) => issue.lane === lane)
          .sort((left, right) => right.dayCreated - left.dayCreated || left.id.localeCompare(right.id)),
      })),
    [issues],
  );

  const openPullRequests = pullRequests.filter((pr) => pr.status === 'OPEN').length;
  const mergedPullRequests = pullRequests.filter((pr) => pr.status === 'MERGED').length;
  const recentPullRequests = [...pullRequests].slice(-6).reverse();
  const todaysCommits = commits.filter((commit) => commit.day === day).slice(-8).reverse();

  return (
    <section className="panel github-panel" data-testid="github-panel">
      <h2>GitHub Collaboration</h2>
      <p className="muted">Local deterministic board: Todo → In Progress → In Review → Done</p>

      <div className="github-meta">
        <span>Open PRs: {openPullRequests}</span>
        <span>Merged PRs: {mergedPullRequests}</span>
        <span>Today&apos;s commits: {todaysCommits.length}</span>
      </div>

      <div className="github-board" data-testid="github-board">
        {laneItems.map(({ lane, issues: laneIssues }) => (
          <article key={lane} className="github-lane" data-testid={`lane-${lane.toLowerCase()}`}>
            <header>
              <h3>{WORKFLOW_LANE_LABELS[lane]}</h3>
              <span>{laneIssues.length}</span>
            </header>
            <ul className="lane-cards">
              {laneIssues.length === 0 ? <li className="muted lane-empty">No cards</li> : null}
              {laneIssues.map((issue) => (
                <li key={issue.id} className="lane-card">
                  <strong>{issue.title}</strong>
                  <p className="muted">
                    #{issue.id} · {issue.assignee}
                  </p>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="github-lists">
        <article>
          <h3>Pull Requests</h3>
          <ul className="github-mini-list">
            {recentPullRequests.length === 0 ? <li className="muted">No pull requests yet.</li> : null}
            {recentPullRequests.map((pr) => (
              <li key={pr.id}>
                <strong>{pr.status}</strong> {pr.title} ({pr.author} → {pr.reviewer})
              </li>
            ))}
          </ul>
        </article>

        <article>
          <h3>Today&apos;s Commit Activity</h3>
          <ul className="github-mini-list">
            {todaysCommits.length === 0 ? <li className="muted">No commits today.</li> : null}
            {todaysCommits.map((commit) => (
              <li key={commit.id}>
                <strong>{commit.role}</strong> {commit.message}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
