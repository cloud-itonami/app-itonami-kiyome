import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = import.meta.dirname;
const defaultRepoRoot = resolve(scriptsDir, "..");

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "target", ".cpcache", "out"]);
const SKIP_REL_PREFIXES = ["osdk/sdk/dist/", "dist/", "src-tauri/target/", "src-tauri/gen/schemas/"];

const FORBIDDEN_LOCKFILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
]);

const REQUIRED_FILES = [
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".awai/ci.json",
  "osdk/ontology.json",
  "osdk/ontology-metadata.json",
  "osdk/sdk-manifest.json",
  "vendor/PINS.json",
] as const;

const FORBIDDEN_LEGACY_PM_RE = new RegExp(`(?:^|[\\s&|;(\`])(?:${"np"}m|${"np"}x|sh)\\s+`, "i");
const FORBIDDEN_EXT_REF_RE = new RegExp(`\\.(?:sh|${"m"}js)\\b`, "i");

export interface HygieneReport {
  readonly ok: boolean;
  readonly repoRoot: string;
  readonly scanMode: "git-ls-files" | "fs-walk";
  readonly totalBlobs: number;
  readonly osdkFileCount: number;
  readonly shFiles: string[];
  readonly mjsFiles: string[];
  readonly badLocks: string[];
  readonly committedSdkDistFiles: string[];
  readonly missingRequiredFiles: string[];
  readonly forbiddenScriptCalls: string[];
  readonly vendorPinsValid: boolean;
  readonly vendorPinCount: number;
  readonly sdkManifestValid: boolean;
  readonly sdkManifestFileCount: number;
  readonly packageManager: string;
  readonly nodeEngine: string;
  readonly errors: string[];
}

async function listRepoFiles(repoRoot: string): Promise<{
  mode: "git-ls-files" | "fs-walk";
  files: string[];
}> {
  if (existsSync(join(repoRoot, ".git"))) {
    const out = execFileSync("git", ["ls-files", "-z"], {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    const tracked = out
      .split("\0")
      .filter((p) => p.length > 0)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return { mode: "git-ls-files", files: tracked };
  }

  const discovered: string[] = [];
  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = full.slice(repoRoot.length + 1).replaceAll("\\", "/");
      if (
        SKIP_REL_PREFIXES.some(
          (prefix) => rel === prefix.slice(0, -1) || rel.startsWith(prefix),
        )
      ) {
        continue;
      }
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        discovered.push(rel);
      }
    }
  }
  await walk(repoRoot);
  discovered.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return { mode: "fs-walk", files: discovered };
}

