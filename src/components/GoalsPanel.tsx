import { useMemo, useState, type FormEvent } from 'react';
import { GOAL_METRIC_LABELS, MAX_ACTIVE_GOALS } from '../domain/constants';
import type { GoalMetric } from '../domain/types';
import { useGameStore } from '../store/gameStore';

const metricOptions: GoalMetric[] = ['USERS', 'REVENUE', 'RUNWAY'];

export function GoalsPanel() {
  const goals = useGameStore((state) => state.game.goals);
  const startup = useGameStore((state) => state.game.startup);
  const addGoal = useGameStore((state) => state.addGoal);
  const archiveGoal = useGameStore((state) => state.archiveGoal);
  const error = useGameStore((state) => state.error);
  const clearError = useGameStore((state) => state.clearError);

  const [metric, setMetric] = useState<GoalMetric>('USERS');
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('');

  const activeGoalCount = useMemo(() => goals.filter((goal) => goal.active).length, [goals]);

  const currentMetric = useMemo(() => {
    switch (metric) {
      case 'USERS':
        return startup.users;
      case 'REVENUE':
        return startup.mrr;
      case 'RUNWAY':
        return startup.runway;
    }
  }, [metric, startup]);

  const addGoalDisabled = activeGoalCount >= MAX_ACTIVE_GOALS;

  const submitGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const targetValue = Number(target);
    const success = addGoal({
      metric,
      label: label.trim() || `Grow ${GOAL_METRIC_LABELS[metric]}`,
      targetValue,
    });

    if (!success) {
      return;
    }

    setLabel('');
    setTarget('');
    clearError();
  };

  return (
    <section className="panel" data-testid="goals-panel">
      <h2>Investor Goals</h2>
      <p>
        Active goals: {activeGoalCount}/{MAX_ACTIVE_GOALS}
      </p>

      <form className="goals-form" onSubmit={submitGoal}>
        <label>
          Metric
          <select value={metric} onChange={(event) => setMetric(event.target.value as GoalMetric)}>
            {metricOptions.map((option) => (
              <option key={option} value={option}>
                {GOAL_METRIC_LABELS[option]}
              </option>
            ))}
          </select>
        </label>

        <label>
          Goal label
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="e.g. Reach 300 active users"
          />
        </label>

        <label>
          Target (current {currentMetric.toFixed(1)})
          <input
            type="number"
            value={target}
            min={0}
            step={1}
            onChange={(event) => setTarget(event.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={addGoalDisabled}>
          Add Goal
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}

      <ul className="goal-list">
        {goals.length === 0 ? <li>No goals yet. Add up to 3 active goals.</li> : null}
        {goals.map((goal) => (
          <li key={goal.id} className={goal.active ? 'goal-item active' : 'goal-item'}>
            <div>
              <strong>{goal.label}</strong>
              <p>
                {GOAL_METRIC_LABELS[goal.metric]} target: {goal.targetValue.toFixed(1)}
              </p>
            </div>

            <div className="goal-progress">
              <progress max={100} value={goal.progress} />
              <span>{goal.progress.toFixed(1)}%</span>
            </div>

            {goal.active ? (
              <button type="button" onClick={() => archiveGoal(goal.id)}>
                Archive
              </button>
            ) : (
              <span className="muted">Completed/Archived</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
