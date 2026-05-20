import { Controller, Post, Get, Body, Query, Param } from '@nestjs/common';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { IsString, IsOptional, IsObject } from 'class-validator';

class PublishMessageDto {
  @IsString()
  queue: string;

  @IsObject()
  payload: Record<string, any>;

  @IsString()
  @IsOptional()
  exchange?: string;

  @IsString()
  @IsOptional()
  routingKey?: string;
}

@Controller('messages')
export class MessagesController {
  constructor(private readonly rabbitMQService: RabbitMQService) {}

  @Post('publish')
  async publish(@Body() dto: PublishMessageDto) {
    const record = await this.rabbitMQService.publishMessage(
      dto.queue,
      dto.payload,
      dto.exchange,
      dto.routingKey,
    );
    return { success: true, message: record };
  }

  @Get('log')
  getLog(@Query('limit') limit?: string) {
    return {
      messages: this.rabbitMQService.getMessageLog(limit ? parseInt(limit) : 50),
    };
  }

  @Get('queues')
  getQueues() {
    return { queues: this.rabbitMQService.getQueues() };
  }

  @Get('exchanges')
  getExchanges() {
    return { exchanges: this.rabbitMQService.getExchanges() };
  }

  @Post('simulate')
  async simulate(@Body() body: { count?: number }) {
    const count = body.count || 5;
    const queues = this.rabbitMQService.getQueues();
    const results = [];

    const samplePayloads = {
      orders: { type: 'order.created', product: 'Product XYZ', amount: Math.floor(Math.random() * 500) + 50 },
      notifications: { type: 'notify.email', to: 'user@example.com', subject: 'Your order is ready' },
      payments: { type: 'payment.process', amount: Math.floor(Math.random() * 1000), currency: 'BRL' },
      analytics: { type: 'page.view', page: '/dashboard', userId: 'usr_' + Math.random().toString(36).substr(2, 6) },
      emails: { type: 'email.send', template: 'welcome', recipient: 'new@user.com' },
    };

    for (let i = 0; i < count; i++) {
      const queue = queues[Math.floor(Math.random() * queues.length)];
      const payload = { ...samplePayloads[queue], index: i + 1 };
      const record = await this.rabbitMQService.publishMessage(queue, payload);
      results.push(record);
      await new Promise(r => setTimeout(r, 50));
    }

    return { success: true, sent: results.length, messages: results };
  }
}
