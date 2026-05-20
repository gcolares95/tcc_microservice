import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export interface StatsPayload {
  totalPublished: number;
  totalConsumed: number;
  totalFailed: number;
  messagesPerSecond: number;
  connected: boolean;
  queueStats: Record<string, {
    total: number;
    consumed: number;
    published: number;
    avgProcessingTime: number;
  }>;
  timestamp: string;
}

export interface MessageRecord {
  id: string;
  queue: string;
  exchange: string;
  routingKey: string;
  payload: any;
  timestamp: string;
  status: 'published' | 'consumed' | 'failed';
  processingTime?: number;
  event?: string;
}

interface UseSocketReturn {
  stats: StatsPayload | null;
  messages: MessageRecord[];
  connected: boolean;
  socketConnected: boolean;
}

const MAX_MESSAGES = 50;

export function useSocket(): UseSocketReturn {
  const socketRef = useRef<Socket | null>(null);
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [connected, setConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';
    const socket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('stats:update', (data: StatsPayload) => {
      setStats(data);
      setConnected(data.connected);
    });

    socket.on('messages:update', ({ messages: msgs }: { messages: MessageRecord[] }) => {
      setMessages(msgs.slice(0, MAX_MESSAGES));
    });

    socket.on('message:new', (msg: MessageRecord) => {
      setMessages(prev => [msg, ...prev].slice(0, MAX_MESSAGES));
    });

    socket.on('rabbitmq:connected', ({ connected: c }) => {
      setConnected(c);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return { stats, messages, connected, socketConnected };
}
