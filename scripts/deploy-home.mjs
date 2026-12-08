// Publishes the verified release to your home server (the "familie" container):
//
//   npm run deploy:home -- [--host familie] [--dry-run]
//
// 1. Rebuilds the production site and checks it is byte-for-byte the release
//    you verified with the family password (npm run release:prepare).
// 2. Bundles only what the server needs: the built site, the server code and
//    the suggestion handlers. Never private/, never the canonical family file.
// 3. Streams it over Tailscale SSH to root@<host>, swaps it in atomically
//    (the previous version is kept as /opt/familie/app.old) and restarts.
import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs, projectPaths, safeErrorMessage, FamilyWorkflowError } from "./lib/project-paths.mjs";
import { buildSite, PUBLIC_OUTPUT_FILES, validateRuntimeConfig } from "./lib/publication.mjs";
import { verifyRelease } from "./lib/release.mjs";
import { validateProject } from "./validate-public-build.mjs";

const SERVER_FILES = ["server/family-server.mjs", "server/file-store.mjs", "server/suggestions-cli.mjs",
  "api/src/submit-suggestion.mjs", "api/src/validate-graph-suggestion.mjs", "api/src/admin-suggestions.mjs",
  "api/generated/public-anchor-allowlist.json", "api/generated/canonical-revision.json"];

// Runs on the container as root: swap the new version in, keep one rollback copy.
const REMOTE_INSTALL = [
  "set -eu", "umask 022",
  "grep -q '^PUBLIC_ORIGIN=https://' /etc/familie/server.env || { echo 'Run familie-setup.sh publish on the container first.' >&2; exit 3; }",
  "rm -rf /opt/familie/app.new && mkdir -p /opt/familie/app.new",
  "tar -xzf - -C /opt/familie/app.new --no-same-owner",
  "rm -rf /opt/familie/app.old",
  "if [ -d /opt/familie/app ]; then mv /opt/familie/app /opt/familie/app.old; fi",
  "mv /opt/familie/app.new /opt/familie/app",
  "systemctl restart familie",
  "for i in 1 2 3 4 5 6 7 8 9 10; do curl -fsS -o /dev/null http://127.0.0.1:8080/ && echo DEPLOYED && exit 0; sleep 1; done",
  "echo 'The server did not start. Roll back: rm -rf /opt/familie/app && mv /opt/familie/app.old /opt/familie/app && systemctl restart familie' >&2; exit 4"
].join("\n");

export async function stageHomeRelease({ root, staging }) {
  const paths = projectPaths(root);
  const config = validateRuntimeConfig(JSON.parse(await readFile(path.join(paths.root, "config/production.json"), "utf8")), { environment: "production" });
  if (!config.suggestionsApiUrl.endsWith("/api/suggestions")) {
    throw new FamilyWorkflowError("INVALID_CONFIG", "config/production.json must point suggestionsApiUrl at https://<home-server>/api/suggestions.");
  }
  await buildSite(paths, { environment: "production" });
  await validateProject({ root: paths.root, outputDirectory: paths.dist });
  await verifyRelease(paths);
  const app = path.join(staging, "app");
  for (const relative of PUBLIC_OUTPUT_FILES) {
    await mkdir(path.dirname(path.join(app, "site", relative)), { recursive: true });
    await cp(path.join(paths.dist, relative), path.join(app, "site", relative));
  }
  for (const relative of SERVER_FILES) {
    await mkdir(path.dirname(path.join(app, relative)), { recursive: true });
    await cp(path.join(paths.root, relative), path.join(app, relative));
  }
  return { app, origin: new URL(config.suggestionsApiUrl).origin, files: PUBLIC_OUTPUT_FILES.length + SERVER_FILES.length };
}

function run(command, args, { input, capture = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: [input ? "pipe" : "ignore", capture ? "pipe" : "inherit", "inherit"] });
    let output = "";
    if (capture) child.stdout.on("data", chunk => { output += chunk; });
    if (input) input(child.stdin);
    child.once("error", reject);
    child.once("close", code => code === 0 ? resolve(output) : reject(new FamilyWorkflowError("DEPLOY_FAILED", command + " exited with code " + code + ".")));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const staging = await mkdtemp(path.join(os.tmpdir(), "familie-deploy-"));
  try {
    const options = parseArgs(process.argv.slice(2));
    const host = String(options.host ?? "familie");
    if (!/^[A-Za-z0-9.-]{1,253}$/.test(host)) throw new FamilyWorkflowError("INVALID_ARGUMENT", "--host must be a host name such as familie.");
    const { app, origin, files } = await stageHomeRelease({ root: options.root, staging });
    console.log("Verified release staged: " + files + " files for " + origin);
    if (options["dry-run"]) {
      console.log("Dry run: nothing was sent. Staged files: " + (await readdir(app)).join(", "));
    } else {
      const remoteOrigin = (await run("ssh", ["root@" + host, "sed -n 's/^PUBLIC_ORIGIN=//p' /etc/familie/server.env"], { capture: true })).trim();
      if (remoteOrigin !== origin) {
        throw new FamilyWorkflowError("ORIGIN_MISMATCH", "The server's address (" + (remoteOrigin || "not set") + ") differs from config/production.json (" + origin + "). Fix the config, run release:prepare again, then deploy.");
      }
      await run("ssh", ["root@" + host, REMOTE_INSTALL], {
        input: stdin => {
          const tar = spawn("tar", ["-czf", "-", "-C", app, "."], { stdio: ["ignore", "pipe", "inherit"] });
          tar.stdout.pipe(stdin);
        }
      });
      console.log("Live: " + origin + "/");
    }
  } catch (error) {
    console.error(error.code ?? "DEPLOY_FAILED", safeErrorMessage(error, error?.message));
    process.exitCode = 1;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
