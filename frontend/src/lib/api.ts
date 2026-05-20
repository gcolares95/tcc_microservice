const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  publishMessage: (body: { queue: string; payload: any; exchange?: string; routingKey?: string }) =>
    request('/messages/publish', { method: 'POST', body: JSON.stringify(body) }),

  simulate: (count: number) =>
    request('/messages/simulate', { method: 'POST', body: JSON.stringify({ count }) }),

  getMessageLog: (limit = 50) =>
    request<{ messages: any[] }>(`/messages/log?limit=${limit}`),

  getQueues: () =>
    request<{ queues: string[] }>('/messages/queues'),

  getStats: () =>
    request('/stats'),
};
