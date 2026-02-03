# Metrics Reference

All metrics use the `openclaw_` prefix. Process metrics are always collected; others require providing the corresponding data source getter.

## System

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_process_uptime_seconds` | gauge | Process uptime in seconds |
| `openclaw_process_memory_rss_bytes` | gauge | Resident set size in bytes |
| `openclaw_process_memory_heap_used_bytes` | gauge | V8 heap used in bytes |
| `openclaw_process_memory_heap_total_bytes` | gauge | V8 heap total in bytes |

**Source:** Collected automatically from `process.uptime()` and `process.memoryUsage()`.

## WebSocket Connections

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_ws_connections_active` | gauge | Current active WebSocket client connections |
| `openclaw_ws_buffered_bytes_total` | gauge | Total buffered bytes across all WebSocket clients |
| `openclaw_broadcast_events_total` | counter | Total broadcast events sent |

**Source:** `getWsStats()`

## Token Usage

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_tokens_input_total` | counter | Cumulative input tokens consumed |
| `openclaw_tokens_output_total` | counter | Cumulative output tokens generated |
| `openclaw_tokens_cache_read_total` | counter | Cumulative cache read tokens |
| `openclaw_tokens_cache_write_total` | counter | Cumulative cache write tokens |

**Source:** `getTokenUsage()`

## Sessions & Chat Runs

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_sessions_active` | gauge | Number of active sessions |
| `openclaw_chat_runs_active` | gauge | In-flight agent turns |
| `openclaw_chat_runs_total` | counter | Total completed chat runs |
| `openclaw_chat_runs_aborted_total` | counter | Total aborted chat runs |
| `openclaw_chat_run_buffers_active` | gauge | Chat runs with buffered output |

**Source:** `getSessionStats()`

## Processes & Subagents

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_bash_processes_running` | gauge | Running bash sessions |
| `openclaw_bash_processes_finished` | gauge | Retained finished bash sessions |
| `openclaw_subagents_active` | gauge | Active subagent runs |

**Source:** `getProcessStats()`

## Queues & Buffers

| Metric | Type | Description |
|--------|------|-------------|
| `openclaw_followup_queues_active` | gauge | Number of active followup queues |
| `openclaw_followup_queue_depth_total` | gauge | Total items across all followup queues |
| `openclaw_followup_queue_dropped_total` | counter | Total dropped followup messages |
| `openclaw_dedupe_cache_size` | gauge | Deduplication cache entries |

**Source:** `getQueueStats()`

## Health

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `openclaw_health_ok` | gauge | | Overall health status (1 = ok, 0 = unhealthy) |
| `openclaw_heartbeat_interval_seconds` | gauge | | Heartbeat interval configuration in seconds |
| `openclaw_presence_entries` | gauge | | System presence entry count |
| `openclaw_channels_connected` | gauge | `channel` | Per-channel connection status (1 = connected, 0 = disconnected) |
| `openclaw_provider_errors_total` | counter | | Total provider errors |

**Source:** `getHealthStats()`
