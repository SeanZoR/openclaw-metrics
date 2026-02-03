/**
 * Prometheus metric types.
 */
export type MetricType = "gauge" | "counter";

/**
 * A single Prometheus metric with optional labels.
 */
export interface Metric {
  name: string;
  help: string;
  type: MetricType;
  value: number;
  labels?: Record<string, string>;
}

/**
 * A metric that may have multiple label combinations (e.g. per-channel status).
 */
export interface MultiMetric {
  name: string;
  help: string;
  type: MetricType;
  values: Array<{ value: number; labels: Record<string, string> }>;
}

/**
 * WebSocket connection stats.
 */
export interface WsStats {
  activeConnections: number;
  bufferedBytesTotal: number;
  broadcastEventsTotal: number;
}

/**
 * Token usage counters.
 */
export interface TokenUsage {
  inputTotal: number;
  outputTotal: number;
  cacheReadTotal: number;
  cacheWriteTotal: number;
}

/**
 * Session and chat run stats.
 */
export interface SessionStats {
  activeSessions: number;
  chatRunsActive: number;
  chatRunsTotal: number;
  chatRunsAbortedTotal: number;
  chatRunBuffersActive: number;
}

/**
 * Process (bash) and subagent stats.
 */
export interface ProcessStats {
  bashProcessesRunning: number;
  bashProcessesFinished: number;
  subagentsActive: number;
}

/**
 * Queue and buffer stats.
 */
export interface QueueStats {
  followupQueuesActive: number;
  followupQueueDepthTotal: number;
  followupQueueDroppedTotal: number;
  dedupeCacheSize: number;
}

/**
 * Channel connection status (per-channel).
 */
export interface ChannelStatus {
  channel: string;
  connected: number;
}

/**
 * Health and system presence stats.
 */
export interface HealthStats {
  healthOk: number;
  heartbeatIntervalSeconds: number;
  presenceEntries: number;
  channels: ChannelStatus[];
  providerErrorsTotal: number;
}

/**
 * Data source interface for collecting metrics from OpenClaw internals.
 * Each getter returns the current snapshot of that data category.
 * All methods are optional — omit any your setup doesn't have.
 */
export interface MetricsDataSource {
  getWsStats?: () => WsStats;
  getTokenUsage?: () => TokenUsage;
  getSessionStats?: () => SessionStats;
  getProcessStats?: () => ProcessStats;
  getQueueStats?: () => QueueStats;
  getHealthStats?: () => HealthStats;
}
