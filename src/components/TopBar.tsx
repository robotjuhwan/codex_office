import { WEEKDAY_NAMES } from '../domain/constants';
import { useGameStore } from '../store/gameStore';

export function TopBar() {
  const day = useGameStore((state) => state.game.clock.day);
  const week = useGameStore((state) => state.game.clock.week);
  const dayOfWeek = useGameStore((state) => state.game.clock.dayOfWeek);
  const autoRun = useGameStore((state) => state.game.clock.autoRun);
  const autoRunMs = useGameStore((state) => state.game.clock.autoRunMs);
  const nextDay = useGameStore((state) => state.nextDay);
  const toggleAutoRun = useGameStore((state) => state.toggleAutoRun);
  const setAutoRunMs = useGameStore((state) => state.setAutoRunMs);

  return (
    <header className="panel top-bar" data-testid="top-bar">
      <div>
        <h1>Codex Office</h1>
        <p>
          Week {week} · Day {day} ({WEEKDAY_NAMES[dayOfWeek]})
        </p>
      </div>

      <div className="top-bar-controls">
        <button type="button" onClick={() => nextDay()}>
          Next Day
        </button>

        <label className="toggle-label">
          <input type="checkbox" checked={autoRun} onChange={toggleAutoRun} aria-label="Auto-run" />
          Auto-run
        </label>

        <label className="range-label" htmlFor="auto-run-ms">
          Interval
          <input
            id="auto-run-ms"
            type="range"
            min={250}
            max={2000}
            step={50}
            value={autoRunMs}
            onChange={(event) => setAutoRunMs(Number(event.target.value))}
            aria-label="Auto-run interval"
          />
          <span>{autoRunMs}ms</span>
        </label>
      </div>
    </header>
  );
}
