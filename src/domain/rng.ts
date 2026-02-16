const MODULUS = 2 ** 32;
const MULTIPLIER = 1664525;
const INCREMENT = 1013904223;

export interface RngResult<TValue> {
  value: TValue;
  nextState: number;
}

export function nextRandom(state: number): RngResult<number> {
  const nextState = (Math.imul(state, MULTIPLIER) + INCREMENT) >>> 0;
  return {
    value: nextState / MODULUS,
    nextState,
  };
}

export function nextInt(state: number, min: number, max: number): RngResult<number> {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  const { value, nextState } = nextRandom(state);
  const scaled = Math.floor(value * (high - low + 1)) + low;

  return {
    value: scaled,
    nextState,
  };
}

export function nextChoice<T>(state: number, items: readonly T[]): RngResult<T> {
  if (items.length === 0) {
    throw new Error('nextChoice requires at least one item');
  }

  const { value, nextState } = nextInt(state, 0, items.length - 1);
  return {
    value: items[value] as T,
    nextState,
  };
}
