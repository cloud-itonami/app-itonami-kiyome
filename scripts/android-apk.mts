// Build the debug Android APK (aarch64) for the Itonami Store id network.itonami.kiyome (AWAI-3502).
// Requires: Android SDK + NDK 27, JDK 21, Rust target aarch64-linux-android.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const androidHome = process.env.ANDROID_HOME ?? join(homedir(), "Library", "Android", "sdk");

function resolveNdkHome(sdkRoot: string): string {
  if (process.env.NDK_HOME) {
    return process.env.NDK_HOME;
  }
  const ndkRoot = join(sdkRoot, "ndk");
  if (!existsSync(ndkRoot)) {
    throw new Error(`Android NDK directory not found under ${ndkRoot}; set NDK_HOME explicitly`);
  }
  const versions = readdirSync(ndkRoot).sort();
  const latest = versions.at(-1);
  if (!latest) {
    throw new Error(`No NDK version found under ${ndkRoot}; set NDK_HOME explicitly`);
  }
  return join(ndkRoot, latest);
}

const ndkHome = resolveNdkHome(androidHome);
const env: NodeJS.ProcessEnv = {
  ...process.env,
  ANDROID_HOME: androidHome,
  NDK_HOME: ndkHome,
};

const tauriBin = resolve(root, "node_modules", ".bin", "tauri");
if (!existsSync(tauriBin)) {
  execFileSync("pnpm", ["install", "--frozen-lockfile"], {
    cwd: root,
    env,
    stdio: "inherit",
  });
}

execFileSync("pnpm", ["run", "build"], {
  cwd: root,
  env,
  stdio: "inherit",
});

// AGP packages incrementally into the old APK and keeps the space of replaced entries; start from none.
rmSync(resolve(root, "src-tauri/gen/android/app/build/outputs/apk"), {
  recursive: true,
  force: true,
});
rmSync(resolve(root, "src-tauri/gen/android/app/build/intermediates/apk"), {
  recursive: true,
  force: true,
});

execFileSync(tauriBin, ["android", "build", "--debug", "--apk", "--target", "aarch64", "--ci"], {
  cwd: root,
  env,
  stdio: "inherit",
});

const apkPath = resolve(
  root,
  "src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk",
);
if (!existsSync(apkPath)) {
  throw new Error(`Expected APK not found at ${apkPath}`);
}

const digest = createHash("sha256").update(readFileSync(apkPath)).digest("hex");
console.log(`${digest}  ${apkPath}`);
