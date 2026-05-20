# 🐇 RabbitMQ Dashboard

Dashboard de monitoramento em tempo real para RabbitMQ com **NestJS** (backend) + **Next.js** (frontend) + **WebSockets**.

## 🏗️ Arquitetura

```
┌─────────────────┐     WebSocket      ┌─────────────────┐
│  Next.js :3000  │ ◄─────────────────►│  NestJS  :3001  │
│  (Dashboard)    │     REST API        │  (Backend)      │
└─────────────────┘                     └────────┬────────┘ 
                                                  │ AMQP
                                         ┌────────▼────────┐
                                         │ RabbitMQ :5672  │
                                         │ Mgmt UI :15672  │
                                         └─────────────────┘
```

## ⚡ Quick Start

### Com Docker (recomendado)

```bash
# Clone e entre na pasta
cd rabbitmq-dashboard

# Suba tudo
docker-compose up -d

# Acompanhe os logs
docker-compose logs -f
```

Acesse:
- **Dashboard:** http://localhost:3000
- **API Backend:** http://localhost:3001
- **RabbitMQ Management:** http://localhost:15672 (admin / admin123)

---

### Sem Docker (dev local)

#### 1. Inicie o RabbitMQ

```bash
docker run -d --name rabbitmq \
  -p 5672:5672 -p 15672:15672 \
  -e RABBITMQ_DEFAULT_USER=admin \
  -e RABBITMQ_DEFAULT_PASS=admin123 \
  rabbitmq:3.12-management
```

#### 2. Backend (NestJS)

```bash
cd backend
npm install
npm run start:dev
# Rodando em http://localhost:3001
```

#### 3. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
# Rodando em http://localhost:3000
```

---

## 📡 API Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET`  | `/stats` | Estatísticas gerais |
| `GET`  | `/messages/log` | Log de mensagens |
| `GET`  | `/messages/queues` | Lista de filas |
| `GET`  | `/messages/exchanges` | Lista de exchanges |
| `POST` | `/messages/publish` | Publicar mensagem |
| `POST` | `/messages/simulate` | Simular N mensagens |

### Publicar mensagem via curl

```bash
curl -X POST http://localhost:3001/messages/publish \
  -H "Content-Type: application/json" \
  -d '{
    "queue": "orders",
    "payload": {
      "type": "order.created",
      "product": "Widget Pro",
      "amount": 299
    }
  }'
```

### Simular tráfego

```bash
curl -X POST http://localhost:3001/messages/simulate \
  -H "Content-Type: application/json" \
  -d '{ "count": 20 }'
```

---

## 🔌 WebSocket Events

O frontend se conecta via Socket.IO em `ws://localhost:3001`.

| Evento | Direção | Descrição |
|--------|---------|-----------|
| `stats:update` | Server → Client | Estatísticas em tempo real (2s) |
| `messages:update` | Server → Client | Lista inicial de mensagens |
| `message:new` | Server → Client | Nova mensagem publicada/consumida |
| `rabbitmq:connected` | Server → Client | Status da conexão RabbitMQ |

---

## 🗂️ Estrutura do Projeto

```
rabbitmq-dashboard/
├── docker-compose.yml
├── backend/                    # NestJS
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── rabbitmq/
│   │   │   ├── rabbitmq.service.ts   # Conexão AMQP, publish/consume
│   │   │   └── rabbitmq.module.ts
│   │   ├── messages/
│   │   │   ├── messages.controller.ts # REST endpoints
│   │   │   └── messages.module.ts
│   │   ├── stats/
│   │   │   ├── stats.controller.ts    # Métricas
│   │   │   └── stats.module.ts
│   │   └── events/
│   │       ├── events.gateway.ts      # WebSocket gateway
│   │       └── events.module.ts
│   └── package.json
└── frontend/                   # Next.js
    ├── src/
    │   ├── pages/
    │   │   ├── _app.tsx
    │   │   └── index.tsx              # Dashboard principal
    │   ├── hooks/
    │   │   └── useSocket.ts           # Hook WebSocket
    │   ├── lib/
    │   │   └── api.ts                 # REST client
    │   └── styles/
    │       └── globals.css
    └── package.json
```

---

## 🐰 Filas Configuradas

| Fila | Exchange | Routing Keys |
|------|----------|--------------|
| `orders` | `orders.exchange` | `order.created`, `order.updated` |
| `notifications` | `notifications.exchange` | `notify.email`, `notify.sms` |
| `payments` | `payments.exchange` | `payment.process` |
| `analytics` | — | direto na fila |
| `emails` | — | direto na fila |

---

## 🛠️ Variáveis de Ambiente

### Backend
```env
RABBITMQ_URL=amqp://admin:admin123@localhost:5672
PORT=3001
NODE_ENV=development
```

### Frontend
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```
