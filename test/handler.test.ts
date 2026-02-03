import { describe, it, expect } from "vitest";
import { createMetricsHandler } from "../src/handler.js";
import type { IncomingMessage, ServerResponse } from "node:http";

function mockReq(method: string, url: string): IncomingMessage {
  return { method, url } as IncomingMessage;
}

function mockRes(): ServerResponse & {
  _statusCode: number;
  _headers: Record<string, string | number>;
  _body: string;
} {
  const res = {
    _statusCode: 0,
    _headers: {} as Record<string, string | number>,
    _body: "",
    writeHead(status: number, headers: Record<string, string | number>) {
      res._statusCode = status;
      Object.assign(res._headers, headers);
    },
    end(body: string) {
      res._body = body;
    },
  };
  return res as any;
}

const minimalSource = {
  getWsStats: () => ({
    activeConnections: 1,
    bufferedBytesTotal: 0,
    broadcastEventsTotal: 5,
  }),
};

describe("createMetricsHandler", () => {
  it("returns true and serves metrics for GET /metrics", async () => {
    const handler = createMetricsHandler(minimalSource);
    const req = mockReq("GET", "/metrics");
    const res = mockRes();

    const handled = await handler(req, res);

    expect(handled).toBe(true);
    expect(res._statusCode).toBe(200);
    expect(res._headers["Content-Type"]).toBe(
      "text/plain; version=0.0.4; charset=utf-8",
    );
    expect(res._body).toContain("openclaw_process_uptime_seconds");
    expect(res._body).toContain("openclaw_ws_connections_active");
  });

  it("returns false for non-matching paths", async () => {
    const handler = createMetricsHandler(minimalSource);

    expect(await handler(mockReq("GET", "/"), mockRes())).toBe(false);
    expect(await handler(mockReq("GET", "/health"), mockRes())).toBe(false);
    expect(await handler(mockReq("GET", "/api/metrics"), mockRes())).toBe(false);
  });

  it("returns false for POST /metrics", async () => {
    const handler = createMetricsHandler(minimalSource);
    const handled = await handler(mockReq("POST", "/metrics"), mockRes());
    expect(handled).toBe(false);
  });

  it("handles /metrics with query string", async () => {
    const handler = createMetricsHandler(minimalSource);
    const req = mockReq("GET", "/metrics?foo=bar");
    const res = mockRes();

    const handled = await handler(req, res);
    expect(handled).toBe(true);
    expect(res._statusCode).toBe(200);
  });

  it("sets Content-Length header", async () => {
    const handler = createMetricsHandler(minimalSource);
    const res = mockRes();
    await handler(mockReq("GET", "/metrics"), res);

    expect(res._headers["Content-Length"]).toBe(
      Buffer.byteLength(res._body),
    );
  });

  it("output is valid Prometheus text format", async () => {
    const handler = createMetricsHandler(minimalSource);
    const res = mockRes();
    await handler(mockReq("GET", "/metrics"), res);

    const lines = res._body.split("\n");
    for (const line of lines) {
      if (line === "") continue;
      // Each line should be a comment (# HELP or # TYPE) or a metric line
      const isComment = line.startsWith("#");
      const isMetric = /^[a-z_]+(\{.*\})?\s+/.test(line);
      expect(isComment || isMetric).toBe(true);
    }
  });

  it("works with empty data source", async () => {
    const handler = createMetricsHandler({});
    const res = mockRes();
    const handled = await handler(mockReq("GET", "/metrics"), res);

    expect(handled).toBe(true);
    expect(res._statusCode).toBe(200);
    // Should still have process metrics
    expect(res._body).toContain("openclaw_process_uptime_seconds");
    // Should not have ws metrics
    expect(res._body).not.toContain("openclaw_ws_connections_active");
  });

  it("handles undefined req.url gracefully", async () => {
    const handler = createMetricsHandler(minimalSource);
    const req = { method: "GET", url: undefined } as any;
    const res = mockRes();
    const handled = await handler(req, res);
    // undefined url defaults to "/" so should not match
    expect(handled).toBe(false);
  });
});
