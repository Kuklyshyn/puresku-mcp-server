#!/usr/bin/env node

import { createInterface } from "node:readline";

const VERSION = "1.0.0";
const DEFAULT_ENDPOINT = "https://puresku.com/mcp";

const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
  process.stdout.write(`puresku-mcp-server ${VERSION}\n`);
  process.exit(0);
}

if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write(
    [
      `puresku-mcp-server v${VERSION}`,
      "",
      "Stdio-to-Streamable-HTTP bridge for the PureSKU MCP server.",
      "Connects Claude Desktop, Cursor, Windsurf, and MCP clients to https://puresku.com/mcp.",
      "",
      "Environment variables:",
      "  PURESKU_API_TOKEN   Bearer token from your PureSKU account (required for stdio bridge)",
      "  PURESKU_MCP_URL     Override MCP endpoint (default: https://puresku.com/mcp)",
      "",
      "Note: Claude.ai and Claude Desktop also support the hosted remote MCP URL directly:",
      "  https://puresku.com/mcp",
      "",
      "Docs: https://puresku.com/integrations/claude",
      "",
    ].join("\n")
  );
  process.exit(0);
}

const endpoint = (process.env.PURESKU_MCP_URL || DEFAULT_ENDPOINT).trim();
const token = (process.env.PURESKU_API_TOKEN || "").trim();

let sessionId = null;

function sendJson(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function sendError(id, code, message) {
  if (id === undefined || id === null) return;
  sendJson({
    jsonrpc: "2.0",
    id,
    error: { code, message },
  });
}

async function parseSseAndEmit(response) {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const rawEvent = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const dataLines = rawEvent
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart());
      const payload = dataLines.join("\n").trim();
      if (!payload) continue;
      try {
        const parsed = JSON.parse(payload);
        sendJson(parsed);
      } catch {
        // Ignore non-JSON SSE heartbeat/comments
      }
    }
  }
}

async function forwardMessage(rawLine) {
  let msg;
  try {
    msg = JSON.parse(rawLine);
  } catch {
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `puresku-mcp-server/${VERSION}`,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (sessionId) {
    headers["mcp-session-id"] = sessionId;
  }

  let res;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(msg),
    });
  } catch (err) {
    sendError(
      msg.id,
      -32000,
      `Could not reach ${endpoint}: ${err instanceof Error ? err.message : String(err)}`
    );
    return;
  }

  const nextSession = res.headers.get("mcp-session-id");
  if (nextSession) sessionId = nextSession;

  if (res.status === 202 || res.status === 204) {
    return;
  }

  if (!res.ok) {
    const bodyText = (await res.text()).slice(0, 400);
    const hint =
      res.status === 401
        ? " Authentication required: set PURESKU_API_TOKEN or connect directly to https://puresku.com/mcp via OAuth."
        : "";
    sendError(msg.id, -32001, `PureSKU MCP returned HTTP ${res.status}.${hint} ${bodyText}`.trim());
    return;
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/event-stream")) {
    await parseSseAndEmit(res);
    return;
  }

  const text = await res.text();
  if (!text.trim()) return;
  try {
    sendJson(JSON.parse(text));
  } catch {
    sendError(msg.id, -32700, "Invalid JSON response from PureSKU MCP server.");
  }
}

const rl = createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

let queue = Promise.resolve();
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  queue = queue.then(() => forwardMessage(trimmed)).catch((err) => {
    process.stderr.write(`puresku-mcp-server error: ${err instanceof Error ? err.message : String(err)}\n`);
  });
});

rl.on("close", () => {
  queue.finally(() => process.exit(0));
});
