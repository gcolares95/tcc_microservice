import { useState, useCallback } from 'react';
import Head from 'next/head';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { useSocket, MessageRecord } from '../hooks/useSocket';
import { api } from '../lib/api';

// ─── Helper components ──────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    published: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    consumed:  'bg-green-500/20 text-green-400 border border-green-500/30',
    failed:    'bg-red-500/20 text-red-400 border border-red-500/30',
  };
  return (
    <span className={`badge ${colors[status] || 'bg-gray-500/20 text-gray-400'}`}>
      {status}
    </span>
  );
}

function QueueBadge({ queue }: { queue: string }) {
  const colors: Record<string, string> = {
    orders:        'bg-orange-500/20 text-orange-400',
    notifications: 'bg-purple-500/20 text-purple-400',
    payments:      'bg-yellow-500/20 text-yellow-400',
    analytics:     'bg-cyan-500/20 text-cyan-400',
    emails:        'bg-pink-500/20 text-pink-400',
  };
  return (
    <span className={`badge ${colors[queue] || 'bg-gray-500/20 text-gray-400'}`}>
      {queue}
    </span>
  );
}

function StatCard({ label, value, sub, color = 'blue' }: {
  label: string; value: string | number; sub?: string; color?: string;
}) {
  const accents: Record<string, string> = {
    blue:   'text-blue-400',
    green:  'text-green-400',
    orange: 'text-orange-400',
    red:    'text-red-400',
    purple: 'text-purple-400',
  };
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </p>
      <p className={`text-3xl font-semibold mono ${accents[color]}`}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{sub}</p>}
    </div>
  );
}

function QueueRow({ name, stats }: { name: string; stats: any }) {
  const pct = stats.total > 0 ? Math.round((stats.consumed / stats.total) * 100) : 0;
  const colors: Record<string, string> = {
    orders: '#FF6B35', notifications: '#BC8CFF',
    payments: '#D29922', analytics: '#58A6FF', emails: '#F778BA',
  };
  const color = colors[name] || '#58A6FF';
  return (
    <div className="flex items-center gap-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="w-28">
        <QueueBadge queue={name} />
      </div>
      <div className="flex-1">
        <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>
          <span>{stats.consumed} consumed</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
          <div
            className="h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, background: color }}
          />
        </div>
      </div>
      <div className="text-right w-20">
        <p className="mono text-sm" style={{ color: 'var(--text-primary)' }}>{stats.total}</p>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>total</p>
      </div>
      <div className="text-right w-20">
        <p className="mono text-sm" style={{ color: 'var(--text-secondary)' }}>
          {stats.avgProcessingTime ? `${stats.avgProcessingTime}ms` : '—'}
        </p>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>avg time</p>
      </div>
    </div>
  );
}

// ─── Publish Modal ──────────────────────────────────────────────────────────

