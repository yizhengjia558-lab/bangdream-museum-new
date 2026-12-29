import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(REPO_ROOT, "web", "out");
const EDGE_FN_DIR = path.join(REPO_ROOT, "web", "edge-functions");

function copyRecursive(src, dest, skipNames = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function git(args, cwd) {
  execFileSync("git", args, { cwd, stdio: "inherit" });
}

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    throw new Error("web/out does not exist. Run `cd web && node scripts/build-static.mjs` first.");
  }

  const remoteUrl = execFileSync("git", ["remote", "get-url", "origin"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bd-edgeone-"));
  console.log("Staging lightweight EdgeOne deploy branch in:", tmpDir);

  try {
    // Copy static site (excluding 2.4 GB /assets/ which is served by edge-functions/assets)
    copyRecursive(OUT_DIR, path.join(tmpDir, "public"), new Set(["assets"]));
    // Copy EdgeOne edge-functions to repo root of the edgeone branch
    copyRecursive(EDGE_FN_DIR, path.join(tmpDir, "edge-functions"));

    git(["init", "-b", "edgeone"], tmpDir);
    git(["config", "user.name", "BangDream Museum Deploy"], tmpDir);
    git(["config", "user.email", "deploy@bangdream-museum.local"], tmpDir);
    git(["add", "."], tmpDir);
    git(["commit", "-m", "deploy: lightweight EdgeOne Pages bundle with edge-functions"], tmpDir);
    git(["remote", "add", "origin", remoteUrl], tmpDir);
    git(["push", "--force", "origin", "edgeone"], tmpDir);

    console.log("Successfully published lightweight `edgeone` branch to origin!");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
