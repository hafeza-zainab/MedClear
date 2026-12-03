import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VALID_MODES = new Set(["ok", "error503", "malformed"]);
const EXPECTED_AUTHORIZATION = "Bearer integration-test-dummy";
const EXPECTED_MODEL = "integration-stub-model";

const safetyResult = {
  duplicate_ingredients: [],
  interactions: [],
  ask_pharmacist: [],
};

function sendJson(response, status, value) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) throw new Error("request too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function startStubLlmServer(mode, { port = 0, host = "127.0.0.1" } = {}) {
  if (!VALID_MODES.has(mode)) throw new Error(`Unsupported stub mode: ${mode}`);

  const server = createServer(async (request, response) => {
    if (request.method !== "POST" || request.url !== "/v1/chat/completions") {
      sendJson(response, 404, { error: "stub route not found" });
      return;
    }

    let body;
    try {
      body = await readJson(request);
    } catch {
      sendJson(response, 400, { error: "invalid request JSON" });
      return;
    }

    if (
      request.headers.authorization !== EXPECTED_AUTHORIZATION
      || body?.model !== EXPECTED_MODEL
      || !Array.isArray(body?.messages)
    ) {
      sendJson(response, 400, { error: "unexpected provider request shape" });
      return;
    }

    if (mode === "error503") {
      sendJson(response, 503, { error: { message: "stub service unavailable" } });
      return;
    }

    if (mode === "malformed") {
      response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      response.end("{ invalid provider JSON");
      return;
    }

    sendJson(response, 200, {
      choices: [{ message: { content: JSON.stringify(safetyResult) } }],
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not determine stub server port.");

  return {
    port: address.port,
    baseUrl: `http://${host}:${address.port}/v1`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const [mode = "ok", portText = "0"] = process.argv.slice(2);
  const stub = await startStubLlmServer(mode, { port: Number(portText) });
  console.log(`LLM contract stub ready: mode=${mode} port=${stub.port}`);
  const stop = async () => {
    await stub.close();
    process.exit(0);
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
