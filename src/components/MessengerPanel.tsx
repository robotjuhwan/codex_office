import { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';

export function MessengerPanel() {
  const messages = useGameStore((state) => state.game.messages);

  const orderedMessages = useMemo(() => [...messages].reverse(), [messages]);

  return (
    <section className="panel" data-testid="messenger-panel">
      <h2>Team Messenger</h2>

      <ul className="feed-list">
        {orderedMessages.length === 0 ? <li>No messages yet. Advance a day to generate activity.</li> : null}

        {orderedMessages.map((message) => (
          <li key={message.id} className="feed-item" data-testid="message-item">
            <header>
              <strong>{message.sender}</strong>
              <span>
                Day {message.day} · {message.time.slice(11, 16)}
              </span>
            </header>
            <p>{message.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
