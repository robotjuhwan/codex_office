import { ROLES } from '../domain/types';
import { useGameStore } from '../store/gameStore';

function toPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function TeamBoard() {
  const agents = useGameStore((state) => state.game.agents);

  return (
    <section className="panel" data-testid="team-panel">
      <h2>Team Board</h2>
      <div className="team-grid">
        {ROLES.map((role) => {
          const agent = agents[role];
          return (
            <article key={role} className="agent-card" data-testid={`agent-card-${role}`}>
              <div className="avatar" aria-hidden="true">
                {agent.avatar}
              </div>
              <h3>{agent.name}</h3>
              <p className="muted">{role}</p>
              <ul>
                <li>Morale: {toPercent(agent.morale)}</li>
                <li>Energy: {toPercent(agent.energy)}</li>
                <li>Focus: {toPercent(agent.focus)}</li>
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
