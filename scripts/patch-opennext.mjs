// Next.js 16.5 moved the runtime `require()` of
// `.next/server/functions-config-manifest.json` into a new synchronous
// `NextNodeServer#getMiddlewareConfig`. workerd cannot run that require, so
// every request returns 500 with:
//   Dynamic require of "/.next/server/functions-config-manifest.json" is not supported
//
// @opennextjs/cloudflare 1.20.20 stubs the method, but the Freebuff Sites
// build pins 1.20.12 and its patch misses the copy inside the standalone
// output. This script patches Next's own server file after `npm install`, so
// every copy of it is fixed. The guard keeps `next dev` and `next start` on
// Node unchanged: the `WebSocketPair` global only exists inside the Workers
// runtime, and the bundler cannot inline it.
//
// Remove this script once the pinned adapter is 1.20.20 or newer.
import fs from "node:fs";
import path from "node:path";

const MARKER = "patched for OpenNext/Workers";
const GUARD = 'if (typeof WebSocketPair !== "undefined") return;';

function done(message) {
  console.log(`[patch-opennext] ${message}`);
  process.exit(0);
}

const adapterPackage = path.join(
  "node_modules",
  "@opennextjs",
  "cloudflare",
  "package.json"
);
if (fs.existsSync(adapterPackage)) {
  const version = JSON.parse(fs.readFileSync(adapterPackage, "utf8")).version;
  const [major, minor, patch] = version.split(".").map(Number);
  if (major > 1 || (major === 1 && (minor > 20 || (minor === 20 && patch >= 20)))) {
    done(`adapter ${version} already fixes this, nothing to do`);
  }
}

const nextServer = path.join(
  "node_modules",
  "next",
  "dist",
  "server",
  "next-server.js"
);

if (!fs.existsSync(nextServer)) {
  done("next server file not found, nothing to do");
}

let source = fs.readFileSync(nextServer, "utf8");

if (source.includes(MARKER)) {
  const patched = source.replace(
    /\/\/ patched for OpenNext\/Workers\n\s*if \(.*?\) return;/,
    `// ${MARKER}\n        ${GUARD}`
  );
  if (patched !== source) {
    fs.writeFileSync(nextServer, patched);
    done("refreshed the existing guard");
  }
  done("already patched");
}

const anchor = "getMiddlewareConfig() {";
const index = source.indexOf(anchor);
if (index === -1) {
  done("getMiddlewareConfig not found, nothing to do");
}

const insertAt = index + anchor.length;
source =
  source.slice(0, insertAt) +
  `\n        // ${MARKER}\n        ${GUARD}` +
  source.slice(insertAt);

fs.writeFileSync(nextServer, source);
done("patched next/dist/server/next-server.js");
