import type { Metric, MultiMetric, MetricsDataSource } from "./types.js";

/**
 * Collect all metrics from the data source and process runtime.
 * Returns an array of Metric and MultiMetric objects ready for serialization.
 */
export function collectMetrics(
  source: MetricsDataSource,
): Array<Metric | MultiMetric> {
  const metrics: Array<Metric | MultiMetric> = [];

  // --- System (from process) ---
  metrics.push({
    name: "openclaw_process_uptime_seconds",
    help: "Process uptime in seconds",
    type: "gauge",
    value: process.uptime(),
  });

  const mem = process.memoryUsage();
  metrics.push({
    name: "openclaw_process_memory_rss_bytes",
    help: "Resident set size in bytes",
    type: "gauge",
    value: mem.rss,
  });
  metrics.push({
    name: "openclaw_process_memory_heap_used_bytes",
    help: "V8 heap used in bytes",
    type: "gauge",
    value: mem.heapUsed,
  });
  metrics.push({
    name: "openclaw_process_memory_heap_total_bytes",
    help: "V8 heap total in bytes",
    type: "gauge",
    value: mem.heapTotal,
  });

  // --- WebSocket Connections ---
  if (source.getWsStats) {
    const ws = source.getWsStats();
    metrics.push({
      name: "openclaw_ws_connections_active",
      help: "Current active WebSocket client connections",
      type: "gauge",
      value: ws.activeConnections,
    });
    metrics.push({
      name: "openclaw_ws_buffered_bytes_total",
      help: "Total buffered bytes across all WebSocket clients",
      type: "gauge",
      value: ws.bufferedBytesTotal,
    });
    metrics.push({
      name: "openclaw_broadcast_events_total",
      help: "Total broadcast events sent",
      type: "counter",
      value: ws.broadcastEventsTotal,
    });
  }

  // --- Token Usage ---
  if (source.getTokenUsage) {
    const tokens = source.getTokenUsage();
    metrics.push({
      name: "openclaw_tokens_input_total",
      help: "Cumulative input tokens consumed",
      type: "counter",
      value: tokens.inputTotal,
    });
    metrics.push({
      name: "openclaw_tokens_output_total",
      help: "Cumulative output tokens generated",
      type: "counter",
      value: tokens.outputTotal,
    });
    metrics.push({
      name: "openclaw_tokens_cache_read_total",
      help: "Cumulative cache read tokens",
      type: "counter",
      value: tokens.cacheReadTotal,
    });
    metrics.push({
      name: "openclaw_tokens_cache_write_total",
      help: "Cumulative cache write tokens",
      type: "counter",
      value: tokens.cacheWriteTotal,
    });
  }

  // --- Sessions & Chat Runs ---
  if (source.getSessionStats) {
    const sessions = source.getSessionStats();
    metrics.push({
      name: "openclaw_sessions_active",
      help: "Number of active sessions",
      type: "gauge",
      value: sessions.activeSessions,
    });
    metrics.push({
      name: "openclaw_chat_runs_active",
      help: "In-flight agent turns",
      type: "gauge",
      value: sessions.chatRunsActive,
    });
    metrics.push({
      name: "openclaw_chat_runs_total",
      help: "Total completed chat runs",
      type: "counter",
      value: sessions.chatRunsTotal,
    });
    metrics.push({
      name: "openclaw_chat_runs_aborted_total",
      help: "Total aborted chat runs",
      type: "counter",
      value: sessions.chatRunsAbortedTotal,
    });
    metrics.push({
      name: "openclaw_chat_run_buffers_active",
      help: "Chat runs with buffered output",
      type: "gauge",
      value: sessions.chatRunBuffersActive,
    });
  }

  // --- Processes & Subagents ---
  if (source.getProcessStats) {
    const procs = source.getProcessStats();
    metrics.push({
      name: "openclaw_bash_processes_running",
      help: "Running bash sessions",
      type: "gauge",
      value: procs.bashProcessesRunning,
    });
    metrics.push({
      name: "openclaw_bash_processes_finished",
      help: "Retained finished bash sessions",
      type: "gauge",
      value: procs.bashProcessesFinished,
    });
    metrics.push({
      name: "openclaw_subagents_active",
      help: "Active subagent runs",
      type: "gauge",
      value: procs.subagentsActive,
    });
  }

  // --- Queues & Buffers ---
  if (source.getQueueStats) {
    const queues = source.getQueueStats();
    metrics.push({
      name: "openclaw_followup_queues_active",
      help: "Number of active followup queues",
      type: "gauge",
      value: queues.followupQueuesActive,
    });
    metrics.push({
      name: "openclaw_followup_queue_depth_total",
      help: "Total items across all followup queues",
      type: "gauge",
      value: queues.followupQueueDepthTotal,
    });
    metrics.push({
      name: "openclaw_followup_queue_dropped_total",
      help: "Total dropped followup messages",
      type: "counter",
      value: queues.followupQueueDroppedTotal,
    });
    metrics.push({
      name: "openclaw_dedupe_cache_size",
      help: "Deduplication cache entries",
      type: "gauge",
      value: queues.dedupeCacheSize,
    });
  }

  // --- Health ---
  if (source.getHealthStats) {
    const health = source.getHealthStats();
    metrics.push({
      name: "openclaw_health_ok",
      help: "Overall health status (1 = ok, 0 = unhealthy)",
      type: "gauge",
      value: health.healthOk,
    });
    metrics.push({
      name: "openclaw_heartbeat_interval_seconds",
      help: "Heartbeat interval configuration in seconds",
      type: "gauge",
      value: health.heartbeatIntervalSeconds,
    });
    metrics.push({
      name: "openclaw_presence_entries",
      help: "System presence entry count",
      type: "gauge",
      value: health.presenceEntries,
    });

    if (health.channels.length > 0) {
      metrics.push({
        name: "openclaw_channels_connected",
        help: "Per-channel connection status (1 = connected, 0 = disconnected)",
        type: "gauge",
        values: health.channels.map((ch) => ({
          value: ch.connected,
          labels: { channel: ch.channel },
        })),
      } as MultiMetric);
    }

    metrics.push({
      name: "openclaw_provider_errors_total",
      help: "Total provider errors",
      type: "counter",
      value: health.providerErrorsTotal,
    });
  }

  return metrics;
}
