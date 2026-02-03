import { describe, it, expect } from "vitest";
import {
  serializeMetric,
  serializeMultiMetric,
  serializeRegistry,
} from "../src/serializer.js";

describe("serializeMetric", () => {
  it("serializes a simple gauge", () => {
    const result = serializeMetric(
      "openclaw_process_uptime_seconds",
      "Process uptime in seconds",
      "gauge",
      123.45,
    );
    expect(result).toBe(
      `# HELP openclaw_process_uptime_seconds Process uptime in seconds\n` +
        `# TYPE openclaw_process_uptime_seconds gauge\n` +
        `openclaw_process_uptime_seconds 123.45`,
    );
  });

  it("serializes a counter with labels", () => {
    const result = serializeMetric(
      "openclaw_tokens_input_total",
      "Cumulative input tokens",
      "counter",
      5000,
      { model: "claude-3", tenant: "user-42" },
    );
    expect(result).toContain('model="claude-3"');
    expect(result).toContain('tenant="user-42"');
    expect(result).toContain("5000");
    expect(result).toContain("# TYPE openclaw_tokens_input_total counter");
  });

  it("handles NaN value", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", NaN);
    expect(result).toContain("test_metric NaN");
  });

  it("handles +Infinity value", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", Infinity);
    expect(result).toContain("test_metric +Inf");
  });

  it("handles -Infinity value", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", -Infinity);
    expect(result).toContain("test_metric -Inf");
  });

  it("handles zero value", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", 0);
    expect(result).toContain("test_metric 0");
  });

  it("escapes backslash in label values", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", 1, {
      path: "C:\\Users\\test",
    });
    expect(result).toContain('path="C:\\\\Users\\\\test"');
  });

  it("escapes double quotes in label values", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", 1, {
      name: 'say "hello"',
    });
    expect(result).toContain('name="say \\"hello\\""');
  });

  it("escapes newlines in label values", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", 1, {
      msg: "line1\nline2",
    });
    expect(result).toContain('msg="line1\\nline2"');
  });

  it("returns empty label string when no labels provided", () => {
    const result = serializeMetric("test_metric", "Test", "gauge", 42);
    expect(result).toContain("test_metric 42");
    expect(result).not.toContain("{");
  });
});

describe("serializeMultiMetric", () => {
  it("serializes multiple label combinations", () => {
    const result = serializeMultiMetric({
      name: "openclaw_channels_connected",
      help: "Per-channel connection status",
      type: "gauge",
      values: [
        { value: 1, labels: { channel: "whatsapp" } },
        { value: 0, labels: { channel: "telegram" } },
      ],
    });
    expect(result).toContain("# HELP openclaw_channels_connected");
    expect(result).toContain("# TYPE openclaw_channels_connected gauge");
    expect(result).toContain('openclaw_channels_connected{channel="whatsapp"} 1');
    expect(result).toContain('openclaw_channels_connected{channel="telegram"} 0');
  });

  it("only writes HELP and TYPE once for multiple values", () => {
    const result = serializeMultiMetric({
      name: "test_multi",
      help: "Multi metric",
      type: "gauge",
      values: [
        { value: 1, labels: { a: "1" } },
        { value: 2, labels: { a: "2" } },
        { value: 3, labels: { a: "3" } },
      ],
    });
    const helpCount = (result.match(/# HELP/g) || []).length;
    const typeCount = (result.match(/# TYPE/g) || []).length;
    expect(helpCount).toBe(1);
    expect(typeCount).toBe(1);
  });
});

describe("serializeRegistry", () => {
  it("serializes mixed single and multi metrics", () => {
    const result = serializeRegistry([
      {
        name: "single_metric",
        help: "A single metric",
        type: "gauge" as const,
        value: 42,
      },
      {
        name: "multi_metric",
        help: "A multi metric",
        type: "gauge" as const,
        values: [
          { value: 1, labels: { a: "x" } },
          { value: 2, labels: { a: "y" } },
        ],
      },
    ]);
    expect(result).toContain("single_metric 42");
    expect(result).toContain('multi_metric{a="x"} 1');
    expect(result).toContain('multi_metric{a="y"} 2');
  });

  it("ends with a newline", () => {
    const result = serializeRegistry([
      { name: "test", help: "Test", type: "gauge" as const, value: 1 },
    ]);
    expect(result.endsWith("\n")).toBe(true);
  });

  it("handles empty registry", () => {
    const result = serializeRegistry([]);
    expect(result).toBe("\n");
  });
});
