import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStubLlmServer } from "./stub_llm_server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");
const timeout = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const medicines = [
  {
    name: "Tylenol Extra Strength Caplet",
    strength: "500 mg",
    purpose: "Example pain reliever",
    how_to_take: "Use as directed on the label",
    frequency_per_day: 1,
    timing: "As directed",
    duration: "Not specified",
    common_side_effects: [],
    cautions: [],
  },
  {
    name: "Theraflu ExpressMax Severe Cold and Flu Caplets",
    strength: "Combination product",
    purpose: "Example cold medicine",
    how_to_take: "Use as directed on the label",
    frequency_per_day: 1,
    timing: "As directed",
    duration: "Not specified",
    common_side_effects: [],
    cautions: [],
  },
];

const cases = [
  { label: "ok (matcher on)", providerMode: "ok", matcherOn: true },
  { label: "ok (matcher off)", providerMode: "ok", matcherOn: false },
  { label: "error503", providerMode: "error503", matcherOn: true },
  { label: "malformed", providerMode: "malformed", matcherOn: true },
];

async function getFreePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not allocate a local port.");
  const port = address.port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

function startApp(port, stubBaseUrl, matcherOn) {
  const env = {
    ...process.env,
    LLM_API_KEY: "integration-test-dummy",
    LLM_MODEL: "integration-stub-model",
    LLM_BASE_URL: stubBaseUrl,
    ENABLE_NAME_MATCHER: matcherOn ? "" : "false",
  };
  const child = spawn(process.execPath, [
    nextCli,
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ], {
    cwd: root,
    env,
    windowsHide: true,
    stdio: "ignore",
  });
  return child;
}

async function waitForApp(child, url) {
  const deadline = Date.now() + 40_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Next server exited with code ${child.exitCode}.`);
    try {
      const response = await fetch(`${url}/`, { signal: AbortSignal.timeout(1_500) });
      if (response.ok) return;
    } catch {
      // The production server may need a short time to bind its port.
    }
    await timeout(250);
  }
  throw new Error("Next server did not become ready within 40 seconds.");
}

async function stopApp(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;

  if (process.platform === "win32" && child.pid) {
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      windowsHide: true,
      stdio: "ignore",
    });
  } else {
    child.kill("SIGTERM");
  }

  await Promise.race([once(child, "exit"), timeout(4_000)]);
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
}

async function runCase(testCase) {
  const stub = await startStubLlmServer(testCase.providerMode);
  const appPort = await getFreePort();
  const appUrl = `http://127.0.0.1:${appPort}`;
  const app = startApp(appPort, stub.baseUrl, testCase.matcherOn);

  try {
    await waitForApp(app, appUrl);
    const response = await fetch(`${appUrl}/api/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ medicines }),
      signal: AbortSignal.timeout(70_000),
    });
    let body;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    return {
      ...testCase,
      status: response.status,
      duplicateIngredients: Array.isArray(body?.duplicate_ingredients)
        ? body.duplicate_ingredients
        : null,
    };
  } finally {
    await stopApp(app);
    await stub.close();
  }
}

function matchesExpected(result) {
  if (result.label === "ok (matcher on)") {
    return result.status === 200
      && result.duplicateIngredients?.some((entry) =>
        entry.ingredient.toLowerCase() === "acetaminophen"
        && entry.explanation.toLowerCase().includes("ask your pharmacist"));
  }
  if (result.label === "ok (matcher off)") {
    return result.status === 200 && result.duplicateIngredients?.length === 0;
  }
  return result.status === 502 && result.duplicateIngredients === null;
}

const results = [];
const differences = [];

for (const testCase of cases) {
  try {
    const result = await runCase(testCase);
    results.push(result);
    if (!matchesExpected(result)) differences.push(`${result.label}: differed from expected behavior`);
  } catch (error) {
    const result = { ...testCase, status: "not reached", duplicateIngredients: null };
    results.push(result);
    differences.push(`${testCase.label}: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

console.log("Mode\tHTTP status\tduplicate_ingredients");
for (const result of results) {
  console.log(`${result.label}\t${result.status}\t${JSON.stringify(result.duplicateIngredients)}`);
}

if (differences.length) {
  console.error("\nDifferences from EXPECTED:");
  for (const difference of differences) console.error(`- ${difference}`);
  process.exitCode = 1;
} else {
  console.log("\nAll four cases matched EXPECTED behavior.");
}
