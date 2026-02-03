import type { Metric, MetricType, MultiMetric } from "./types.js";

/**
 * Escape a label value for Prometheus text format.
 * Backslash, double-quote, and newline must be escaped.
 */
function escapeLabelValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n");
}

/**
 * Format a numeric value for Prometheus output.
 * Handles NaN, +Inf, -Inf as required by the spec.
 */
function formatValue(value: number): string {
  if (Number.isNaN(value)) return "NaN";
  if (value === Infinity) return "+Inf";
  if (value === -Infinity) return "-Inf";
  return String(value);
}

/**
 * Format labels as Prometheus label string: {key="value",key2="value2"}
 * Returns empty string if no labels.
 */
function formatLabels(labels?: Record<string, string>): string {
  if (!labels || Object.keys(labels).length === 0) return "";
  const pairs = Object.entries(labels)
    .map(([k, v]) => `${k}="${escapeLabelValue(v)}"`)
    .join(",");
  return `{${pairs}}`;
}

/**
 * Serialize a single metric (with optional labels) into Prometheus text format lines.
 */
export function serializeMetric(
  name: string,
  help: string,
  type: MetricType,
  value: number,
  labels?: Record<string, string>,
): string {
  const lines: string[] = [];
  lines.push(`# HELP ${name} ${help}`);
  lines.push(`# TYPE ${name} ${type}`);
  lines.push(`${name}${formatLabels(labels)} ${formatValue(value)}`);
  return lines.join("\n");
}

/**
 * Serialize a multi-value metric (multiple label combinations) into Prometheus text format.
 */
export function serializeMultiMetric(metric: MultiMetric): string {
  const lines: string[] = [];
  lines.push(`# HELP ${metric.name} ${metric.help}`);
  lines.push(`# TYPE ${metric.name} ${metric.type}`);
  for (const entry of metric.values) {
    lines.push(
      `${metric.name}${formatLabels(entry.labels)} ${formatValue(entry.value)}`,
    );
  }
  return lines.join("\n");
}

/**
 * Serialize an array of metrics into a full Prometheus text exposition.
 * Handles both single-value Metric and multi-value MultiMetric.
 */
export function serializeRegistry(
  metrics: Array<Metric | MultiMetric>,
): string {
  const blocks: string[] = [];
  for (const m of metrics) {
    if ("values" in m) {
      blocks.push(serializeMultiMetric(m));
    } else {
      blocks.push(serializeMetric(m.name, m.help, m.type, m.value, m.labels));
    }
  }
  // Prometheus text format ends with a newline
  return blocks.join("\n") + "\n";
}
