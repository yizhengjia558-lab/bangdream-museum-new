import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptsDir, "..");
const proxyScript = path.join(scriptsDir, "dev-asset-proxy.mjs");
const isWin = process.platform === "win32";

const proxy = spawn(process.execPath, [proxyScript], {
  cwd: webRoot,
  stdio: "inherit",
  env: process.env,
});

const server = isWin
  ? spawn("cmd.exe", ["/c", "npx", "--yes", "serve", "out", "-l", "tcp://0.0.0.0:3000"], {
      cwd: webRoot,
      stdio: "inherit",
      env: process.env,
    })
  : spawn("npx", ["--yes", "serve", "out", "-l", "tcp://0.0.0.0:3000"], {
      cwd: webRoot,
      stdio: "inherit",
      env: process.env,
    });

let exiting = false;

function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  try {
    proxy.kill("SIGTERM");
  } catch {
    /* ignore */
  }
  try {
    server.kill("SIGTERM");
  } catch {
    /* ignore */
  }
  process.exit(code);
}

proxy.on("exit", (code) => {
  if (code && code !== 0) shutdown(code);
});
server.on("exit", (code) => shutdown(code ?? 0));

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
