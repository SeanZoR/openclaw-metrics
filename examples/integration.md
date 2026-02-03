# Integrating openclaw-metrics into an OpenClaw Gateway

## Step 1: Install

```bash
npm install openclaw-metrics
```

## Step 2: Create the handler

In your gateway's HTTP server setup, create the metrics handler with your data sources:

```typescript
import { createMetricsHandler } from "openclaw-metrics";
import type { MetricsDataSource } from "openclaw-metrics";

// Wire up your data sources — implement only what you have
const dataSource: MetricsDataSource = {
  getWsStats: () => ({
    activeConnections: wss.clients.size,
    bufferedBytesTotal: [...wss.clients].reduce(
      (sum, c) => sum + c.bufferedAmount,
      0,
    ),
    broadcastEventsTotal: gateway.broadcastSeq,
  }),

  getTokenUsage: () => ({
    inputTotal: tokenTracker.totals.input,
    outputTotal: tokenTracker.totals.output,
    cacheReadTotal: tokenTracker.totals.cacheRead,
    cacheWriteTotal: tokenTracker.totals.cacheWrite,
  }),

  getSessionStats: () => ({
    activeSessions: sessionManager.activeSessions.size,
    chatRunsActive: runManager.activeRuns.size,
    chatRunsTotal: runManager.totalCompleted,
    chatRunsAbortedTotal: runManager.totalAborted,
    chatRunBuffersActive: runManager.bufferedRuns.size,
  }),

  getProcessStats: () => ({
    bashProcessesRunning: processManager.running.size,
    bashProcessesFinished: processManager.finished.size,
    subagentsActive: subagentManager.active.size,
  }),

  getQueueStats: () => ({
    followupQueuesActive: followupManager.activeQueues.size,
    followupQueueDepthTotal: followupManager.totalDepth(),
    followupQueueDroppedTotal: followupManager.droppedCount,
    dedupeCacheSize: dedupeCache.size,
  }),

  getHealthStats: () => ({
    healthOk: gateway.isHealthy() ? 1 : 0,
    heartbeatIntervalSeconds: config.heartbeatInterval / 1000,
    presenceEntries: presence.entries.size,
    channels: [
      { channel: "whatsapp", connected: whatsapp.isConnected() ? 1 : 0 },
      { channel: "telegram", connected: telegram.isConnected() ? 1 : 0 },
    ],
    providerErrorsTotal: errorTracker.providerErrors,
  }),
};

const metricsHandler = createMetricsHandler(dataSource);
```

## Step 3: Add to your handler chain

In the HTTP request handler (where OpenClaw routes `/health`, `/connect`, etc.):

```typescript
async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  // Metrics endpoint — add before other handlers
  if (await metricsHandler(req, res)) return;

  // ... existing handlers
  if (req.url === "/health") {
    // ...
  }
}
```

## Step 4: Configure Prometheus

Add a scrape target to your `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: "openclaw"
    scrape_interval: 15s
    static_configs:
      - targets: ["localhost:9000"]
```

If you run multiple containers, use service discovery or list all ports:

```yaml
scrape_configs:
  - job_name: "openclaw"
    scrape_interval: 15s
    static_configs:
      - targets:
          - "localhost:9000"
          - "localhost:9001"
          - "localhost:9002"
```

## Step 5: Import Grafana Dashboard

1. Open Grafana → Dashboards → Import
2. Upload `grafana/openclaw-dashboard.json`
3. Select your Prometheus data source
4. Done — all panels should populate immediately

## Verify

```bash
curl -s http://localhost:9000/metrics | head -20
```

You should see output like:

```
# HELP openclaw_process_uptime_seconds Process uptime in seconds
# TYPE openclaw_process_uptime_seconds gauge
openclaw_process_uptime_seconds 3421.5
# HELP openclaw_process_memory_rss_bytes Resident set size in bytes
# TYPE openclaw_process_memory_rss_bytes gauge
openclaw_process_memory_rss_bytes 85983232
...
```
