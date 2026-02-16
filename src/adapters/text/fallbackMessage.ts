import type { MessageSender } from '../../domain/types';

export function getFallbackMessage(sender: MessageSender, day: number): string {
  const speaker = sender === 'SYSTEM' ? 'System' : sender;
  return `${speaker} fallback update (day ${day}): progressing with deterministic simulation rules.`;
}
