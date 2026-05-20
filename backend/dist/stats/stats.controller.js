"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatsController = void 0;
const common_1 = require("@nestjs/common");
const rabbitmq_service_1 = require("../rabbitmq/rabbitmq.service");
let StatsController = class StatsController {
    constructor(rabbitMQService) {
        this.rabbitMQService = rabbitMQService;
    }
    getStats() {
        const stats = this.rabbitMQService.getStats();
        const messages = this.rabbitMQService.getMessageLog(100);
        const queueStats = {};
        for (const queue of this.rabbitMQService.getQueues()) {
            queueStats[queue] = { published: 0, consumed: 0, failed: 0 };
        }
        for (const msg of messages) {
            if (queueStats[msg.queue]) {
                if (msg.status === 'published')
                    queueStats[msg.queue].published++;
                else if (msg.status === 'consumed')
                    queueStats[msg.queue].consumed++;
                else if (msg.status === 'failed')
                    queueStats[msg.queue].failed++;
            }
        }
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
    buildTimeSeries(messages) {
        const now = Date.now();
        const buckets = {};
        for (let i = 9; i >= 0; i--) {
            buckets[i] = { published: 0, consumed: 0 };
        }
        for (const msg of messages) {
            const age = now - new Date(msg.timestamp).getTime();
            const bucket = Math.floor(age / 6000);
            if (bucket >= 0 && bucket < 10) {
                if (msg.status === 'published')
                    buckets[bucket].published++;
                else if (msg.status === 'consumed')
                    buckets[bucket].consumed++;
            }
        }
        return Object.entries(buckets)
            .sort(([a], [b]) => Number(b) - Number(a))
            .map(([key, val], i) => ({
            label: `${(9 - i) * 6}s`,
            ...val,
        }));
    }
};
exports.StatsController = StatsController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StatsController.prototype, "getStats", null);
exports.StatsController = StatsController = __decorate([
    (0, common_1.Controller)('stats'),
    __metadata("design:paramtypes", [rabbitmq_service_1.RabbitMQService])
], StatsController);
//# sourceMappingURL=stats.controller.js.map