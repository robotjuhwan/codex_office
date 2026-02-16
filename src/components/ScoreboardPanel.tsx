import { useMemo } from 'react';
import { ROLES } from '../domain/types';
import { useGameStore } from '../store/gameStore';

export function ScoreboardPanel() {
  const weeklyScores = useGameStore((state) => state.game.weeklyScores);

  const latestWeek = weeklyScores.length === 0 ? null : Math.max(...weeklyScores.map((score) => score.week));

  const latestScores = useMemo(() => {
    if (!latestWeek) {
      return [];
    }

    return ROLES.map((role) => weeklyScores.find((score) => score.week === latestWeek && score.role === role)).filter(
      (score): score is NonNullable<typeof score> => Boolean(score),
    );
  }, [latestWeek, weeklyScores]);

  return (
    <section className="panel" data-testid="scoreboard-panel">
      <h2>Weekly Achievement Scores</h2>

      {latestWeek === null ? (
        <p>No weekly score yet. Reach day 7 to trigger a review.</p>
      ) : (
        <>
          <p>Week {latestWeek}</p>
          <table>
            <thead>
              <tr>
                <th>Role</th>
                <th>Total</th>
                <th>Output</th>
                <th>Goals</th>
                <th>Communication</th>
                <th>Morale</th>
              </tr>
            </thead>
            <tbody>
              {latestScores.map((score) => (
                <tr key={`${score.week}-${score.role}`}>
                  <td>{score.role}</td>
                  <td>{score.score}</td>
                  <td>{score.output}</td>
                  <td>{score.goalContribution}</td>
                  <td>{score.communication}</td>
                  <td>{score.morale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
