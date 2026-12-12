// Shared checks: the app runs locally with no external operation, under the
// strict CSP and the single read-only Tauri command. Run after `pnpm run build`.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (p: string): Promise<string> => readFile(resolve(root, p), "utf8");
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src ipc: http://ipc.localhost";

async function distScripts(): Promise<string[]> {
  const out: string[] = [];
  for (const dir of ["dist", "dist/domain"]) {
    for (const name of await readdir(resolve(root, dir))) {
      if (name.endsWith(".js")) out.push(join(dir, name));
    }
  }
  return out;
}

interface StorageLike {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
}

interface LocalStoreInstance {
  write: (args: {
    collection: string;
    record: Record<string, unknown>;
    rkey: string;
  }) => Promise<{ uri: string }>;
  read: (args: {
    collection: string;
    rkey?: string;
    limit?: number;
    cursor?: string;
  }) => Promise<{
    records: Array<{ uri: string; value: Record<string, unknown> }>;
    cursor?: string;
  }>;
  count: (collection: string) => number;
  encryptedWrite: (args: {
    innerType: string;
    record: Record<string, unknown>;
    recipients: string[];
    rkey: string;
  }) => Promise<{ keyId: string }>;
  encryptedRead: (args: {
    innerType: string;
  }) => Promise<{ records: Array<{ value: Record<string, unknown> }> }>;
}

interface LocalStoreConstructor {
  new (opts: { did: string; storage?: StorageLike; key?: string }): LocalStoreInstance;
}

interface AppDefModule {
  app: {
    title: string;
    did: string;
    storageKey: string;
    actions: Array<{
      name: string;
      run: unknown;
      fields: Array<{ name: string; label: string }>;
    }>;
    collections: Array<{ name: string; label: string }>;
  };
}

test("descriptor declares local state and no external operation", async () => {
  const d = JSON.parse(await read("dist/descriptor.json")) as {
    schema: string;
    operations: unknown[];
    workers: unknown[];
    "local-state": { adapter: string };
  };
  assert.equal(d.schema, "kotoba.app.client-runtime.v1");
  assert.deepEqual(d.operations, []);
  assert.deepEqual(d.workers, []);
  assert.equal(d["local-state"].adapter, "localstorage");
});

test("shipped scripts contain no network API", async () => {
  for (const file of await distScripts()) {
    const src = await read(file);
    for (const api of [
      /\bfetch\s*\(/,
      /XMLHttpRequest/,
      /\bWebSocket\b/,
      /\bEventSource\b/,
      /sendBeacon/,
      /import\s*\(\s*["'`]https?:/,
      /from\s+["']https?:/,
    ]) {
      assert.ok(!api.test(src), `${file} uses ${api}`);
    }
  }
});

test("CSP is strict in the page and in the Tauri config", async () => {
  assert.ok((await read("src/ui/index.html")).includes(CSP));
  const conf = JSON.parse(await read("src-tauri/tauri.conf.json")) as {
    $schema: string;
    app: { security: { csp: string } };
  };
  assert.ok(conf.app.security.csp.startsWith(CSP));
  assert.equal(conf.$schema, "https://schema.tauri.app/config/3");
});

test("the Tauri host grants only the read-only host-info command", async () => {
  const caps = await readdir(resolve(root, "src-tauri/capabilities"));
  for (const name of caps) {
    const cap = JSON.parse(await read(join("src-tauri/capabilities", name))) as {
      permissions: string[];
    };
    assert.deepEqual(cap.permissions, ["allow-awai-host-info"]);
  }
  const cargo = await read("src-tauri/Cargo.toml");
  assert.match(cargo, /tauri = \{ version = "=3\.0\.0-alpha\.6"/);
  assert.doesNotMatch(cargo, /tauri-plugin-(http|fs|shell)/);
});

test("release manifest pins every shipped file", async () => {
  const release = JSON.parse(await read("dist/release.json")) as {
    files: Record<string, string>;
  };
  for (const file of await distScripts()) {
    assert.ok(release.files[file.replace(/^dist\//, "")], `${file} is not pinned`);
  }
});

test("every UI action is wired to a function and every collection is declared", async () => {
  const { app } = (await import(
    pathToFileURL(resolve(root, "dist/app-def.js")).href
  )) as AppDefModule;
  assert.ok(app.title && app.did && app.storageKey);
  assert.ok(app.actions.length > 0);
  for (const action of app.actions) {
    assert.equal(typeof action.run, "function", action.name);
    for (const f of action.fields) assert.ok(f.name && f.label, `${action.name} field`);
  }
  assert.ok(app.collections.length > 0);
});

test("the local store round-trips through storage and replaces on rewrite", async () => {
  const { LocalStore } = (await import(
    pathToFileURL(resolve(root, "dist/local-store.js")).href
  )) as { LocalStore: LocalStoreConstructor };
  const mem = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
  };
  const a = new LocalStore({ did: "did:example:t", storage, key: "t" });
  const w = await a.write({ collection: "c", record: { n: 1 }, rkey: "r1" });
  assert.equal(w.uri, "at://did:example:t/c/r1");
  await a.write({ collection: "c", record: { n: 2 }, rkey: "r1" });
  const b = new LocalStore({ did: "did:example:t", storage, key: "t" });
  assert.equal((await b.read({ collection: "c", rkey: "r1" })).records[0].value.n, 2);
  assert.equal(b.count("c"), 1);
  for (let i = 0; i < 5; i++) await b.write({ collection: "p", record: { i }, rkey: `k${i}` });
  const p1 = await b.read({ collection: "p", limit: 2 });
  const p2 = await b.read({ collection: "p", limit: 2, cursor: p1.cursor });
  assert.deepEqual(
    [...p1.records, ...p2.records].map((r) => r.value.i),
    [0, 1, 2, 3],
  );
  const failing = new LocalStore({
    did: "did:example:t",
    storage: {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    },
    key: "t",
  });
  await assert.rejects(failing.write({ collection: "c", record: {}, rkey: "x" }), /local save failed/);
});

test("sealed records are returned only to dids in their read-cap", async () => {
  const { LocalStore } = (await import(
    pathToFileURL(resolve(root, "dist/local-store.js")).href
  )) as { LocalStore: LocalStoreConstructor };
  const mem = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
  };
  const owner = new LocalStore({ did: "did:example:owner", storage, key: "s" });
  const r = await owner.encryptedWrite({
    innerType: "t.secret",
    record: { x: 1 },
    recipients: ["did:example:friend"],
    rkey: "a",
  });
  assert.ok(r.keyId);
  assert.equal((await owner.encryptedRead({ innerType: "t.secret" })).records[0].value.x, 1);
  const friend = new LocalStore({ did: "did:example:friend", storage, key: "s" });
  assert.equal((await friend.encryptedRead({ innerType: "t.secret" })).records.length, 1);
  const outsider = new LocalStore({ did: "did:example:other", storage, key: "s" });
  assert.equal((await outsider.encryptedRead({ innerType: "t.secret" })).records.length, 0);
});