export async function runHygieneCheck(repoRoot: string = defaultRepoRoot): Promise<HygieneReport> {
  const { mode, files } = await listRepoFiles(repoRoot);
  const shFiles: string[] = [];
  const mjsFiles: string[] = [];
  const badLocks: string[] = [];
  const committedSdkDistFiles: string[] = [];
  const missingRequiredFiles: string[] = [];
  const forbiddenScriptCalls: string[] = [];

  for (const rel of files) {
    const name = basename(rel);
    if (name.endsWith(".sh")) {
      shFiles.push(rel);
    }
    if (name.endsWith(`.${"m"}js`)) {
      mjsFiles.push(rel);
    }
    if (FORBIDDEN_LOCKFILES.has(name)) {
      badLocks.push(rel);
    }
    if (rel === "osdk/sdk/dist" || rel.startsWith("osdk/sdk/dist/")) {
      committedSdkDistFiles.push(rel);
    }
  }

  // Also ensure untracked forbidden files are not sitting in key directories.
  for (const dirRel of [
    "",
    "scripts",
    "test",
    "osdk",
    "appview",
    "appview/kiyome-mcp-component",
    "appview/kiyome-mcp-component/cljs",
    "bpmn",
    "src",
    "src/domain",
    "src/ui",
  ]) {
    const dirAbs = dirRel ? join(repoRoot, dirRel) : repoRoot;
    if (!existsSync(dirAbs)) continue;
    const entries = await readdir(dirAbs, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const rel = dirRel ? `${dirRel}/${entry.name}` : entry.name;
      if (entry.name.endsWith(".sh") && !shFiles.includes(rel)) {
        shFiles.push(rel);
      }
      if (entry.name.endsWith(`.${"m"}js`) && !mjsFiles.includes(rel)) {
        mjsFiles.push(rel);
      }
      if (FORBIDDEN_LOCKFILES.has(entry.name) && !badLocks.includes(rel)) {
        badLocks.push(rel);
      }
    }
  }

  for (const reqFile of REQUIRED_FILES) {
    if (!existsSync(join(repoRoot, reqFile))) {
      missingRequiredFiles.push(reqFile);
    }
  }

  for (const pkgRel of [
    "package.json",
    "osdk/package.json",
    "appview/kiyome-mcp-component/cljs/package.json",
  ]) {
    const pkgPath = join(repoRoot, pkgRel);
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as {
      scripts?: Record<string, string>;
    };
    for (const [scriptName, scriptCmd] of Object.entries(pkg.scripts ?? {})) {
      if (FORBIDDEN_LEGACY_PM_RE.test(scriptCmd) || FORBIDDEN_EXT_REF_RE.test(scriptCmd)) {
        forbiddenScriptCalls.push(`${pkgRel}#scripts.${scriptName}: ${scriptCmd}`);
      }
    }
  }

  for (const docRel of ["README.md", ".tatara/pipeline.edn"]) {
    const docPath = join(repoRoot, docRel);
    if (!existsSync(docPath)) continue;
    const text = await readFile(docPath, "utf8");
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (FORBIDDEN_LEGACY_PM_RE.test(line) || FORBIDDEN_EXT_REF_RE.test(line)) {
        forbiddenScriptCalls.push(`${docRel}:${i + 1}: ${line.trim()}`);
      }
    }
  }

  const workflowsDir = join(repoRoot, ".github/workflows");
  if (existsSync(workflowsDir)) {
    for (const entry of await readdir(workflowsDir, { withFileTypes: true })) {
      if (!entry.isFile() || (!entry.name.endsWith(".yml") && !entry.name.endsWith(".yaml"))) {
        continue;
      }
      const wfRel = `.github/workflows/${entry.name}`;
      const wfText = await readFile(join(workflowsDir, entry.name), "utf8");
      const lines = wfText.split("\n");
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (FORBIDDEN_LEGACY_PM_RE.test(line) || FORBIDDEN_EXT_REF_RE.test(line)) {
          forbiddenScriptCalls.push(`${wfRel}:${i + 1}: ${line.trim()}`);
        }
      }
    }
  }

  // Verify vendor/PINS.json SHA-256 integrity
  let vendorPinsValid = false;
  let vendorPinCount = 0;
  const vendorErrors: string[] = [];
  const pinsPath = join(repoRoot, "vendor/PINS.json");
  if (existsSync(pinsPath)) {
    const pins = JSON.parse(await readFile(pinsPath, "utf8")) as {
      files?: Record<string, string>;
    };
    const entries = Object.entries(pins.files ?? {});
    vendorPinCount = entries.length;
    vendorPinsValid = entries.length > 0;
    for (const [name, expectedSha] of entries) {
      const abs = join(repoRoot, "vendor", name);
      if (!existsSync(abs)) {
        vendorPinsValid = false;
        vendorErrors.push(`Missing vendored file: vendor/${name}`);
        continue;
      }
      const actualSha = createHash("sha256")
        .update(await readFile(abs))
        .digest("hex");
      if (actualSha !== expectedSha) {
        vendorPinsValid = false;
        vendorErrors.push(
          `Vendor pin drift for vendor/${name}: expected ${expectedSha}, got ${actualSha}`,
        );
      }
    }
  } else {
    vendorErrors.push("Missing vendor/PINS.json");
  }

  // Verify osdk/sdk-manifest.json digests against committed OSDK files
  let sdkManifestValid = false;
  let sdkManifestFileCount = 0;
  const manifestErrors: string[] = [];
  const manifestPath = join(repoRoot, "osdk/sdk-manifest.json");
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      ontologySha256?: string;
      ontologyMetadataSha256?: string;
      sdkTreeSha256?: string;
      sdkSha256?: string;
      fileCount?: number;
      files?: Array<{ path: string; sha256: string }>;
    };
    const manifestFiles = manifest.files ?? [];
    sdkManifestFileCount = manifestFiles.length;
    sdkManifestValid = manifestFiles.length > 0 && manifest.fileCount === manifestFiles.length;

    const ontologyPath = join(repoRoot, "osdk/ontology.json");
    const metadataPath = join(repoRoot, "osdk/ontology-metadata.json");
    if (existsSync(ontologyPath) && existsSync(metadataPath)) {
      const ontologyBytes = await readFile(ontologyPath);
      const metadataBytes = await readFile(metadataPath);
      const actualOntSha = createHash("sha256").update(ontologyBytes).digest("hex");
      const actualMetaSha = createHash("sha256").update(metadataBytes).digest("hex");
      if (actualOntSha !== manifest.ontologySha256) {
        sdkManifestValid = false;
        manifestErrors.push(
          `osdk/ontology.json SHA-256 drift: expected ${String(manifest.ontologySha256)}, got ${actualOntSha}`,
        );
      }
      if (actualMetaSha !== manifest.ontologyMetadataSha256) {
        sdkManifestValid = false;
        manifestErrors.push(
          `osdk/ontology-metadata.json SHA-256 drift: expected ${String(manifest.ontologyMetadataSha256)}, got ${actualMetaSha}`,
        );
      }

      const treeHash = createHash("sha256");
      const allEntries: Array<{ path: string; bytes: Buffer }> = [
        { path: "ontology.json", bytes: ontologyBytes },
        { path: "ontology-metadata.json", bytes: metadataBytes },
      ];
      const sortedManifestFiles = [...manifestFiles].sort((a, b) => a.path.localeCompare(b.path)) /* the order of osdk/generate-sdk.mts */;
      for (const entry of sortedManifestFiles) {
        const abs = join(repoRoot, "osdk", entry.path);
        if (!existsSync(abs)) {
          sdkManifestValid = false;
          manifestErrors.push(`Missing SDK file listed in sdk-manifest.json: osdk/${entry.path}`);
          continue;
        }
        const bytes = await readFile(abs);
        const fileSha = createHash("sha256").update(bytes).digest("hex");
        if (fileSha !== entry.sha256) {
          sdkManifestValid = false;
          manifestErrors.push(
            `SDK file drift for osdk/${entry.path}: expected ${entry.sha256}, got ${fileSha}`,
          );
        }
        treeHash.update(`${entry.path}\0${bytes.length}\0`).update(bytes);
        allEntries.push({ path: entry.path, bytes });
      }
      const actualTreeSha = treeHash.digest("hex");
      if (actualTreeSha !== manifest.sdkTreeSha256) {
        sdkManifestValid = false;
        manifestErrors.push(
          `sdkTreeSha256 drift: expected ${String(manifest.sdkTreeSha256)}, got ${actualTreeSha}`,
        );
      }
      allEntries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
      const allHash = createHash("sha256");
      for (const { path, bytes } of allEntries) {
        allHash.update(`${path}\0${bytes.length}\0`).update(bytes);
      }
      const actualAllSha = allHash.digest("hex");
      if (manifest.sdkSha256 !== undefined && actualAllSha !== manifest.sdkSha256) {
        sdkManifestValid = false;
        manifestErrors.push(
          `sdkSha256 drift: expected ${String(manifest.sdkSha256)}, got ${actualAllSha}`,
        );
      }
    } else {
      sdkManifestValid = false;
      manifestErrors.push("Missing osdk/ontology.json or osdk/ontology-metadata.json");
    }
  } else {
    manifestErrors.push("Missing osdk/sdk-manifest.json");
  }

  const rootPkg = JSON.parse(await readFile(join(repoRoot, "package.json"), "utf8")) as {
    packageManager?: string;
    engines?: { node?: string };
  };
  const packageManager = String(rootPkg.packageManager ?? "");
  const nodeEngine = String(rootPkg.engines?.node ?? "");

  shFiles.sort();
  mjsFiles.sort();
  badLocks.sort();
  committedSdkDistFiles.sort();
  missingRequiredFiles.sort();
  forbiddenScriptCalls.sort();

  const osdkFileCount = files.filter((rel) => rel.startsWith("osdk/")).length;

  const errors: string[] = [];
  if (shFiles.length > 0) {
    errors.push(`Forbidden .sh files found: ${shFiles.join(", ")}`);
  }
  if (mjsFiles.length > 0) {
    errors.push(`Forbidden .${"m"}js files found: ${mjsFiles.join(", ")}`);
  }
  if (badLocks.length > 0) {
    errors.push(`Forbidden lockfiles found: ${badLocks.join(", ")}`);
  }
  if (committedSdkDistFiles.length > 0) {
    errors.push(`Committed osdk/sdk/dist files found: ${committedSdkDistFiles.join(", ")}`);
  }
  if (missingRequiredFiles.length > 0) {
    errors.push(`Required files missing: ${missingRequiredFiles.join(", ")}`);
  }
  if (forbiddenScriptCalls.length > 0) {
    errors.push(`Forbidden legacy script invocations found: ${forbiddenScriptCalls.join("; ")}`);
  }
  if (!vendorPinsValid) {
    errors.push(...vendorErrors);
  }
  if (!sdkManifestValid) {
    errors.push(...manifestErrors);
  }
  if (packageManager !== "pnpm@10.17.1") {
    errors.push(
      `Root package.json packageManager must be "pnpm@10.17.1" (got "${packageManager}")`,
    );
  }
  if (nodeEngine !== ">=22.18 <25") {
    errors.push(`Root package.json engines.node must be ">=22.18 <25" (got "${nodeEngine}")`);
  }

  return {
    ok: errors.length === 0,
    repoRoot,
    scanMode: mode,
    totalBlobs: files.length,
    osdkFileCount,
    shFiles,
    mjsFiles,
    badLocks,
    committedSdkDistFiles,
    missingRequiredFiles,
    forbiddenScriptCalls,
    vendorPinsValid,
    vendorPinCount,
    sdkManifestValid,
    sdkManifestFileCount,
    packageManager,
    nodeEngine,
    errors,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await runHygieneCheck();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    process.exit(1);
  }
}
