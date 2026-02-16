import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../../App';
import { resetGlobalGameStore, useGameStore } from '../../store/gameStore';

describe('MVP flow UI', () => {
  beforeEach(() => {
    resetGlobalGameStore(2026);
  });

  it('renders panels and updates across Next Day progression', () => {
    render(<App />);

    expect(screen.getByTestId('top-bar')).toBeInTheDocument();
    expect(screen.getByTestId('metrics-panel')).toBeInTheDocument();
    expect(screen.getByTestId('goals-panel')).toBeInTheDocument();
    expect(screen.getByTestId('team-panel')).toBeInTheDocument();
    expect(screen.getByTestId('github-panel')).toBeInTheDocument();
    expect(screen.getByTestId('messenger-panel')).toBeInTheDocument();
    expect(screen.getByTestId('meetings-panel')).toBeInTheDocument();
    expect(screen.getByTestId('scoreboard-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /next day/i }));

    expect(screen.getByTestId('top-bar')).toHaveTextContent('Day 2');
    expect(screen.getAllByTestId('message-item').length).toBeGreaterThanOrEqual(3);
    expect(within(screen.getByTestId('lane-in_progress')).getAllByText(/bootstrap/i).length).toBeGreaterThan(0);

    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /next day/i }));
    }

    expect(within(screen.getByTestId('scoreboard-panel')).getByText('Week 1')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'CEO' })).toBeInTheDocument();
  });

  it('supports goal creation from the goals panel', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText(/goal label/i), {
      target: { value: 'Reach 500 users' },
    });
    fireEvent.change(screen.getByLabelText(/target \(current/i), {
      target: { value: '500' },
    });

    fireEvent.click(screen.getByRole('button', { name: /add goal/i }));

    expect(screen.getByText('Reach 500 users')).toBeInTheDocument();
    expect(useGameStore.getState().game.goals).toHaveLength(1);
  });
});
