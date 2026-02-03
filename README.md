# openclaw-metrics

Zero-dependency Prometheus `/metrics` endpoint for [OpenClaw](https://github.com/SeanZoR/openclaw) gateway servers.

Drop it into any OpenClaw (Clawdbot) gateway and get instant observability — scrape with Prometheus, visualize with Grafana, alert on anything.

## Features

- **Zero dependencies** — no `prom-client`, no bloat. Pure TypeScript Prometheus text format serializer.
- **30 metrics** across 7 categories: system, WebSocket, tokens, sessions, processes, queues, health
- **Dependency injection** — provide getter functions for your data, works with any OpenClaw version
- **Drop-in HTTP handler** — follows OpenClaw's handler chain pattern, returns `true`/`false`
- **Pre-built Grafana dashboard** — import `grafana/openclaw-dashboard.json` and go

## Install

```bash
npm install openclaw-metrics
```

Or install from git:

```bash
npm install github:SeanZoR/openclaw-metrics
```

## Quick Start

```typescript
import { createMetricsHandler } from "openclaw-metrics";

const metricsHandler = createMetricsHandler({
  getWsStats: () => ({
    activeConnections: server.clients.size,
    bufferedBytesTotal: getTotalBuffered(),
    broadcastEventsTotal: broadcastCounter,
  }),
  getTokenUsage: () => ({
    inputTotal: tokenTracker.input,
    outputTotal: tokenTracker.output,
    cacheReadTotal: tokenTracker.cacheRead,
    cacheWriteTotal: tokenTracker.cacheWrite,
  }),
  // ... add more data sources as needed
});

// In your HTTP server handler chain:
if (await metricsHandler(req, res)) return;
```

Then scrape it:

```bash
curl http://localhost:9000/metrics
```

## Data Source Interface

All methods on `MetricsDataSource` are optional. Only implement what you have:

```typescript
interface MetricsDataSource {
  getWsStats?: () => WsStats;
  getTokenUsage?: () => TokenUsage;
  getSessionStats?: () => SessionStats;
  getProcessStats?: () => ProcessStats;
  getQueueStats?: () => QueueStats;
  getHealthStats?: () => HealthStats;
}
```

Process metrics (uptime, memory) are always collected automatically from Node.js `process`.

## Metrics Reference

See [docs/metrics-reference.md](docs/metrics-reference.md) for the full list of all 30 metrics with descriptions and types.

## Grafana Dashboard

Import `grafana/openclaw-dashboard.json` into your Grafana instance for a ready-to-use dashboard with panels for:

- Token usage over time
- Active sessions and chat runs
- Memory and process stats
- Queue depth and health status
- Per-channel connection status

## Integration Guide

See [examples/integration.md](examples/integration.md) for step-by-step instructions on integrating into an OpenClaw gateway server.

## API

### `createMetricsHandler(source: MetricsDataSource)`

Returns an async HTTP handler function:

```typescript
(req: IncomingMessage, res: ServerResponse) => Promise<boolean>
```

- Returns `true` if it handled the request (`GET /metrics`)
- Returns `false` for all other paths/methods (so you can chain handlers)

### `collectMetrics(source: MetricsDataSource)`

Lower-level: returns an array of `Metric | MultiMetric` objects. Useful if you want to post-process or filter metrics before serializing.

### `serializeRegistry(metrics: Array<Metric | MultiMetric>)`

Serialize metrics to Prometheus text format string.

## License

MIT
