import { useAutoRun } from '../app/useAutoRun';
import { GitHubBoardPanel } from './GitHubBoardPanel';
import { GoalsPanel } from './GoalsPanel';
import { MeetingsPanel } from './MeetingsPanel';
import { MessengerPanel } from './MessengerPanel';
import { MetricsDashboard } from './MetricsDashboard';
import { ScoreboardPanel } from './ScoreboardPanel';
import { TeamBoard } from './TeamBoard';
import { TopBar } from './TopBar';

export function AppShell() {
  useAutoRun();

  return (
    <div className="app-shell">
      <TopBar />

      <main className="layout-grid">
        <MetricsDashboard />
        <GoalsPanel />
        <TeamBoard />
        <GitHubBoardPanel />
        <MessengerPanel />
        <MeetingsPanel />
        <ScoreboardPanel />
      </main>
    </div>
  );
}
