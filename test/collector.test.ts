import { describe, it, expect } from "vitest";
import { collectMetrics } from "../src/collector.js";
import type { MetricsDataSource } from "../src/types.js";

function createFullDataSource(): MetricsDataSource {
  return {
    getWsStats: () => ({
      activeConnections: 3,
      bufferedBytesTotal: 1024,
      broadcastEventsTotal: 99,
    }),
    getTokenUsage: () => ({
      inputTotal: 50000,
      outputTotal: 25000,
      cacheReadTotal: 10000,
      cacheWriteTotal: 5000,
    }),
    getSessionStats: () => ({
      activeSessions: 7,
      chatRunsActive: 2,
      chatRunsTotal: 150,
      chatRunsAbortedTotal: 3,
      chatRunBuffersActive: 1,
    }),
    getProcessStats: () => ({
      bashProcessesRunning: 4,
      bashProcessesFinished: 12,
      subagentsActive: 1,
    }),
    getQueueStats: () => ({
      followupQueuesActive: 2,
      followupQueueDepthTotal: 8,
      followupQueueDroppedTotal: 1,
      dedupeCacheSize: 50,
    }),
    getHealthStats: () => ({
      healthOk: 1,
      heartbeatIntervalSeconds: 30,
      presenceEntries: 5,
      channels: [
        { channel: "whatsapp", connected: 1 },
        { channel: "telegram", connected: 1 },
      ],
      providerErrorsTotal: 0,
    }),
  };
}

describe("collectMetrics", () => {
  it("always includes process metrics", () => {
    const metrics = collectMetrics({});
    const names = metrics.map((m) => m.name);
    expect(names).toContain("openclaw_process_uptime_seconds");
    expect(names).toContain("openclaw_process_memory_rss_bytes");
    expect(names).toContain("openclaw_process_memory_heap_used_bytes");
    expect(names).toContain("openclaw_process_memory_heap_total_bytes");
  });

  it("process uptime is a positive number", () => {
    const metrics = collectMetrics({});
    const uptime = metrics.find(
      (m) => m.name === "openclaw_process_uptime_seconds",
    );
    expect(uptime).toBeDefined();
    expect("value" in uptime!).toBe(true);
    if ("value" in uptime!) {
      expect(uptime.value).toBeGreaterThan(0);
    }
  });

  it("collects all 30 metrics when full data source provided", () => {
    const source = createFullDataSource();
    const metrics = collectMetrics(source);

    // 4 process + 3 ws + 4 tokens + 5 sessions + 3 process + 4 queues
    // + 4 health single (healthOk, heartbeat, presence, providerErrors) + 1 channels multi = 28
    expect(metrics.length).toBe(28);
  });

  it("skips ws metrics when getWsStats not provided", () => {
    const metrics = collectMetrics({});
    const names = metrics.map((m) => m.name);
    expect(names).not.toContain("openclaw_ws_connections_active");
  });

  it("includes ws metrics when getWsStats provided", () => {
    const metrics = collectMetrics({
      getWsStats: () => ({
        activeConnections: 5,
        bufferedBytesTotal: 0,
        broadcastEventsTotal: 10,
      }),
    });
    const names = metrics.map((m) => m.name);
    expect(names).toContain("openclaw_ws_connections_active");
    expect(names).toContain("openclaw_ws_buffered_bytes_total");
    expect(names).toContain("openclaw_broadcast_events_total");
  });

  it("includes token metrics with correct values", () => {
    const metrics = collectMetrics({
      getTokenUsage: () => ({
        inputTotal: 1234,
        outputTotal: 567,
        cacheReadTotal: 89,
        cacheWriteTotal: 10,
      }),
    });
    const inputMetric = metrics.find(
      (m) => m.name === "openclaw_tokens_input_total",
    );
    expect(inputMetric).toBeDefined();
    if (inputMetric && "value" in inputMetric) {
      expect(inputMetric.value).toBe(1234);
    }
  });

  it("includes session metrics", () => {
    const metrics = collectMetrics({
      getSessionStats: () => ({
        activeSessions: 3,
        chatRunsActive: 1,
        chatRunsTotal: 50,
        chatRunsAbortedTotal: 2,
        chatRunBuffersActive: 0,
      }),
    });
    const names = metrics.map((m) => m.name);
    expect(names).toContain("openclaw_sessions_active");
    expect(names).toContain("openclaw_chat_runs_total");
  });

  it("includes process stats", () => {
    const metrics = collectMetrics({
      getProcessStats: () => ({
        bashProcessesRunning: 2,
        bashProcessesFinished: 5,
        subagentsActive: 0,
      }),
    });
    const bash = metrics.find(
      (m) => m.name === "openclaw_bash_processes_running",
    );
    expect(bash).toBeDefined();
    if (bash && "value" in bash) {
      expect(bash.value).toBe(2);
    }
  });

  it("includes queue stats", () => {
    const metrics = collectMetrics({
      getQueueStats: () => ({
        followupQueuesActive: 1,
        followupQueueDepthTotal: 3,
        followupQueueDroppedTotal: 0,
        dedupeCacheSize: 10,
      }),
    });
    const names = metrics.map((m) => m.name);
    expect(names).toContain("openclaw_followup_queues_active");
    expect(names).toContain("openclaw_dedupe_cache_size");
  });

  it("includes health stats with channel labels", () => {
    const metrics = collectMetrics({
      getHealthStats: () => ({
        healthOk: 1,
        heartbeatIntervalSeconds: 30,
        presenceEntries: 2,
        channels: [{ channel: "telegram", connected: 1 }],
        providerErrorsTotal: 0,
      }),
    });
    const channelMetric = metrics.find(
      (m) => m.name === "openclaw_channels_connected",
    );
    expect(channelMetric).toBeDefined();
    expect("values" in channelMetric!).toBe(true);
  });

  it("skips channels multi-metric when channels array is empty", () => {
    const metrics = collectMetrics({
      getHealthStats: () => ({
        healthOk: 1,
        heartbeatIntervalSeconds: 30,
        presenceEntries: 0,
        channels: [],
        providerErrorsTotal: 0,
      }),
    });
    const channelMetric = metrics.find(
      (m) => m.name === "openclaw_channels_connected",
    );
    expect(channelMetric).toBeUndefined();
  });

  it("all metrics have required fields", () => {
    const metrics = collectMetrics(createFullDataSource());
    for (const m of metrics) {
      expect(m.name).toBeTruthy();
      expect(m.help).toBeTruthy();
      expect(m.type).toMatch(/^(gauge|counter)$/);
      if ("values" in m) {
        expect(Array.isArray(m.values)).toBe(true);
        expect(m.values.length).toBeGreaterThan(0);
      } else {
        expect(typeof m.value).toBe("number");
      }
    }
  });
});
