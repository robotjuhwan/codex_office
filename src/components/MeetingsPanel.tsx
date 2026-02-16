import { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';

function meetingLabel(type: 'DAILY_STANDUP' | 'WEEKLY_REVIEW'): string {
  return type === 'DAILY_STANDUP' ? 'Daily Standup' : 'Weekly Review';
}

export function MeetingsPanel() {
  const meetings = useGameStore((state) => state.game.meetings);

  const orderedMeetings = useMemo(() => [...meetings].reverse(), [meetings]);

  return (
    <section className="panel" data-testid="meetings-panel">
      <h2>Meetings</h2>
      <ul className="feed-list">
        {orderedMeetings.length === 0 ? <li>No meetings yet.</li> : null}
        {orderedMeetings.map((meeting) => (
          <li key={meeting.id} className="feed-item">
            <header>
              <strong>{meetingLabel(meeting.type)}</strong>
              <span>
                Week {meeting.week} · Day {meeting.day}
              </span>
            </header>
            <p>{meeting.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