function PublishModal({ onClose, queues }: { onClose: () => void; queues: string[] }) {
  const [form, setForm] = useState({
    queue: queues[0] || 'orders',
    payload: '{\n  "type": "order.created",\n  "product": "Widget Pro",\n  "amount": 299\n}',
    exchange: '',
    routingKey: '',
  });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleSubmit = async () => {
    try {
      setSending(true);
      const parsed = JSON.parse(form.payload);
      await api.publishMessage({
        queue: form.queue,
        payload: parsed,
        exchange: form.exchange || undefined,
        routingKey: form.routingKey || undefined,
      });
      setResult('✓ Message published successfully');
      setTimeout(onClose, 1200);
    } catch (e: any) {
      setResult(`✗ Error: ${e.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="card w-full max-w-lg mx-4 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold">Publish Message</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl leading-none">&times;</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Queue</label>
            <select
              value={form.queue}
              onChange={e => setForm(f => ({ ...f, queue: e.target.value }))}
              className="w-full rounded-md px-3 py-2 text-sm mono"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              {queues.map(q => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Exchange (optional)</label>
              <input
                value={form.exchange}
                onChange={e => setForm(f => ({ ...f, exchange: e.target.value }))}
                placeholder="e.g. orders.exchange"
                className="w-full rounded-md px-3 py-2 text-sm mono"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Routing Key (optional)</label>
              <input
                value={form.routingKey}
                onChange={e => setForm(f => ({ ...f, routingKey: e.target.value }))}
                placeholder="e.g. order.created"
                className="w-full rounded-md px-3 py-2 text-sm mono"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Payload (JSON)</label>
            <textarea
              value={form.payload}
              onChange={e => setForm(f => ({ ...f, payload: e.target.value }))}
              rows={6}
              className="w-full rounded-md px-3 py-2 text-sm mono resize-none"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          {result && (
            <p className={`text-sm mono ${result.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>
              {result}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              onClick={handleSubmit}
              disabled={sending}
              className="flex-1 py-2 rounded-md text-sm font-medium transition-colors"
              style={{
                background: sending ? 'var(--border)' : 'var(--accent-orange)',
                color: sending ? 'var(--text-secondary)' : '#fff',
              }}
            >
              {sending ? 'Publishing...' : 'Publish'}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md text-sm"
              style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Chart tooltip ──────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card px-3 py-2 text-xs mono">
      <p className="mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────

const QUEUE_COLORS: Record<string, string> = {
  orders: '#FF6B35',
  notifications: '#BC8CFF',
  payments: '#D29922',
  analytics: '#58A6FF',
  emails: '#F778BA',
};

export default function Dashboard() {
  const { stats, messages, connected, socketConnected } = useSocket();
  const [showPublish, setShowPublish] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState<MessageRecord | null>(null);

  const handleSimulate = useCallback(async () => {
    setSimulating(true);
    try {
      await api.simulate(10);
    } finally {
      setTimeout(() => setSimulating(false), 1500);
    }
  }, []);

  const queues = ['orders', 'notifications', 'payments', 'analytics', 'emails'];

  // Build bar chart data from queueStats
  const barData = queues.map(q => ({
    name: q.charAt(0).toUpperCase() + q.slice(1),
    published: stats?.queueStats?.[q]?.published || 0,
    consumed: stats?.queueStats?.[q]?.consumed || 0,
  }));

  // Build area chart from last N messages over time (mock time buckets)
  const areaData = Array.from({ length: 12 }, (_, i) => {
    const msgs = messages.filter(m => {
      const age = Date.now() - new Date(m.timestamp).getTime();
      const bucket = Math.floor(age / 5000);
      return bucket === (11 - i);
    });
    return {
      t: `${(11 - i) * 5}s`,
      published: msgs.filter(m => m.status === 'published').length,
      consumed: msgs.filter(m => m.status === 'consumed').length,
    };
  });

  return (
    <>
      <Head>
        <title>RabbitMQ Dashboard</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen" style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>

        {/* Header */}
        <header style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* RabbitMQ logo-ish icon */}
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg font-bold"
                style={{ background: 'var(--accent-orange)' }}>
                🐇
              </div>
              <div>
                <h1 className="text-sm font-semibold">RabbitMQ Dashboard</h1>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  NestJS + Next.js Microservice Monitor
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Connection status */}
              <div className="flex items-center gap-2 text-xs">
                <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`} />
                <span style={{ color: connected ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                  {connected ? 'Broker Connected' : 'Disconnected'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`status-dot ${socketConnected ? 'connected' : 'disconnected'}`} />
                <span style={{ color: 'var(--text-secondary)' }}>
                  {socketConnected ? 'WS Live' : 'WS Offline'}
                </span>
              </div>

              <button
                onClick={handleSimulate}
                disabled={simulating || !connected}
                className="text-xs px-3 py-1.5 rounded-md transition-all"
                style={{
                  background: simulating ? 'var(--border)' : 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  color: simulating ? 'var(--text-secondary)' : 'var(--text-primary)',
                }}
              >
                {simulating ? '⏳ Simulating...' : '⚡ Simulate 10 msgs'}
              </button>

              <button
                onClick={() => setShowPublish(true)}
                disabled={!connected}
                className="text-xs px-3 py-1.5 rounded-md font-medium transition-all"
                style={{
                  background: connected ? 'var(--accent-orange)' : 'var(--border)',
                  color: connected ? '#fff' : 'var(--text-secondary)',
                  border: 'none',
                }}
              >
                + Publish Message
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              label="Total Published"
              value={stats?.totalPublished ?? 0}
              sub="all time"
              color="blue"
            />
            <StatCard
              label="Total Consumed"
              value={stats?.totalConsumed ?? 0}
              sub="processed"
              color="green"
            />
            <StatCard
              label="Failed"
              value={stats?.totalFailed ?? 0}
              sub="dead-lettered"
              color="red"
            />
            <StatCard
              label="Throughput"
              value={`${stats?.messagesPerSecond ?? 0}/s`}
              sub="last 60s avg"
              color="orange"
            />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

            {/* Area chart: traffic over time */}
            <div className="card p-5">
              <h3 className="text-sm font-medium mb-4">Message Traffic (last 60s)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={areaData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gPublished" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#58A6FF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#58A6FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gConsumed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3FB950" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3FB950" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="t" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
                  <Area type="monotone" dataKey="published" name="Published" stroke="#58A6FF" fill="url(#gPublished)" strokeWidth={1.5} dot={false} />
                  <Area type="monotone" dataKey="consumed" name="Consumed" stroke="#3FB950" fill="url(#gConsumed)" strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Bar chart: per queue */}
            <div className="card p-5">
              <h3 className="text-sm font-medium mb-4">Messages per Queue</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={12}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
                  <Bar dataKey="published" name="Published" fill="#58A6FF" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="consumed" name="Consumed" fill="#3FB950" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom row: Queue table + Message log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

            {/* Queue health */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium">Queue Health</h3>
                <span className="text-xs mono" style={{ color: 'var(--text-secondary)' }}>
                  {queues.length} queues · 3 exchanges
                </span>
              </div>
              <div>
                {queues.map(q => (
                  <QueueRow
                    key={q}
                    name={q}
                    stats={stats?.queueStats?.[q] || { total: 0, consumed: 0, published: 0, avgProcessingTime: 0 }}
                  />
                ))}
              </div>
            </div>

            {/* Live message log */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium">Live Message Log</h3>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {messages.length} recent
                </span>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: '320px' }}>
                {messages.length === 0 ? (
                  <div className="text-center py-10" style={{ color: 'var(--text-secondary)' }}>
                    <p className="text-sm">No messages yet</p>
                    <p className="text-xs mt-1">Click "Simulate" or publish a message</p>
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th className="text-left pb-2 font-medium" style={{ color: 'var(--text-secondary)' }}>ID</th>
                        <th className="text-left pb-2 font-medium" style={{ color: 'var(--text-secondary)' }}>Queue</th>
                        <th className="text-left pb-2 font-medium" style={{ color: 'var(--text-secondary)' }}>Status</th>
                        <th className="text-right pb-2 font-medium" style={{ color: 'var(--text-secondary)' }}>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((msg, i) => (
                        <tr
                          key={`${msg.id}-${i}`}
                          className="msg-row-new cursor-pointer hover:bg-white/5 transition-colors"
                          onClick={() => setSelectedMsg(msg === selectedMsg ? null : msg)}
                        >
                          <td className="py-1.5 mono text-blue-400/80 pr-2">{msg.id}</td>
                          <td className="py-1.5 pr-2"><QueueBadge queue={msg.queue} /></td>
                          <td className="py-1.5 pr-2"><StatusBadge status={msg.status} /></td>
                          <td className="py-1.5 text-right" style={{ color: 'var(--text-secondary)' }}>
                            {msg.processingTime ? `${msg.processingTime}ms` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Expanded payload */}
              {selectedMsg && (
                <div className="mt-3 rounded-md p-3 text-xs mono" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                  <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Payload — {selectedMsg.id}
                  </p>
                  <pre className="whitespace-pre-wrap break-all" style={{ color: 'var(--accent-green)', lineHeight: 1.6 }}>
                    {JSON.stringify(selectedMsg.payload, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Footer info */}
          <div className="text-center text-xs py-2" style={{ color: 'var(--text-secondary)' }}>
            RabbitMQ {connected ? '✓ online' : '✗ offline'} &nbsp;·&nbsp;
            WebSocket {socketConnected ? '✓ live' : '✗ offline'} &nbsp;·&nbsp;
            NestJS API @ :3001 &nbsp;·&nbsp; Next.js @ :3000 &nbsp;·&nbsp; RabbitMQ Management @ :15672
          </div>
        </main>
      </div>

      {showPublish && <PublishModal onClose={() => setShowPublish(false)} queues={queues} />}
    </>
  );
}
