import { Module } from '@nestjs/common';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';
import { MessagesModule } from './messages/messages.module';
import { StatsModule } from './stats/stats.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    RabbitMQModule,
    MessagesModule,
    StatsModule,
    EventsModule,
  ],
})
export class AppModule {}
