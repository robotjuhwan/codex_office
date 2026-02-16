import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGameStore } from '../store/gameStore';
import { formatCurrency, formatNumber } from '../utils/format';

export function MetricsDashboard() {
  const startup = useGameStore((state) => state.game.startup);
  const metricsHistory = useGameStore((state) => state.game.metricsHistory);

  return (
    <section className="panel" data-testid="metrics-panel">
      <h2>Startup KPIs</h2>

      <div className="metric-cards">
        <article>
          <h3>Users</h3>
          <p>{formatNumber(startup.users)}</p>
        </article>
        <article>
          <h3>MRR</h3>
          <p>{formatCurrency(startup.mrr)}</p>
        </article>
        <article>
          <h3>Runway</h3>
          <p>{startup.runway.toFixed(1)} months</p>
        </article>
      </div>

      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={metricsHistory} margin={{ top: 10, right: 12, bottom: 2, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" label={{ value: 'Day', position: 'insideBottomRight', offset: -4 }} />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="users" stroke="#2563eb" strokeWidth={2} dot={false} />
            <Line yAxisId="right" type="monotone" dataKey="mrr" stroke="#14b8a6" strokeWidth={2} dot={false} />
            <Line yAxisId="left" type="monotone" dataKey="runway" stroke="#f97316" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
