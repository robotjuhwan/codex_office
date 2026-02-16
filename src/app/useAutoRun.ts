import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export function useAutoRun(): void {
  const autoRun = useGameStore((state) => state.game.clock.autoRun);
  const autoRunMs = useGameStore((state) => state.game.clock.autoRunMs);
  const nextDay = useGameStore((state) => state.nextDay);

  useEffect(() => {
    if (!autoRun) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      nextDay();
    }, autoRunMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [autoRun, autoRunMs, nextDay]);
}
