import type { IncomingMessage, ServerResponse } from "node:http";
import type { MetricsDataSource } from "./types.js";
import { collectMetrics } from "./collector.js";
import { serializeRegistry } from "./serializer.js";

const CONTENT_TYPE = "text/plain; version=0.0.4; charset=utf-8";

/**
 * Create an HTTP handler that serves Prometheus metrics at `/metrics`.
 *
 * Returns a function with the signature:
 *   (req: IncomingMessage, res: ServerResponse) => Promise<boolean>
 *
 * The handler returns `true` if it served the request (path was `/metrics`),
 * or `false` if the path didn't match (so the caller can chain other handlers).
 *
 * @example
 * ```ts
 * const metricsHandler = createMetricsHandler({
 *   getWsStats: () => ({ activeConnections: 5, bufferedBytesTotal: 0, broadcastEventsTotal: 42 }),
 *   getTokenUsage: () => ({ inputTotal: 1000, outputTotal: 500, cacheReadTotal: 200, cacheWriteTotal: 100 }),
 * });
 *
 * // In your HTTP server:
 * if (await metricsHandler(req, res)) return;
 * // ...handle other routes
 * ```
 */
export function createMetricsHandler(
  source: MetricsDataSource,
): (req: IncomingMessage, res: ServerResponse) => Promise<boolean> {
  return async (req: IncomingMessage, res: ServerResponse): Promise<boolean> => {
    // Parse the URL path, stripping query strings
    const url = req.url ?? "/";
    const path = url.split("?")[0];

    if (path !== "/metrics" || req.method !== "GET") {
      return false;
    }

    const metrics = collectMetrics(source);
    const body = serializeRegistry(metrics);

    res.writeHead(200, {
      "Content-Type": CONTENT_TYPE,
      "Content-Length": Buffer.byteLength(body),
    });
    res.end(body);

    return true;
  };
}
