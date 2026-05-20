import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
declare class PublishMessageDto {
    queue: string;
    payload: Record<string, any>;
    exchange?: string;
    routingKey?: string;
}
export declare class MessagesController {
    private readonly rabbitMQService;
    constructor(rabbitMQService: RabbitMQService);
    publish(dto: PublishMessageDto): Promise<{
        success: boolean;
        message: import("../rabbitmq/rabbitmq.service").MessageRecord;
    }>;
    getLog(limit?: string): {
        messages: import("../rabbitmq/rabbitmq.service").MessageRecord[];
    };
    getQueues(): {
        queues: string[];
    };
    getExchanges(): {
        exchanges: string[];
    };
    simulate(body: {
        count?: number;
    }): Promise<{
        success: boolean;
        sent: number;
        messages: any[];
    }>;
}
export {};
