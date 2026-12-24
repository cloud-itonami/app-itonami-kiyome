// Static build: dist/ holds the whole app (HTML, CSS, JS) for the Tauri v3
// shell and for a plain static host. TypeScript domain sources are turned into
// JavaScript with Node's built-in type stripping (no bundler, no dependency).
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface ItonamiAppMeta {
  readonly id: string;
  readonly title: string;
  readonly storageKey: string;
  readonly storeId: string;
}

interface PackageMeta {
  readonly version: string;
  readonly itonami: ItonamiAppMeta;
}

interface VendorPins {
  readonly files: Record<string, string>;
  readonly [key: string]: unknown;
}

interface TauriConfig {
  readonly identifier: string;
}

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "dist");
const meta = JSON.parse(await readFile(resolve(root, "package.json"), "utf8")) as PackageMeta;
const app = meta.itonami;
const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

const pins = JSON.parse(await readFile(resolve(root, "vendor/PINS.json"), "utf8")) as VendorPins;
for (const [name, digest] of Object.entries(pins.files)) {
  if (sha(await readFile(resolve(root, "vendor", name))) !== digest) {
    throw new Error(`canonical runtime pin drift: ${name}`);
  }
}

await rm(out, { recursive: true, force: true });
await mkdir(join(out, "domain"), { recursive: true });

for (const name of ["index.html", "style.css", "app.js"]) {
  await copyFile(resolve(root, "src/ui", name), join(out, name));
}
// The value the Tauri host's awai_host_info returned, passed in by the packaging instead (KOTOBA-159).
const tauriConf = JSON.parse(
  await readFile(resolve(root, "src-tauri/tauri.conf.json"), "utf8"),
) as TauriConfig;
await writeFile(
  join(out, "host-info.js"),
  `export const hostInfo = ${JSON.stringify({ schema: "awai.shell.host.v1", app: tauriConf.identifier })};\n`,
);
for (const name of ["local-store.js", "app-def.js"]) {
  await copyFile(resolve(root, "src", name), join(out, name));
}

const domainDir = resolve(root, "src/domain");
const domainFiles: string[] = [];
for (const name of (await readdir(domainDir)).sort()) {
  if (name.endsWith(".ts")) {
    const js = stripTypeScriptTypes(await readFile(join(domainDir, name), "utf8"), {
      mode: "strip",
    });
    const outName = name.replace(/\.ts$/, ".js");
    await writeFile(join(out, "domain", outName), js);
    domainFiles.push(`domain/${outName}`);
  } else if (name.endsWith(".js")) {
    await copyFile(join(domainDir, name), join(out, "domain", name));
    domainFiles.push(`domain/${name}`);
  }
}

// The shared client-runtime descriptor: local state only, no external operation.
// The descriptor is a file of this repository: the Store and the rule check read what ships (AWAI-4687).
const descriptor = JSON.parse(await readFile(new URL("../app-descriptor.json", import.meta.url), "utf8")) as { "local-state": { schema: string }; operations: unknown[] };
if (descriptor["local-state"].schema !== app.storageKey || descriptor.operations.length !== 0) {
  throw new Error("app-descriptor.json does not match this app: it stores locally and sends nothing");
}
await writeFile(join(out, "descriptor.json"), `${JSON.stringify(descriptor, null, 2)}\n`);

const names = [
  "index.html",
  "style.css",
  "app.js",
  "host-info.js",
  "local-store.js",
  "app-def.js",
  ...domainFiles,
  "descriptor.json",
];
const files: Record<string, string> = {};
for (const name of names) {
  files[name] = sha(await readFile(join(out, name)));
}
await writeFile(
  join(out, "release.json"),
  `${JSON.stringify(
    {
      schema: "awai.app.artifact.v1",
      id: app.id,
      version: meta.version,
      tauri: "3.0.0-alpha.6",
      runtimePins: pins,
      files,
    },
    null,
    2,
  )}\n`,
);
console.log(`${app.title} static build: ${names.length} pinned files`);
