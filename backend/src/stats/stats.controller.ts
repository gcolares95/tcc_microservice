import { Controller, Get } from '@nestjs/common';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly rabbitMQService: RabbitMQService) {}

  @Get()
  getStats() {
    const stats = this.rabbitMQService.getStats();
    const messages = this.rabbitMQService.getMessageLog(100);

    // Build per-queue stats
    const queueStats: Record<string, { published: number; consumed: number; failed: number }> = {};
    for (const queue of this.rabbitMQService.getQueues()) {
      queueStats[queue] = { published: 0, consumed: 0, failed: 0 };
    }
    for (const msg of messages) {
      if (queueStats[msg.queue]) {
        if (msg.status === 'published') queueStats[msg.queue].published++;
        else if (msg.status === 'consumed') queueStats[msg.queue].consumed++;
        else if (msg.status === 'failed') queueStats[msg.queue].failed++;
      }
    }

    // Build time series (last 10 data points)
    const timeSeries = this.buildTimeSeries(messages);

    return {
      overview: {
        ...stats,
        connected: this.rabbitMQService.isConnected(),
        queues: this.rabbitMQService.getQueues().length,
        exchanges: this.rabbitMQService.getExchanges().length,
      },
      queueStats,
      timeSeries,
    };
  }

  private buildTimeSeries(messages: any[]) {
    const now = Date.now();
    const buckets: Record<number, { published: number; consumed: number }> = {};

    // 10 buckets of 6 seconds each (last 60 seconds)
    for (let i = 9; i >= 0; i--) {
      buckets[i] = { published: 0, consumed: 0 };
    }

    for (const msg of messages) {
      const age = now - new Date(msg.timestamp).getTime();
      const bucket = Math.floor(age / 6000);
      if (bucket >= 0 && bucket < 10) {
        if (msg.status === 'published') buckets[bucket].published++;
        else if (msg.status === 'consumed') buckets[bucket].consumed++;
      }
    }

    return Object.entries(buckets)
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([key, val], i) => ({
        label: `${(9 - i) * 6}s`,
        ...val,
      }));
  }
}
