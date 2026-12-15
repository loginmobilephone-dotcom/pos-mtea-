import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const openNextDir = path.join(root, ".open-next");
const outDir = path.join(root, ".open-next-pages");

function rm(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}
function cp(src, dst) {
  fs.cpSync(src, dst, { recursive: true, force: true });
}

if (!fs.existsSync(openNextDir)) {
  console.error("[prepare-pages] .open-next not found. Run opennextjs-cloudflare build first.");
  process.exit(1);
}

rm(outDir);
fs.mkdirSync(outDir, { recursive: true });

// Copy the whole open-next tree (worker, server-functions, cloudflare, .build, ...)
cp(openNextDir, outDir);

// Flatten assets/* into the output root so Pages serves them at /_next/static/...
const assetsDir = path.join(outDir, "assets");
if (fs.existsSync(assetsDir)) {
  for (const name of fs.readdirSync(assetsDir)) {
    const src = path.join(assetsDir, name);
    const dst = path.join(outDir, name);
    if (fs.existsSync(dst)) rm(dst);
    cp(src, dst);
  }
  rm(assetsDir);
}

// Remove traced local-only data (SQLite db + agent skill symlinks) from the bundle.
const tracedData = path.join(outDir, "server-functions", "default", "data");
if (fs.existsSync(tracedData)) {
  const skillsDir = path.join(tracedData, "skills");
  if (fs.existsSync(skillsDir)) rm(skillsDir);
  for (const name of fs.readdirSync(tracedData)) {
    if (name.startsWith("pos.db")) fs.rmSync(path.join(tracedData, name), { force: true, recursive: true });
  }
  // If data dir is now empty, remove it.
  if (fs.readdirSync(tracedData).length === 0) rm(tracedData);
}

// Rename worker.js -> _worker.js (Pages Advanced Mode entry point)
const workerPath = path.join(outDir, "worker.js");
const workerDest = path.join(outDir, "_worker.js");
if (fs.existsSync(workerPath)) {
  // Patch init.js: serve assets from the worker (run_worker_first)
  const initPath = path.join(outDir, "cloudflare", "init.js");
  if (fs.existsSync(initPath)) {
    let init = fs.readFileSync(initPath, "utf8");
    init = init.replace("__ASSETS_RUN_WORKER_FIRST__: false", "__ASSETS_RUN_WORKER_FIRST__: true");
    fs.writeFileSync(initPath, init);
  }

  // Inject asset-serving logic into the worker fetch handler
  let worker = fs.readFileSync(workerPath, "utf8");
  const marker = "            const reqOrResp = await middlewareHandler(request, env, ctx);";
  const assetBlock = `            // Serve static assets from the Pages ASSETS binding.\n            if (request.method === "GET" || request.method === "HEAD") {\n                const __asset = await env.ASSETS.fetch(request);\n                if (__asset && __asset.status !== 404) {\n                    return __asset;\n                }\n                if (__asset) await __asset.body?.cancel();\n            }\n`;
  if (worker.includes(marker) && !worker.includes("Serve static assets from the Pages ASSETS binding")) {
    worker = worker.replace(marker, assetBlock + marker);
  }
  fs.writeFileSync(workerDest, worker);
  fs.rmSync(workerPath);
}

console.log("[prepare-pages] Pages bundle ready at", outDir);