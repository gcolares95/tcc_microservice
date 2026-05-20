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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagesController = void 0;
const common_1 = require("@nestjs/common");
const rabbitmq_service_1 = require("../rabbitmq/rabbitmq.service");
const class_validator_1 = require("class-validator");
class PublishMessageDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PublishMessageDto.prototype, "queue", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], PublishMessageDto.prototype, "payload", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], PublishMessageDto.prototype, "exchange", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], PublishMessageDto.prototype, "routingKey", void 0);
let MessagesController = class MessagesController {
    constructor(rabbitMQService) {
        this.rabbitMQService = rabbitMQService;
    }
    async publish(dto) {
        const record = await this.rabbitMQService.publishMessage(dto.queue, dto.payload, dto.exchange, dto.routingKey);
        return { success: true, message: record };
    }
    getLog(limit) {
        return {
            messages: this.rabbitMQService.getMessageLog(limit ? parseInt(limit) : 50),
        };
    }
    getQueues() {
        return { queues: this.rabbitMQService.getQueues() };
    }
    getExchanges() {
        return { exchanges: this.rabbitMQService.getExchanges() };
    }
    async simulate(body) {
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
};
exports.MessagesController = MessagesController;
__decorate([
    (0, common_1.Post)('publish'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PublishMessageDto]),
    __metadata("design:returntype", Promise)
], MessagesController.prototype, "publish", null);
__decorate([
    (0, common_1.Get)('log'),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], MessagesController.prototype, "getLog", null);
__decorate([
    (0, common_1.Get)('queues'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MessagesController.prototype, "getQueues", null);
__decorate([
    (0, common_1.Get)('exchanges'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MessagesController.prototype, "getExchanges", null);
__decorate([
    (0, common_1.Post)('simulate'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesController.prototype, "simulate", null);
exports.MessagesController = MessagesController = __decorate([
    (0, common_1.Controller)('messages'),
    __metadata("design:paramtypes", [rabbitmq_service_1.RabbitMQService])
], MessagesController);
//# sourceMappingURL=messages.controller.js.map