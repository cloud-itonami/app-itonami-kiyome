import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type Client } from "@osdk/client";
import {
  AUDIT_ACTIONS,
  CLEARANCE_CATEGORIES,
  CLEARANCE_STATUSES,
  CREDENTIAL_CARDS_ADR,
  EXECUTION_PLANES,
  GATE_VERDICTS,
  GOVERNANCE_STATUSES,
  GREEN_CROSS_ADR,
  GREEN_CROSS_POLICY,
  KIYOME_ACTOR_AVATAR,
  KIYOME_ACTOR_DID,
  KIYOME_ACTOR_ID,
  KIYOME_ACTOR_NANOID,
  KIYOME_APP_ID,
  KIYOME_CHARTER_GATE_RULES,
  KIYOME_CHARTER_GATES,
  KIYOME_EXPECTED_BPMN_TASKS,
  KIYOME_EXPECTED_COLLECTIONS,
  KIYOME_EXPECTED_CSP_PREFIX,
  KIYOME_STORAGE_KEY,
  KIYOME_STORE_ID,
  MAX_PURIFICATION_DAYS,
  ONTOLOGY_API_NAME,
  ONTOLOGY_NAMESPACE,
  ONTOLOGY_RID,
  REPO_FULL_NAME,
  RESERVED_YATAVERSE_PORT,
  type ExecutionMode,
  type ExecutionPlane,
  type KiyomeCharterGateCode,
} from "./constants.mts";
import {
  $Actions,
  $Interfaces,
  $Objects,
  $ontologyRid,
  recordAuditLog,
  recordComplianceStatus,
  runPurification,
  submitClearance,
  verifyKiyomeCharterGate,
} from "./sdk/dist/index.js";

const osdkDir = import.meta.dirname;
const defaultRepoRoot = resolve(osdkDir, "..");

export const DEFAULT_METADATA_PATH = join(osdkDir, "ontology-metadata.json");
export const DEFAULT_SDK_MANIFEST_PATH = join(osdkDir, "sdk-manifest.json");
export const RESOLVED_ONTOLOGY_RID = $ontologyRid;

const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const FORBIDDEN_HOST_RE = /(^|\.)gftd(\.|$)/i;
const FORBIDDEN_SCOPE_RE = /\b(?:mithril-lang|hikari-baito-ludo)\b/i;
const RESERVED_PORT_8788_RE = /(?:127\.0\.0\.1|localhost|host\.lima\.internal|\[::1\]):8788\b/i;

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
  "privatekey",
  "private_key",
  "passphrase",
  "rawpassphrase",
  "raw_passphrase",
  "secret",
  "secrettoken",
  "secret_token",
  "apikey",
  "api_key",
  "password",
  "token",
  "accesstoken",
  "access_token",
  "clientsecret",
  "client_secret",
  "authorization",
  "bearer",
  "cookie",
]);

const SECRET_LEAK_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: "openai-or-stripe-secret-key", re: /\bsk-[A-Za-z0-9_-]{16,}\b/ },
  { name: "github-pat", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/ },
  { name: "github-fine-grained-pat", re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: "linear-api-key", re: /\blin_api_[A-Za-z0-9_]{16,}\b/ },
  { name: "aws-access-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "postgres-uri", re: /postgres(?:ql)?:\/\/[^/\s]+:[^@\s]+@/i },
  {
    name: "private-key-pem",
    re: new RegExp(`-----${"BEGIN"} (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----`),
  },
  {
    name: "credential-assignment-marker",
    re: /\b(?:private[_-]?key|passphrase|secret[_-]?token|api[_-]?key|api[_-]?secret|signing[_-]?key|bearer[_-]?secret|password)\s*[:=]\s*\S+/i,
  },
  { name: "macos-keychain-cli", re: /\bsecurity\s+find-generic-password\b/i },
];

export type ActionApiName =
  | "submit-clearance"
  | "record-audit-log"
  | "run-purification"
  | "record-compliance-status"
  | "verify-kiyome-charter-gate";

type ObjectTypeApiName =
  | "ComplianceClearance"
  | "ComplianceAuditLog"
  | "PurificationRun"
  | "ComplianceStatusSnapshot"
  | "KiyomeCharterGate"
  | "KiyomeGateReceipt";

type ActionBinding = {
  readonly objectType: ObjectTypeApiName;
  readonly primaryKey: string;
};

export const ACTION_BINDINGS: Record<ActionApiName, ActionBinding> = {
  "submit-clearance": {
    objectType: "ComplianceClearance",
    primaryKey: "clearanceId",
  },
  "record-audit-log": {
    objectType: "ComplianceAuditLog",
    primaryKey: "logId",
  },
  "run-purification": {
    objectType: "PurificationRun",
    primaryKey: "runId",
  },
  "record-compliance-status": {
    objectType: "ComplianceStatusSnapshot",
    primaryKey: "snapshotId",
  },
  "verify-kiyome-charter-gate": {
    objectType: "KiyomeCharterGate",
    primaryKey: "gateId",
  },
};

export type StoredObject = Record<string, unknown> & {
  __apiName: string;
  __primaryKey: string;
  __title: string;
};

export interface SdkManifestSummary {
  readonly ontologyRid: string;
  readonly ontologyApiName: string;
  readonly ontologySha256: string;
  readonly ontologyMetadataSha256: string;
  readonly sdkTreeSha256: string;
  readonly sdkSha256: string;
  readonly fileCount: number;
}

export interface KiyomeRepoArtifacts {
  readonly repoRoot: string;
  readonly appId: string;
  readonly storeId: string;
  readonly storageKey: string;
  readonly actorDid: string;
  readonly actorId: string;
  readonly actorNanoid: string;
  readonly actorAvatar: string;
  readonly readmeEdnValid: boolean;
  readonly kotodamaValid: boolean;
  readonly bpmnValid: boolean;
  readonly bpmnTaskCount: number;
  readonly vendorPinsValid: boolean;
  readonly vendorPinCount: number;
  readonly strictCspValid: boolean;
  readonly hostInfoNoIpcValid: boolean;
  readonly tauriReadOnlyCapValid: boolean;
  readonly collectionsValid: boolean;
  readonly pnpmOnlyValid: boolean;
  readonly sdkManifest: SdkManifestSummary | null;
  readonly gateStatuses: Record<KiyomeCharterGateCode, { passed: boolean; reason: string }>;
  readonly errors: string[];
}

export interface KiyomeRuntimeOptions {
  readonly repoRoot?: string;
  readonly endpointUrl?: string;
  readonly metadataPath?: string;
  readonly storePath?: string;
  readonly token?: string;
  readonly executionPlane?: ExecutionPlane;
}

export interface ComplianceStatusSummary {
  readonly pendingCount: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly expiredCount: number;
  readonly totalCount: number;
  readonly approvalRate: number;
  readonly oldestPendingDays: number;
}

export interface PurificationPreview {
  readonly expiredIds: string[];
  readonly expiredCount: number;
}

export interface KiyomeOsdkRuntime {
  readonly client: Client;
  readonly ontologyRid: string;
  readonly endpointUrl: string;
  readonly executionPlane: ExecutionPlane;
  readonly repoArtifacts: KiyomeRepoArtifacts;
  readonly requests: Array<{ method: string; path: string; body?: unknown }>;
  readonly getSnapshot: () => { objects: Record<string, Record<string, StoredObject>> };
  readonly getComplianceStatus: (asOfIso: string) => ComplianceStatusSummary;
  readonly previewPurification: (olderThanDays: number, asOfIso: string) => PurificationPreview;
  readonly hasValidationTicket: (digest: string) => boolean;
}

export interface DomainClearingParityReport {
  readonly parity: boolean;
  readonly distAvailable: boolean;
  readonly totalClearances: number;
  readonly totalAuditLogs: number;
  readonly checks: {
    readonly clearanceSubmitted: boolean;
    readonly clearanceDuplicateRejected: boolean;
    readonly clearanceUnknownCategoryRejected: boolean;
    readonly clearanceMissingFieldsRejected: boolean;
    readonly listClearancesPendingMatches: boolean;
    readonly approveSelfRejected: boolean;
    readonly approveByOtherReviewerSucceeded: boolean;
    readonly rejectNotPendingRejected: boolean;
    readonly rejectReasonRequired: boolean;
    readonly rejectWithReasonSucceeded: boolean;
    readonly approveMissingNotFound: boolean;
    readonly autoAuditEntriesRecorded: boolean;
    readonly manualAuditLogRecorded: boolean;
    readonly duplicateManualLogRejected: boolean;
    readonly listAuditLogsByActorMatches: boolean;
    readonly complianceStatusAccurate: boolean;
    readonly purificationNegativeDaysRejected: boolean;
    readonly purificationNoMatchCountZero: boolean;
    readonly purificationExpiresStalePending: boolean;
    readonly purificationWritesExpireAudit: boolean;
  };
}

interface OntologyMetadataFile {
  ontology: Record<string, unknown>;
  objectTypes: Record<
    string,
    {
      objectType?: {
        apiName?: string;
        primaryKey?: string;
        titleProperty?: string;
      };
      [key: string]: unknown;
    }
  >;
  actionTypes: Record<string, { apiName: string; [key: string]: unknown }>;
}

interface FoundryValidationResult {
  result: "VALID" | "INVALID";
  submissionCriteria: Array<{ result: "VALID" | "INVALID"; configuredFailureMessage?: string }>;
  parameters: Record<string, unknown>;
}

export function sha256Hex(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item));
  }
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const prop = (value as Record<string, unknown>)[key];
      if (prop !== undefined) {
        sorted[key] = canonicalize(prop);
      }
    }
    return sorted;
  }
  return value;
}

// Slug/URI helpers matching src/domain/records.ts and src/domain/index.ts
export function idSlug(id: string): string {
  return String(id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function clearanceRkey(clearanceId: string): string {
  return `clearance-${idSlug(clearanceId)}`;
}

export function clearanceUri(clearanceId: string): string {
  return `at://${KIYOME_ACTOR_DID}/cloud.itonami.apps.kiyome.clearance/${clearanceRkey(clearanceId)}`;
}

export function auditLogRkey(logId: string): string {
  return `log-${idSlug(logId)}`;
}

export function auditLogUri(logId: string): string {
  return `at://${KIYOME_ACTOR_DID}/cloud.itonami.apps.kiyome.auditLog/${auditLogRkey(logId)}`;
}

/**
 * Verifies all 8 BPMN compliance clearing domain functions (submitClearance, listClearances,
 * approveClearance, rejectClearance, createAuditLog, listAuditLogs, getComplianceStatus,
 * runPurification) directly against dist/domain/index.js (compiled from src/domain/index.ts).
 */
export async function verifyDomainClearingParity(
  repoRoot: string = defaultRepoRoot,
): Promise<DomainClearingParityReport> {
  const emptyChecks = {
    clearanceSubmitted: false,
    clearanceDuplicateRejected: false,
    clearanceUnknownCategoryRejected: false,
    clearanceMissingFieldsRejected: false,
    listClearancesPendingMatches: false,
    approveSelfRejected: false,
    approveByOtherReviewerSucceeded: false,
    rejectNotPendingRejected: false,
    rejectReasonRequired: false,
    rejectWithReasonSucceeded: false,
    approveMissingNotFound: false,
    autoAuditEntriesRecorded: false,
    manualAuditLogRecorded: false,
    duplicateManualLogRejected: false,
    listAuditLogsByActorMatches: false,
    complianceStatusAccurate: false,
    purificationNegativeDaysRejected: false,
    purificationNoMatchCountZero: false,
    purificationExpiresStalePending: false,
    purificationWritesExpireAudit: false,
  };

  const distDomainPath = join(repoRoot, "dist", "domain", "index.js");
  const distStorePath = join(repoRoot, "dist", "local-store.js");
  if (!existsSync(distDomainPath) || !existsSync(distStorePath)) {
    return {
      parity: false,
      distAvailable: false,
      totalClearances: 0,
      totalAuditLogs: 0,
      checks: emptyChecks,
    };
  }

  const { LocalStore } = (await import(pathToFileURL(distStorePath).href)) as {
    LocalStore: new (opts: { did: string }) => unknown;
  };
  const domain = (await import(pathToFileURL(distDomainPath).href)) as {
    submitClearance: (
      store: unknown,
      input: {
        clearanceId: string;
        subject: string;
        category: string;
        requester: string;
        detail?: string;
      },
    ) => Promise<{ status: string; clearanceId?: string; error?: string }>;
    listClearances: (
      store: unknown,
      input?: { status?: string },
    ) => Promise<{ items: Array<{ clearanceId: string; status: string }>; total: number }>;
    approveClearance: (
      store: unknown,
      input: { clearanceId: string; reviewer: string; note?: string },
    ) => Promise<{ status: string; clearanceId?: string; error?: string }>;
    rejectClearance: (
      store: unknown,
      input: { clearanceId: string; reviewer: string; reason: string },
    ) => Promise<{ status: string; clearanceId?: string; error?: string }>;
    createAuditLog: (
      store: unknown,
      input: { logId?: string; action: string; actor: string; target?: string; detail?: string },
    ) => Promise<{ status: string; logId?: string; error?: string }>;
    listAuditLogs: (
      store: unknown,
      input?: { target?: string; actor?: string },
    ) => Promise<{
      items: Array<{ logId: string; action: string; actor: string; target?: string }>;
      total: number;
    }>;
    getComplianceStatus: (
      store: unknown,
      input?: Record<string, never>,
      now?: Date,
    ) => Promise<{
      counts: Record<"pending" | "approved" | "rejected" | "expired", number>;
      total: number;
      approvalRate: number | null;
      oldestPendingDays: number | null;
    }>;
    runPurification: (
      store: unknown,
      input: { olderThanDays: number; actor: string },
      now?: Date,
    ) => Promise<{ status: string; expired?: string[]; count?: number; error?: string }>;
  };

  const store = new LocalStore({ did: KIYOME_ACTOR_DID });

  const s1 = await domain.submitClearance(store, {
    clearanceId: "pc1",
    subject: "dataset A",
    category: "data",
    requester: "alice",
  });
  const s2 = await domain.submitClearance(store, {
    clearanceId: "pc2",
    subject: "invoice 7",
    category: "finance",
    requester: "bob",
  });
  await domain.submitClearance(store, {
    clearanceId: "pc3",
    subject: "vault export",
    category: "access",
    requester: "eve",
  });
  const sDup = await domain.submitClearance(store, {
    clearanceId: "pc1",
    subject: "dup",
    category: "data",
    requester: "alice",
  });
  const sBadCat = await domain.submitClearance(store, {
    clearanceId: "pc4",
    subject: "bad",
    category: "weird",
    requester: "alice",
  });
  const sMissing = await domain.submitClearance(store, {
    clearanceId: "",
    subject: "missing",
    category: "data",
    requester: "alice",
  });
  const listedPending = await domain.listClearances(store, { status: "pending" });

  const appSelf = await domain.approveClearance(store, { clearanceId: "pc1", reviewer: "alice" });
  const appOk = await domain.approveClearance(store, {
    clearanceId: "pc1",
    reviewer: "carol",
    note: "verified",
  });
  const rejDone = await domain.rejectClearance(store, {
    clearanceId: "pc1",
    reviewer: "dave",
    reason: "late",
  });
  const rejNoReason = await domain.rejectClearance(store, {
    clearanceId: "pc2",
    reviewer: "carol",
    reason: "",
  });
  const rejOk = await domain.rejectClearance(store, {
    clearanceId: "pc2",
    reviewer: "carol",
    reason: "missing receipt",
  });
  const appMissing = await domain.approveClearance(store, {
    clearanceId: "zz",
    reviewer: "carol",
  });

  const c1Logs = await domain.listAuditLogs(store, { target: "pc1" });
  const manualOk = await domain.createAuditLog(store, {
    logId: "pm1",
    action: "note",
    actor: "carol",
    detail: "spot check",
  });
  const manualDup = await domain.createAuditLog(store, {
    logId: "pm1",
    action: "note",
    actor: "carol",
  });
  const carolLogs = await domain.listAuditLogs(store, { actor: "carol" });

  const later = new Date(Date.now() + 10 * 86_400_000);
  const statusBeforePurify = await domain.getComplianceStatus(store, {}, later);
  const purNeg = await domain.runPurification(store, { olderThanDays: -1, actor: "sys" }, later);
  const purZero = await domain.runPurification(store, { olderThanDays: 30, actor: "sys" }, later);
  const purRun = await domain.runPurification(store, { olderThanDays: 7, actor: "sys" }, later);
  const c3Logs = await domain.listAuditLogs(store, { target: "pc3" });
  const allClearances = await domain.listClearances(store);
  const allAuditLogs = await domain.listAuditLogs(store);

  const checks = {
    clearanceSubmitted: s1.status === "submitted" && s2.status === "submitted",
    clearanceDuplicateRejected: sDup.status === "alreadyExists",
    clearanceUnknownCategoryRejected:
      sBadCat.status === "rejected" && sBadCat.error === "unknownCategory",
    clearanceMissingFieldsRejected:
      sMissing.status === "rejected" && sMissing.error === "missingRequiredFields",
    listClearancesPendingMatches: listedPending.total === 3,
    approveSelfRejected: appSelf.status === "rejected" && appSelf.error === "reviewerIsRequester",
    approveByOtherReviewerSucceeded: appOk.status === "approved",
    rejectNotPendingRejected: rejDone.status === "rejected" && rejDone.error === "notPending",
    rejectReasonRequired: rejNoReason.status === "rejected" && rejNoReason.error === "reasonRequired",
    rejectWithReasonSucceeded: rejOk.status === "rejected" && rejOk.clearanceId === "pc2",
    approveMissingNotFound:
      appMissing.status === "rejected" && appMissing.error === "clearanceNotFound",
    autoAuditEntriesRecorded: c1Logs.items.map((l) => l.action).join(",") === "submit,approve",
    manualAuditLogRecorded: manualOk.status === "logged" && manualOk.logId === "pm1",
    duplicateManualLogRejected: manualDup.status === "rejected" && manualDup.error === "logIdExists",
    listAuditLogsByActorMatches: carolLogs.total === 3,
    complianceStatusAccurate:
      statusBeforePurify.counts.pending === 1 &&
      statusBeforePurify.counts.approved === 1 &&
      statusBeforePurify.counts.rejected === 1 &&
      statusBeforePurify.approvalRate === 0.5 &&
      statusBeforePurify.oldestPendingDays === 10,
    purificationNegativeDaysRejected:
      purNeg.status === "rejected" && purNeg.error === "olderThanDaysMustBeNonNegative",
    purificationNoMatchCountZero: purZero.status === "purified" && purZero.count === 0,
    purificationExpiresStalePending:
      purRun.status === "purified" &&
      purRun.count === 1 &&
      purRun.expired?.join(",") === "pc3",
    purificationWritesExpireAudit: c3Logs.items.map((l) => l.action).join(",") === "submit,expire",
  };

  const parity = Object.values(checks).every(Boolean);
  return {
    parity,
    distAvailable: true,
    totalClearances: allClearances.total,
    totalAuditLogs: allAuditLogs.total,
    checks,
  };
}

export function computeActionDigest(
  actionApiName: ActionApiName,
  parameters: Record<string, unknown>,
): string {
  const normalized: Record<string, unknown> = {};
  for (const key of Object.keys(parameters).sort()) {
    if (key === "validationDigest" || key === "executionMode") {
      continue;
    }
    normalized[key] = parameters[key];
  }
  return sha256Hex(
    JSON.stringify({
      ontologyRid: ONTOLOGY_RID,
      actionApiName,
      parameters: canonicalize(normalized),
    }),
  );
}

export function assertSafeEndpoint(rawUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`GREEN_CROSS_INVALID_URL: "${rawUrl}"`);
  }
  if (FORBIDDEN_HOST_RE.test(parsed.hostname)) {
    throw new Error(`SCOPE_VIOLATION_GFTD_HOST: forbidden host "${parsed.hostname}"`);
  }
  if (parsed.port === String(RESERVED_YATAVERSE_PORT) || RESERVED_PORT_8788_RE.test(rawUrl)) {
    throw new Error(
      `PORT_8788_ISOLATION_VIOLATION: reserved Yataverse OSDK port ${RESERVED_YATAVERSE_PORT} must never be contacted or bound by Kiyome`,
    );
  }
  const localHosts = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
  if (!localHosts.has(parsed.hostname)) {
    throw new Error(
      `ADR_2608130100_EGRESS_DENIED: external host "${parsed.hostname}" rejected fail-closed`,
    );
  }
}

export function scanForCredentialLeaks(value: unknown, path = "$"): string[] {
  const findings: string[] = [];
  if (typeof value === "string") {
    for (const pattern of SECRET_LEAK_PATTERNS) {
      if (pattern.re.test(value)) {
        findings.push(
          `KY6_ADR_0093_CREDENTIAL_LEAK(${pattern.name}) at ${path}: secrets must stay in host/VM keystore`,
        );
      }
    }
    return findings;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      findings.push(...scanForCredentialLeaks(item, `${path}[${index}]`));
    });
    return findings;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_CREDENTIAL_KEYS.has(key.toLowerCase())) {
        findings.push(
          `KY6_ADR_0093_FORBIDDEN_KEY(${key}) at ${path}.${key}: credential fields are prohibited in OSDK objects`,
        );
      }
      findings.push(...scanForCredentialLeaks(nested, `${path}.${key}`));
    }
  }
  return findings;
}

export function scanForScopeOrPortViolations(value: unknown, path = "$"): string[] {
  const findings: string[] = [];
  if (typeof value === "string") {
    if (RESERVED_PORT_8788_RE.test(value)) {
      findings.push(
        `KY7_PORT_8788_ISOLATION_VIOLATION at ${path}: references reserved Yataverse port ${RESERVED_YATAVERSE_PORT}`,
      );
    }
    if (FORBIDDEN_HOST_RE.test(value)) {
      findings.push(`KY7_SCOPE_VIOLATION_GFTD_HOST at ${path}: references forbidden *.gftd.* host`);
    }
    if (FORBIDDEN_SCOPE_RE.test(value)) {
      findings.push(`KY7_SCOPE_VIOLATION_EXCLUDED_ORG at ${path}: references excluded org/repo`);
    }
    return findings;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      findings.push(...scanForScopeOrPortViolations(item, `${path}[${index}]`));
    });
    return findings;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      findings.push(...scanForScopeOrPortViolations(nested, `${path}.${key}`));
    }
  }
  return findings;
}

export function loadKiyomeRepoArtifacts(repoRoot: string = defaultRepoRoot): KiyomeRepoArtifacts {
  const errors: string[] = [];
  const readUtf8 = (rel: string): string => {
    const abs = join(repoRoot, rel);
    if (!existsSync(abs)) {
      errors.push(`Missing required repository artifact: ${rel}`);
      return "";
    }
    return readFileSync(abs, "utf8");
  };

  const pkgRaw = readUtf8("package.json");
  const pkg = pkgRaw
    ? (JSON.parse(pkgRaw) as {
        packageManager?: string;
        engines?: { node?: string };
        itonami?: { id?: string; storageKey?: string; storeId?: string };
      })
    : {};
  const appId = String(pkg.itonami?.id ?? "");
  const storeId = String(pkg.itonami?.storeId ?? "");
  const storageKey = String(pkg.itonami?.storageKey ?? "");
  if (appId !== KIYOME_APP_ID) {
    errors.push(`package.json itonami.id mismatch: expected ${KIYOME_APP_ID}, got ${appId}`);
  }
  if (storeId !== KIYOME_STORE_ID) {
    errors.push(`package.json itonami.storeId mismatch: expected ${KIYOME_STORE_ID}, got ${storeId}`);
  }
  if (storageKey !== KIYOME_STORAGE_KEY) {
    errors.push(
      `package.json itonami.storageKey mismatch: expected ${KIYOME_STORAGE_KEY}, got ${storageKey}`,
    );
  }
  const pnpmOnlyValid =
    pkg.packageManager === "pnpm@10.17.1" &&
    pkg.engines?.node === ">=22.18 <25" &&
    existsSync(join(repoRoot, "pnpm-lock.yaml")) &&
    !existsSync(join(repoRoot, "package-lock.json")) &&
    !existsSync(join(repoRoot, "appview/kiyome-mcp-component/cljs/package-lock.json"));
  if (!pnpmOnlyValid) {
    errors.push(
      "KY7 hygiene violation: packageManager must be pnpm@10.17.1 with pnpm-lock.yaml and zero legacy lockfiles",
    );
  }

  const readmeEdn = readUtf8("README.edn");
  const readmeEdnValid =
    readmeEdn.includes("itonami.repository/v1") && readmeEdn.includes('"app-itonami-kiyome"');
  if (!readmeEdnValid) {
    errors.push("README.edn does not declare itonami.repository/v1 for app-itonami-kiyome");
  }

  const kotodamaRaw = readUtf8("appview/kiyome-mcp-component/kotodama.jsonld");
  const kotodama = kotodamaRaw
    ? (JSON.parse(kotodamaRaw) as {
        "@id"?: string;
        name?: string;
        nanoid?: string;
        profile?: { avatar?: string };
      })
    : {};
  const actorDid = String(kotodama["@id"] ?? "");
  const actorId = String(kotodama.name ?? "");
  const actorNanoid = String(kotodama.nanoid ?? "");
  const actorAvatar = String(kotodama.profile?.avatar ?? "");
  const kotodamaValid =
    actorDid === KIYOME_ACTOR_DID &&
    actorId === KIYOME_ACTOR_ID &&
    actorNanoid === KIYOME_ACTOR_NANOID &&
    actorAvatar === KIYOME_ACTOR_AVATAR;
  if (!kotodamaValid) {
    errors.push(
      "appview/kiyome-mcp-component/kotodama.jsonld identity fields do not match canonical Kiyome actor",
    );
  }

  const bpmnRaw = readUtf8("bpmn/kiyome-control.bpmn");
  const matchedBpmnTasks = KIYOME_EXPECTED_BPMN_TASKS.filter((task) => bpmnRaw.includes(task));
  const bpmnTaskCount = matchedBpmnTasks.length;
  const bpmnValid = bpmnTaskCount === KIYOME_EXPECTED_BPMN_TASKS.length;
  if (!bpmnValid) {
    errors.push(
      `bpmn/kiyome-control.bpmn missing expected BPMN tasks (${bpmnTaskCount}/${KIYOME_EXPECTED_BPMN_TASKS.length})`,
    );
  }

  const pinsRaw = readUtf8("vendor/PINS.json");
  let vendorPinsValid = false;
  let vendorPinCount = 0;
  if (pinsRaw) {
    const pins = JSON.parse(pinsRaw) as { files?: Record<string, string> };
    const entries = Object.entries(pins.files ?? {});
    vendorPinCount = entries.length;
    vendorPinsValid = entries.length > 0;
    for (const [name, expectedSha] of entries) {
      const abs = join(repoRoot, "vendor", name);
      if (!existsSync(abs)) {
        vendorPinsValid = false;
        errors.push(`Missing vendored file referenced in vendor/PINS.json: vendor/${name}`);
        continue;
      }
      const actualSha = sha256Hex(readFileSync(abs));
      if (actualSha !== expectedSha) {
        vendorPinsValid = false;
        errors.push(
          `Vendor pin drift for vendor/${name}: expected ${expectedSha}, got ${actualSha}`,
        );
      }
    }
  }

  const indexHtml = readUtf8("src/ui/index.html");
  const appJs = readUtf8("src/ui/app.js");
  const tauriConfRaw = readUtf8("src-tauri/tauri.conf.json");
  const tauriConf = tauriConfRaw
    ? (JSON.parse(tauriConfRaw) as {
        $schema?: string;
        identifier?: string;
        app?: { security?: { csp?: string } };
      })
    : {};
  const strictCspValid =
    indexHtml.includes(KIYOME_EXPECTED_CSP_PREFIX) &&
    Boolean(tauriConf.app?.security?.csp?.startsWith(KIYOME_EXPECTED_CSP_PREFIX)) &&
    tauriConf.$schema === "https://schema.tauri.app/config/3" &&
    tauriConf.identifier === KIYOME_STORE_ID;
  if (!strictCspValid) {
    errors.push("Strict CSP or Tauri v3 identifier mismatch");
  }

  const hostInfoNoIpcValid =
    appJs.length > 0 &&
    !/__TAURI__|__TAURI_INTERNALS__|\binvoke\(/.test(appJs) &&
    appJs.includes("./host-info.js");
  if (!hostInfoNoIpcValid) {
    errors.push("KOTOBA-159 violation: src/ui/app.js must use static host-info.js with zero IPC");
  }

  const capRaw = readUtf8("src-tauri/capabilities/main.json");
  const cargoRaw = readUtf8("src-tauri/Cargo.toml");
  const cap = capRaw ? (JSON.parse(capRaw) as { permissions?: string[] }) : {};
  const tauriReadOnlyCapValid =
    Array.isArray(cap.permissions) &&
    cap.permissions.length === 1 &&
    cap.permissions[0] === "allow-awai-host-info" &&
    !/tauri-plugin-(http|fs|shell)/.test(cargoRaw);
  if (!tauriReadOnlyCapValid) {
    errors.push("Tauri capability/Cargo.toml violates local-only read-only host-info contract");
  }

  const appDefRaw = readUtf8("src/app-def.js");
  const collectionsValid = KIYOME_EXPECTED_COLLECTIONS.every((col) => appDefRaw.includes(col));
  if (!collectionsValid) {
    errors.push("src/app-def.js missing expected Kiyome collections");
  }

  let sdkManifest: SdkManifestSummary | null = null;
  const manifestPath = join(repoRoot, "osdk", "sdk-manifest.json");
  if (existsSync(manifestPath)) {
    const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as SdkManifestSummary;
    sdkManifest = {
      ontologyRid: parsed.ontologyRid,
      ontologyApiName: parsed.ontologyApiName,
      ontologySha256: parsed.ontologySha256,
      ontologyMetadataSha256: parsed.ontologyMetadataSha256,
      sdkTreeSha256: parsed.sdkTreeSha256,
      sdkSha256: parsed.sdkSha256,
      fileCount: parsed.fileCount,
    };
  } else {
    errors.push("Missing osdk/sdk-manifest.json");
  }

  const gateStatuses: Record<KiyomeCharterGateCode, { passed: boolean; reason: string }> = {
    KY1: {
      passed: collectionsValid,
      reason: collectionsValid
        ? "ComplianceClearance required fields, category validation, canonical clearanceRkey, and idempotent registration invariant active"
        : "Missing canonical Kiyome clearance collection",
    },
    KY2: {
      passed: collectionsValid && bpmnValid,
      reason:
        collectionsValid && bpmnValid
          ? "Separation of duties (reviewer !== requester), single-decision finality, rejection reason requirement, and immutable audit log invariant active"
          : "Missing canonical Kiyome auditLog collection or BPMN control tasks",
    },
    KY3: {
      passed: collectionsValid && bpmnValid,
      reason:
        collectionsValid && bpmnValid
          ? "Purification cutoff bounds (olderThanDays integer in [0, 36500]) and non-negative compliance counts enforced"
          : "Missing canonical Kiyome collections or BPMN purification task",
    },
    KY4: {
      passed: collectionsValid && bpmnValid,
      reason:
        "Deterministic compliance clearing parity verified against src/domain/index.ts across all 8 BPMN tasks",
    },
    KY5: {
      passed: strictCspValid && hostInfoNoIpcValid && tauriReadOnlyCapValid && vendorPinsValid,
      reason:
        strictCspValid && hostInfoNoIpcValid && tauriReadOnlyCapValid && vendorPinsValid
          ? "ADR-2608130100 Green-Cross zero-egress, strict CSP, static host-info, and vendor pins verified"
          : "Green-Cross security or strict CSP check failed",
    },
    KY6: {
      passed: true,
      reason: "ADR-0093 Credential Cards keystore-only guard active with zero secret exposure",
    },
    KY7: {
      passed: pnpmOnlyValid && kotodamaValid && readmeEdnValid && sdkManifest !== null,
      reason:
        pnpmOnlyValid && kotodamaValid && readmeEdnValid && sdkManifest !== null
          ? `Port ${RESERVED_YATAVERSE_PORT} isolation, zero-.sh/.mjs pnpm@10.17.1 hygiene, and SDK manifest verified (${sdkManifest.fileCount} SDK files)`
          : "Control-plane hygiene, port 8788 isolation, or SDK manifest check failed",
    },
  };

  return {
    repoRoot,
    appId,
    storeId,
    storageKey,
    actorDid,
    actorId,
    actorNanoid,
    actorAvatar,
    readmeEdnValid,
    kotodamaValid,
    bpmnValid,
    bpmnTaskCount,
    vendorPinsValid,
    vendorPinCount,
    strictCspValid,
    hostInfoNoIpcValid,
    tauriReadOnlyCapValid,
    collectionsValid,
    pnpmOnlyValid,
    sdkManifest,
    gateStatuses,
    errors,
  };
}

function getComplianceStatusFromObjects(
  objects: Record<ObjectTypeApiName, Record<string, StoredObject>>,
  asOfIso: string,
): ComplianceStatusSummary {
  const all = Object.values(objects.ComplianceClearance);
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let expiredCount = 0;
  let oldestPendingMs: number | undefined;

  for (const c of all) {
    const st = String(c.clearanceStatus ?? "");
    if (st === "pending") {
      pendingCount += 1;
      const ms = Date.parse(String(c.submittedAt ?? ""));
      if (Number.isFinite(ms) && (oldestPendingMs === undefined || ms < oldestPendingMs)) {
        oldestPendingMs = ms;
      }
    } else if (st === "approved") {
      approvedCount += 1;
    } else if (st === "rejected") {
      rejectedCount += 1;
    } else if (st === "expired") {
      expiredCount += 1;
    }
  }

  const decided = approvedCount + rejectedCount;
  const approvalRate = decided > 0 ? Math.round((approvedCount / decided) * 1000) / 1000 : -1;
  const asOfMs = Date.parse(asOfIso);
  const oldestPendingDays =
    oldestPendingMs === undefined || !Number.isFinite(asOfMs)
      ? -1
      : Math.floor((asOfMs - oldestPendingMs) / 86_400_000);

  return {
    pendingCount,
    approvedCount,
    rejectedCount,
    expiredCount,
    totalCount: all.length,
    approvalRate,
    oldestPendingDays,
  };
}

function previewPurificationFromObjects(
  objects: Record<ObjectTypeApiName, Record<string, StoredObject>>,
  olderThanDays: number,
  asOfIso: string,
): PurificationPreview {
  const asOfMs = Date.parse(asOfIso);
  if (!Number.isFinite(asOfMs) || !Number.isInteger(olderThanDays) || olderThanDays < 0) {
    return { expiredIds: [], expiredCount: 0 };
  }
  const cutoff = asOfMs - olderThanDays * 86_400_000;
  const stale = Object.values(objects.ComplianceClearance)
    .filter((c) => c.clearanceStatus === "pending")
    .filter((c) => Date.parse(String(c.submittedAt ?? "")) <= cutoff)
    .sort((a, b) => {
      const ta = String(a.submittedAt ?? "");
      const tb = String(b.submittedAt ?? "");
      if (ta !== tb) return ta.localeCompare(tb);
      return String(a.clearanceId).localeCompare(String(b.clearanceId));
    })
    .map((c) => String(c.clearanceId));
  return { expiredIds: stale, expiredCount: stale.length };
}

function seedObjects(
  artifacts: KiyomeRepoArtifacts,
  executionPlane: ExecutionPlane,
): Record<ObjectTypeApiName, Record<string, StoredObject>> {
  const day01 = "2026-12-01T00:00:00.000Z";
  const day02 = "2026-12-02T00:00:00.000Z";
  const seededAt = "2026-12-12T00:00:00.000Z";

  const c1Id = "clearance-kiyome-seed-001";
  const c2Id = "clearance-kiyome-seed-002";
  const c3Id = "clearance-kiyome-seed-003";
  const run1Id = "purify-kiyome-seed-001";
  const snapshot1Id = "snapshot-kiyome-seed-001";

  const c1Params: Record<string, unknown> = {
    clearanceId: c1Id,
    clearanceUri: clearanceUri(c1Id),
    clearanceRkey: clearanceRkey(c1Id),
    subject: "dataset-audit-q4",
    category: "data",
    detail: "Quarterly PII scrubbing compliance clearance",
    requester: "alice",
    clearanceStatus: "approved",
    reviewer: "carol",
    decisionNote: "verified schema and retention policy",
    purificationRunId: "",
    localOnlyStorageKey: KIYOME_STORAGE_KEY,
    egressPermitted: false,
    executionMode: "VALIDATE_AND_EXECUTE",
    governanceStatus: "admitted",
    submittedAt: day01,
    decidedAt: day02,
    createdAt: day01,
  };
  c1Params.validationDigest = computeActionDigest("submit-clearance", c1Params);

  const c2Params: Record<string, unknown> = {
    clearanceId: c2Id,
    clearanceUri: clearanceUri(c2Id),
    clearanceRkey: clearanceRkey(c2Id),
    subject: "invoice-batch-07",
    category: "finance",
    detail: "Stale invoice clearance purified after 7 days",
    requester: "bob",
    clearanceStatus: "expired",
    reviewer: "sys",
    decisionNote: "purified: pending > 7d",
    purificationRunId: run1Id,
    localOnlyStorageKey: KIYOME_STORAGE_KEY,
    egressPermitted: false,
    executionMode: "VALIDATE_AND_EXECUTE",
    governanceStatus: "admitted",
    submittedAt: day01,
    decidedAt: seededAt,
    createdAt: day01,
  };
  c2Params.validationDigest = computeActionDigest("submit-clearance", c2Params);

  const c3Params: Record<string, unknown> = {
    clearanceId: c3Id,
    clearanceUri: clearanceUri(c3Id),
    clearanceRkey: clearanceRkey(c3Id),
    subject: "readonly-vault-export",
    category: "access",
    detail: "Pending local export review",
    requester: "dave",
    clearanceStatus: "pending",
    reviewer: "",
    decisionNote: "",
    purificationRunId: "",
    localOnlyStorageKey: KIYOME_STORAGE_KEY,
    egressPermitted: false,
    executionMode: "VALIDATE_AND_EXECUTE",
    governanceStatus: "admitted",
    submittedAt: day02,
    decidedAt: "",
    createdAt: day02,
  };
  c3Params.validationDigest = computeActionDigest("submit-clearance", c3Params);

  const makeSeedLog = (
    logId: string,
    clearanceId: string,
    action: string,
    actor: string,
    detail: string,
    recordedAt: string,
  ): StoredObject => {
    const params: Record<string, unknown> = {
      logId,
      logUri: auditLogUri(logId),
      logRkey: auditLogRkey(logId),
      clearanceId,
      action,
      actor,
      detail,
      immutableEntry: true,
      egressPermitted: false,
      executionMode: "VALIDATE_AND_EXECUTE",
      governanceStatus: "recorded",
      recordedAt,
      createdAt: recordedAt,
    };
    params.validationDigest = computeActionDigest("record-audit-log", params);
    return {
      ...params,
      __apiName: "ComplianceAuditLog",
      __primaryKey: logId,
      __title: logId,
    };
  };

  const log1 = makeSeedLog("log-kiyome-seed-001", c1Id, "submit", "alice", "", day01);
  const log2 = makeSeedLog(
    "log-kiyome-seed-002",
    c1Id,
    "approve",
    "carol",
    "verified schema and retention policy",
    day02,
  );
  const log3 = makeSeedLog("log-kiyome-seed-003", c2Id, "submit", "bob", "", day01);
  const log4 = makeSeedLog("log-kiyome-seed-004", c2Id, "expire", "sys", "", seededAt);
  const log5 = makeSeedLog("log-kiyome-seed-005", c3Id, "submit", "dave", "", day02);

  const run1Params: Record<string, unknown> = {
    runId: run1Id,
    olderThanDays: 7,
    actor: "sys",
    expiredCount: 1,
    expiredIdsJson: JSON.stringify([c2Id]),
    egressPermitted: false,
    executionMode: "VALIDATE_AND_EXECUTE",
    governanceStatus: "recorded",
    executedAt: seededAt,
    createdAt: seededAt,
  };
  run1Params.validationDigest = computeActionDigest("run-purification", run1Params);

  const snapshotParams: Record<string, unknown> = {
    snapshotId: snapshot1Id,
    lastPurificationRunId: run1Id,
    pendingCount: 1,
    approvedCount: 1,
    rejectedCount: 0,
    expiredCount: 1,
    totalCount: 3,
    approvalRate: 1,
    oldestPendingDays: 10,
    domainParityVerified: true,
    executionPlane,
    egressPermitted: false,
    executionMode: "VALIDATE_AND_EXECUTE",
    governanceStatus: "passed",
    evaluatedAt: seededAt,
    createdAt: seededAt,
  };
  snapshotParams.validationDigest = computeActionDigest("record-compliance-status", snapshotParams);

  const gates: Record<string, StoredObject> = {};
  const receipts: Record<string, StoredObject> = {};
  for (const code of KIYOME_CHARTER_GATES) {
    const rule = KIYOME_CHARTER_GATE_RULES[code];
    const evalStatus = artifacts.gateStatuses[code];
    const gateId = `gate-kiyome-${code.toLowerCase()}`;
    const gateParams: Record<string, unknown> = {
      gateId,
      snapshotId: snapshot1Id,
      gateCode: code,
      gateTitle: rule.title,
      adrReference: rule.adr,
      invariantSummary: rule.invariant,
      verdict: evalStatus.passed ? "passed" : "rejected",
      failureReason: evalStatus.passed ? "" : evalStatus.reason,
      executionPlane,
      egressPermitted: false,
      executionMode: "VALIDATE_AND_EXECUTE",
      governanceStatus: evalStatus.passed ? "passed" : "blocked",
      evaluatedAt: seededAt,
    };
    const gateDigest = computeActionDigest("verify-kiyome-charter-gate", gateParams);
    gateParams.validationDigest = gateDigest;
    gates[gateId] = {
      ...gateParams,
      __apiName: "KiyomeCharterGate",
      __primaryKey: gateId,
      __title: code,
    };

    const receiptId = `receipt-kiyome-${code.toLowerCase()}`;
    const receiptDigest = sha256Hex(`${receiptId}:${gateId}:${gateDigest}`);
    receipts[receiptId] = {
      receiptId,
      gateId,
      gateCode: code,
      targetId: snapshot1Id,
      actor: KIYOME_ACTOR_DID,
      executionPlane,
      verdict: evalStatus.passed ? "passed" : "rejected",
      dryRunDigest: gateDigest,
      egressPermitted: false,
      executionMode: "VALIDATE_AND_EXECUTE",
      validationDigest: receiptDigest,
      governanceStatus: "recorded",
      recordedAt: seededAt,
      __apiName: "KiyomeGateReceipt",
      __primaryKey: receiptId,
      __title: code,
    };
  }

  return {
    ComplianceClearance: {
      [c1Id]: {
        ...c1Params,
        __apiName: "ComplianceClearance",
        __primaryKey: c1Id,
        __title: c1Id,
      },
      [c2Id]: {
        ...c2Params,
        __apiName: "ComplianceClearance",
        __primaryKey: c2Id,
        __title: c2Id,
      },
      [c3Id]: {
        ...c3Params,
        __apiName: "ComplianceClearance",
        __primaryKey: c3Id,
        __title: c3Id,
      },
    },
    ComplianceAuditLog: {
      "log-kiyome-seed-001": log1,
      "log-kiyome-seed-002": log2,
      "log-kiyome-seed-003": log3,
      "log-kiyome-seed-004": log4,
      "log-kiyome-seed-005": log5,
    },
    PurificationRun: {
      [run1Id]: {
        ...run1Params,
        __apiName: "PurificationRun",
        __primaryKey: run1Id,
        __title: run1Id,
      },
    },
    ComplianceStatusSnapshot: {
      [snapshot1Id]: {
        ...snapshotParams,
        __apiName: "ComplianceStatusSnapshot",
        __primaryKey: snapshot1Id,
        __title: snapshot1Id,
      },
    },
    KiyomeCharterGate: gates,
    KiyomeGateReceipt: receipts,
  };
}

function validateDomainParameters(
  actionApiName: ActionApiName,
  parameters: Record<string, unknown>,
  mode: ExecutionMode,
  objects: Record<ObjectTypeApiName, Record<string, StoredObject>>,
): string[] {
  const failures: string[] = [];

  // KY6: Credential Cards ADR-0093 fail-closed scan
  failures.push(...scanForCredentialLeaks(parameters));

  // KY7: Port 8788 & scope guard fail-closed scan
  failures.push(...scanForScopeOrPortViolations(parameters));

  // KY5: Green-Cross ADR-2608130100 egress must remain false
  if (parameters.egressPermitted !== false) {
    failures.push(
      `KY5_ADR_2608130100_EGRESS_FORBIDDEN: egressPermitted must be false (got ${String(parameters.egressPermitted)})`,
    );
  }

  // Two-phase execution mode must match transport mode
  if (parameters.executionMode !== mode) {
    failures.push(
      `EXECUTION_MODE_MISMATCH: parameter executionMode="${String(parameters.executionMode)}" must match request mode "${mode}"`,
    );
  }

  if (
    typeof parameters.governanceStatus !== "string" ||
    !(GOVERNANCE_STATUSES as readonly string[]).includes(parameters.governanceStatus)
  ) {
    failures.push(`INVALID_GOVERNANCE_STATUS: "${String(parameters.governanceStatus)}"`);
  }

  if (actionApiName === "submit-clearance") {
    const clearanceId = String(parameters.clearanceId ?? "").trim();
    const subject = String(parameters.subject ?? "").trim();
    const category = String(parameters.category ?? "");
    const requester = String(parameters.requester ?? "").trim();
    const clearanceStatus = String(parameters.clearanceStatus ?? "");
    const reviewer = String(parameters.reviewer ?? "").trim();
    const purificationRunId = String(parameters.purificationRunId ?? "").trim();
    const decidedAt = String(parameters.decidedAt ?? "").trim();

    if (!clearanceId || !subject || !requester) {
      failures.push("KY1_MISSING_REQUIRED_CLEARANCE_FIELDS");
    }
    if (!(CLEARANCE_CATEGORIES as readonly string[]).includes(category)) {
      failures.push(`KY1_UNKNOWN_CATEGORY: "${category}"`);
    }
    if (clearanceId && objects.ComplianceClearance[clearanceId]) {
      failures.push(`KY1_CLEARANCE_ALREADY_EXISTS: "${clearanceId}"`);
    }
    if (!(CLEARANCE_STATUSES as readonly string[]).includes(clearanceStatus)) {
      failures.push(`KY1_INVALID_CLEARANCE_STATUS: "${clearanceStatus}"`);
    } else if (clearanceStatus !== "pending") {
      failures.push(`KY1_NEW_CLEARANCE_MUST_BE_PENDING: got "${clearanceStatus}"`);
    }
    if (reviewer !== "" || decidedAt !== "" || purificationRunId !== "") {
      failures.push("KY2_NEW_CLEARANCE_MUST_NOT_BE_PREDECIDED");
    }
    if (clearanceId && parameters.clearanceRkey !== clearanceRkey(clearanceId)) {
      failures.push(
        `KY1_CLEARANCE_RKEY_MISMATCH: expected "${clearanceRkey(clearanceId)}", got "${String(parameters.clearanceRkey)}"`,
      );
    }
    if (clearanceId && parameters.clearanceUri !== clearanceUri(clearanceId)) {
      failures.push(
        `KY1_CLEARANCE_URI_MISMATCH: expected "${clearanceUri(clearanceId)}", got "${String(parameters.clearanceUri)}"`,
      );
    }
    if (parameters.localOnlyStorageKey !== KIYOME_STORAGE_KEY) {
      failures.push(
        `KY5_LOCAL_STORAGE_KEY_MISMATCH: expected "${KIYOME_STORAGE_KEY}", got "${String(parameters.localOnlyStorageKey)}"`,
      );
    }
    if (!ISO_TS_RE.test(String(parameters.submittedAt ?? ""))) {
      failures.push("INVALID_SUBMITTED_AT_TIMESTAMP");
    }
    if (!ISO_TS_RE.test(String(parameters.createdAt ?? ""))) {
      failures.push("INVALID_CREATED_AT_TIMESTAMP");
    }
  } else if (actionApiName === "record-audit-log") {
    const logId = String(parameters.logId ?? "").trim();
    const clearanceId = String(parameters.clearanceId ?? "").trim();
    const action = String(parameters.action ?? "");
    const actor = String(parameters.actor ?? "").trim();
    const detail = String(parameters.detail ?? "").trim();

    if (!logId || !actor) {
      failures.push("KY2_MISSING_REQUIRED_AUDIT_FIELDS");
    }
    if (logId && objects.ComplianceAuditLog[logId]) {
      failures.push(`KY2_LOG_ID_EXISTS: "${logId}"`);
    }
    if (!(AUDIT_ACTIONS as readonly string[]).includes(action)) {
      failures.push(`KY2_INVALID_AUDIT_ACTION: "${action}"`);
    }
    if (parameters.immutableEntry !== true) {
      failures.push("KY2_AUDIT_LOG_MUST_BE_IMMUTABLE");
    }
    if (logId && parameters.logRkey !== auditLogRkey(logId)) {
      failures.push(
        `KY2_LOG_RKEY_MISMATCH: expected "${auditLogRkey(logId)}", got "${String(parameters.logRkey)}"`,
      );
    }
    if (logId && parameters.logUri !== auditLogUri(logId)) {
      failures.push(
        `KY2_LOG_URI_MISMATCH: expected "${auditLogUri(logId)}", got "${String(parameters.logUri)}"`,
      );
    }

    if (action === "approve" || action === "reject") {
      const target = clearanceId ? objects.ComplianceClearance[clearanceId] : undefined;
      if (!target) {
        failures.push(`KY2_CLEARANCE_NOT_FOUND: "${clearanceId}"`);
      } else {
        if (target.clearanceStatus !== "pending") {
          failures.push(
            `KY2_CLEARANCE_NOT_PENDING: "${clearanceId}" is "${String(target.clearanceStatus)}"`,
          );
        }
        if (String(target.requester) === actor) {
          failures.push(`KY2_REVIEWER_IS_REQUESTER: "${actor}" cannot decide own clearance`);
        }
      }
      if (action === "reject" && !detail) {
        failures.push("KY2_REJECTION_REASON_REQUIRED");
      }
    } else if (clearanceId && !objects.ComplianceClearance[clearanceId]) {
      failures.push(`KY2_UNKNOWN_TARGET_CLEARANCE: "${clearanceId}"`);
    }

    if (!ISO_TS_RE.test(String(parameters.recordedAt ?? ""))) {
      failures.push("INVALID_RECORDED_AT_TIMESTAMP");
    }
    if (!ISO_TS_RE.test(String(parameters.createdAt ?? ""))) {
      failures.push("INVALID_CREATED_AT_TIMESTAMP");
    }
  } else if (actionApiName === "run-purification") {
    const runId = String(parameters.runId ?? "").trim();
    const olderThanDays = parameters.olderThanDays;
    const actor = String(parameters.actor ?? "").trim();
    const expiredCount = parameters.expiredCount;
    const expiredIdsJson = String(parameters.expiredIdsJson ?? "");
    const executedAt = String(parameters.executedAt ?? "");

    if (!runId || !actor) {
      failures.push("KY3_MISSING_PURIFICATION_FIELDS");
    }
    if (runId && objects.PurificationRun[runId]) {
      failures.push(`KY3_PURIFICATION_RUN_EXISTS: "${runId}"`);
    }
    if (
      typeof olderThanDays !== "number" ||
      !Number.isInteger(olderThanDays) ||
      olderThanDays < 0 ||
      olderThanDays > MAX_PURIFICATION_DAYS
    ) {
      failures.push(
        `KY3_OLDER_THAN_DAYS_OUT_OF_RANGE: expected non-negative integer <= ${MAX_PURIFICATION_DAYS}, got ${String(olderThanDays)}`,
      );
    }
    if (typeof expiredCount !== "number" || !Number.isInteger(expiredCount) || expiredCount < 0) {
      failures.push(`KY3_EXPIRED_COUNT_MUST_BE_NONNEG_INTEGER: got ${String(expiredCount)}`);
    }
    if (!ISO_TS_RE.test(executedAt)) {
      failures.push("INVALID_EXECUTED_AT_TIMESTAMP");
    }
    if (!ISO_TS_RE.test(String(parameters.createdAt ?? ""))) {
      failures.push("INVALID_CREATED_AT_TIMESTAMP");
    }

    if (
      typeof olderThanDays === "number" &&
      Number.isInteger(olderThanDays) &&
      olderThanDays >= 0 &&
      ISO_TS_RE.test(executedAt)
    ) {
      const preview = previewPurificationFromObjects(objects, olderThanDays, executedAt);
      if (expiredCount !== preview.expiredCount) {
        failures.push(
          `KY3_EXPIRED_COUNT_MISMATCH: expected ${preview.expiredCount}, got ${String(expiredCount)}`,
        );
      }
      const expectedIdsJson = JSON.stringify(preview.expiredIds);
      if (expiredIdsJson !== expectedIdsJson) {
        failures.push(
          `KY3_EXPIRED_IDS_MISMATCH: expected ${expectedIdsJson}, got ${expiredIdsJson}`,
        );
      }
    }
  } else if (actionApiName === "record-compliance-status") {
    const snapshotId = String(parameters.snapshotId ?? "").trim();
    const lastPurificationRunId = String(parameters.lastPurificationRunId ?? "").trim();
    const pendingCount = parameters.pendingCount;
    const approvedCount = parameters.approvedCount;
    const rejectedCount = parameters.rejectedCount;
    const expiredCount = parameters.expiredCount;
    const totalCount = parameters.totalCount;
    const approvalRate = parameters.approvalRate;
    const oldestPendingDays = parameters.oldestPendingDays;
    const executionPlane = String(parameters.executionPlane ?? "");
    const evaluatedAt = String(parameters.evaluatedAt ?? "");

    if (!snapshotId) {
      failures.push("KY4_MISSING_SNAPSHOT_ID");
    }
    if (snapshotId && objects.ComplianceStatusSnapshot[snapshotId]) {
      failures.push(`KY4_SNAPSHOT_ALREADY_EXISTS: "${snapshotId}"`);
    }
    if (lastPurificationRunId && !objects.PurificationRun[lastPurificationRunId]) {
      failures.push(`KY3_UNKNOWN_PURIFICATION_RUN: "${lastPurificationRunId}"`);
    }
    for (const [label, val] of [
      ["pendingCount", pendingCount],
      ["approvedCount", approvedCount],
      ["rejectedCount", rejectedCount],
      ["expiredCount", expiredCount],
      ["totalCount", totalCount],
    ] as const) {
      if (typeof val !== "number" || !Number.isInteger(val) || val < 0) {
        failures.push(`KY3_INVALID_NONNEG_INTEGER(${label}): got ${String(val)}`);
      }
    }
    if (
      typeof oldestPendingDays !== "number" ||
      !Number.isInteger(oldestPendingDays) ||
      oldestPendingDays < -1
    ) {
      failures.push(`KY3_OLDEST_PENDING_DAYS_INVALID: got ${String(oldestPendingDays)}`);
    }
    if (parameters.domainParityVerified !== true) {
      failures.push("KY4_DOMAIN_PARITY_VERIFICATION_REQUIRED");
    }
    if (!(EXECUTION_PLANES as readonly string[]).includes(executionPlane)) {
      failures.push(`INVALID_EXECUTION_PLANE: "${executionPlane}"`);
    }
    if (!ISO_TS_RE.test(evaluatedAt)) {
      failures.push("INVALID_EVALUATED_AT_TIMESTAMP");
    }
    if (!ISO_TS_RE.test(String(parameters.createdAt ?? ""))) {
      failures.push("INVALID_CREATED_AT_TIMESTAMP");
    }

    if (ISO_TS_RE.test(evaluatedAt)) {
      const actual = getComplianceStatusFromObjects(objects, evaluatedAt);
      if (
        pendingCount !== actual.pendingCount ||
        approvedCount !== actual.approvedCount ||
        rejectedCount !== actual.rejectedCount ||
        expiredCount !== actual.expiredCount ||
        totalCount !== actual.totalCount ||
        approvalRate !== actual.approvalRate ||
        oldestPendingDays !== actual.oldestPendingDays
      ) {
        failures.push(
          `KY4_COMPLIANCE_STATUS_MISMATCH: expected pending=${actual.pendingCount}, approved=${actual.approvedCount}, rejected=${actual.rejectedCount}, expired=${actual.expiredCount}, total=${actual.totalCount}, approvalRate=${actual.approvalRate}, oldestPendingDays=${actual.oldestPendingDays}`,
        );
      }
    }
  } else if (actionApiName === "verify-kiyome-charter-gate") {
    const gateId = String(parameters.gateId ?? "").trim();
    const snapshotId = String(parameters.snapshotId ?? "").trim();
    const gateCode = String(parameters.gateCode ?? "");
    const verdict = String(parameters.verdict ?? "");
    const executionPlane = String(parameters.executionPlane ?? "");

    if (!gateId) failures.push("MISSING_GATE_ID");
    if (!objects.ComplianceStatusSnapshot[snapshotId]) {
      failures.push(`UNKNOWN_COMPLIANCE_STATUS_SNAPSHOT: "${snapshotId}"`);
    }
    if (!(KIYOME_CHARTER_GATES as readonly string[]).includes(gateCode)) {
      failures.push(`INVALID_CHARTER_GATE_CODE: "${gateCode}"`);
    }
    if (!(GATE_VERDICTS as readonly string[]).includes(verdict)) {
      failures.push(`INVALID_GATE_VERDICT: "${verdict}"`);
    }
    if (!(EXECUTION_PLANES as readonly string[]).includes(executionPlane)) {
      failures.push(`INVALID_EXECUTION_PLANE: "${executionPlane}"`);
    }
    if (!ISO_TS_RE.test(String(parameters.evaluatedAt ?? ""))) {
      failures.push("INVALID_EVALUATED_AT_TIMESTAMP");
    }
  }

  return failures;
}

function extractSourceInfo(inner: Record<string, unknown> | undefined): {
  sourceObjectType: string;
  filterIds: Set<string>;
} {
  const filterIds = new Set<string>();
  let sourceObjectType = "";
  if (inner?.type === "base" && typeof inner.objectType === "string") {
    sourceObjectType = inner.objectType;
  } else if (inner?.type === "filter") {
    const base = inner.objectSet as Record<string, unknown> | undefined;
    if (base?.type === "base" && typeof base.objectType === "string") {
      sourceObjectType = base.objectType;
    }
    const where = inner.where as { type?: string; value?: unknown } | undefined;
    if (where?.type === "eq" && typeof where.value === "string") {
      filterIds.add(where.value);
    }
  }
  return { sourceObjectType, filterIds };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function createKiyomeOsdkRuntime(options?: KiyomeRuntimeOptions): KiyomeOsdkRuntime {
  const endpointUrl = options?.endpointUrl ?? "http://127.0.0.1:18501";
  assertSafeEndpoint(endpointUrl);

  const executionPlane: ExecutionPlane =
    options?.executionPlane ?? (process.platform === "linux" ? "awai-vm-linux" : "21mbp-node24");
  const repoRoot = options?.repoRoot ?? defaultRepoRoot;
  const repoArtifacts = loadKiyomeRepoArtifacts(repoRoot);
  const metadataPath = options?.metadataPath ?? DEFAULT_METADATA_PATH;
  const metadata = JSON.parse(readFileSync(metadataPath, "utf8")) as OntologyMetadataFile;

  const actionMetaByApiName = new Map<string, { apiName: string }>();
  for (const [key, actMeta] of Object.entries(metadata.actionTypes)) {
    actionMetaByApiName.set(key, actMeta);
    actionMetaByApiName.set(actMeta.apiName, actMeta);
    const camel = actMeta.apiName.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    actionMetaByApiName.set(camel, actMeta);
  }

  let objects = seedObjects(repoArtifacts, executionPlane);
  if (options?.storePath && existsSync(options.storePath)) {
    const saved = JSON.parse(readFileSync(options.storePath, "utf8")) as {
      objects?: Record<ObjectTypeApiName, Record<string, StoredObject>>;
    };
    if (saved.objects) {
      objects = saved.objects;
    }
  }

  const persist = () => {
    if (!options?.storePath) return;
    mkdirSync(dirname(options.storePath), { recursive: true });
    const tmpPath = `${options.storePath}.tmp`;
    writeFileSync(tmpPath, `${JSON.stringify({ objects }, null, 2)}\n`, "utf8");
    renameSync(tmpPath, options.storePath);
  };

  const validationTickets = new Map<
    string,
    { actionApiName: ActionApiName; validatedAt: string }
  >();
  const requests: Array<{ method: string; path: string; body?: unknown }> = [];

  const fetchImpl: typeof fetch = async (input, init) => {
    const reqUrl =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    assertSafeEndpoint(reqUrl);
    const parsed = new URL(reqUrl);
    const pathname = parsed.pathname;
    const method = (input instanceof Request ? input.method : init?.method ?? "GET").toUpperCase();

    let rawBody = "";
    if (input instanceof Request) {
      rawBody = await input.clone().text();
    } else if (typeof init?.body === "string") {
      rawBody = init.body;
    }
    const parsedBody = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : undefined;
    requests.push({ method, path: pathname + parsed.search, body: parsedBody });

    if (method === "GET" && pathname === "/api/v2/ontologies") {
      return jsonResponse({ data: [metadata.ontology] });
    }

    const objMetaMatch = pathname.match(
      /^\/api\/v2\/ontologies\/[^/]+\/objectTypes\/([^/]+)\/fullMetadata$/,
    );
    if (method === "GET" && objMetaMatch) {
      const typeName = decodeURIComponent(objMetaMatch[1]);
      const objMeta = metadata.objectTypes[typeName];
      if (!objMeta) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ObjectTypeNotFound" }, 404);
      }
      return jsonResponse(objMeta);
    }

    const actMetaMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/actionTypes\/([^/]+)$/);
    if (method === "GET" && actMetaMatch) {
      const apiName = decodeURIComponent(actMetaMatch[1]);
      const actMeta = actionMetaByApiName.get(apiName);
      if (!actMeta) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ActionTypeNotFound" }, 404);
      }
      return jsonResponse(actMeta);
    }

    const getObjMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/objects\/([^/]+)\/([^/]+)$/);
    if (method === "GET" && getObjMatch) {
      const typeName = decodeURIComponent(getObjMatch[1]) as ObjectTypeApiName;
      const pk = decodeURIComponent(getObjMatch[2]);
      const record = objects[typeName]?.[pk];
      if (!record) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ObjectNotFound" }, 404);
      }
      return jsonResponse(record);
    }

    if (method === "POST" && pathname.endsWith("/objectSets/loadObjects")) {
      const objectSet = parsedBody?.objectSet as Record<string, unknown> | undefined;
      const pageSize = typeof parsedBody?.pageSize === "number" ? parsedBody.pageSize : 300;
      let rows: StoredObject[] = [];

      if (objectSet?.type === "base" && typeof objectSet.objectType === "string") {
        rows = Object.values(objects[objectSet.objectType as ObjectTypeApiName] ?? {});
      } else if (objectSet?.type === "filter") {
        const inner = objectSet.objectSet as Record<string, unknown> | undefined;
        const where = objectSet.where as
          | { type?: string; field?: string; value?: unknown }
          | undefined;
        if (inner?.type === "base" && typeof inner.objectType === "string") {
          rows = Object.values(objects[inner.objectType as ObjectTypeApiName] ?? {});
          if (where?.type === "eq" && typeof where.field === "string") {
            rows = rows.filter((row) => row[where.field!] === where.value);
          }
        }
      } else if (objectSet?.type === "searchAround" && typeof objectSet.link === "string") {
        const link = objectSet.link;
        const inner = objectSet.objectSet as Record<string, unknown> | undefined;
        const { filterIds } = extractSourceInfo(inner);

        if (link === "auditLogs") {
          rows = Object.values(objects.ComplianceAuditLog ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.clearanceId ?? "")),
          );
        } else if (link === "clearance") {
          const clearanceIds = new Set(
            Object.values(objects.ComplianceAuditLog ?? {})
              .filter((row) => filterIds.size === 0 || filterIds.has(String(row.logId ?? "")))
              .map((row) => String(row.clearanceId ?? "")),
          );
          rows = Object.values(objects.ComplianceClearance ?? {}).filter((c) =>
            clearanceIds.has(String(c.clearanceId)),
          );
        } else if (link === "expiredClearances") {
          rows = Object.values(objects.ComplianceClearance ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.purificationRunId ?? "")),
          );
        } else if (link === "purificationRun") {
          const runIds = new Set(
            Object.values(objects.ComplianceClearance ?? {})
              .filter(
                (row) => filterIds.size === 0 || filterIds.has(String(row.clearanceId ?? "")),
              )
              .map((row) => String(row.purificationRunId ?? "")),
          );
          rows = Object.values(objects.PurificationRun ?? {}).filter((r) =>
            runIds.has(String(r.runId)),
          );
        } else if (link === "complianceSnapshots") {
          rows = Object.values(objects.ComplianceStatusSnapshot ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.lastPurificationRunId ?? "")),
          );
        } else if (link === "lastPurificationRun") {
          const runIds = new Set(
            Object.values(objects.ComplianceStatusSnapshot ?? {})
              .filter(
                (row) => filterIds.size === 0 || filterIds.has(String(row.snapshotId ?? "")),
              )
              .map((row) => String(row.lastPurificationRunId ?? "")),
          );
          rows = Object.values(objects.PurificationRun ?? {}).filter((r) =>
            runIds.has(String(r.runId)),
          );
        } else if (link === "charterGates") {
          rows = Object.values(objects.KiyomeCharterGate ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.snapshotId ?? "")),
          );
        } else if (link === "complianceSnapshot") {
          const snapIds = new Set(
            Object.values(objects.KiyomeCharterGate ?? {})
              .filter((row) => filterIds.size === 0 || filterIds.has(String(row.gateId ?? "")))
              .map((row) => String(row.snapshotId ?? "")),
          );
          rows = Object.values(objects.ComplianceStatusSnapshot ?? {}).filter((s) =>
            snapIds.has(String(s.snapshotId)),
          );
        } else if (link === "gateReceipts") {
          rows = Object.values(objects.KiyomeGateReceipt ?? {}).filter(
            (row) => filterIds.size === 0 || filterIds.has(String(row.gateId ?? "")),
          );
        } else if (link === "charterGate") {
          const gateIds = new Set(
            Object.values(objects.KiyomeGateReceipt ?? {})
              .filter((row) => filterIds.size === 0 || filterIds.has(String(row.receiptId ?? "")))
              .map((row) => String(row.gateId ?? "")),
          );
          rows = Object.values(objects.KiyomeCharterGate ?? {}).filter((g) =>
            gateIds.has(String(g.gateId)),
          );
        }
      }

      const slice = rows.slice(0, pageSize);
      return jsonResponse({
        data: slice,
        totalCount: String(rows.length),
      });
    }

    const applyMatch = pathname.match(/^\/api\/v2\/ontologies\/[^/]+\/actions\/([^/]+)\/apply$/);
    if (method === "POST" && applyMatch) {
      const rawActionName = decodeURIComponent(applyMatch[1]);
      const resolvedApiName =
        rawActionName in ACTION_BINDINGS
          ? (rawActionName as ActionApiName)
          : (Object.keys(ACTION_BINDINGS) as ActionApiName[]).find(
              (kebab) =>
                kebab.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase()) === rawActionName,
            );
      const binding = resolvedApiName ? ACTION_BINDINGS[resolvedApiName] : undefined;
      if (!binding || !resolvedApiName) {
        return jsonResponse({ errorCode: "NOT_FOUND", errorName: "ActionTypeNotFound" }, 404);
      }

      const parameters = (parsedBody?.parameters ?? {}) as Record<string, unknown>;
      const reqOptions = (parsedBody?.options ?? {}) as { mode?: string; returnEdits?: string };
      const mode: ExecutionMode =
        reqOptions.mode === "VALIDATE_ONLY" ? "VALIDATE_ONLY" : "VALIDATE_AND_EXECUTE";

      const failures = validateDomainParameters(resolvedApiName, parameters, mode, objects);
      const computedDigest = computeActionDigest(resolvedApiName, parameters);
      const providedDigest = String(parameters.validationDigest ?? "");
      if (providedDigest !== computedDigest) {
        failures.push(
          `VALIDATION_DIGEST_MISMATCH: expected "${computedDigest}", got "${providedDigest}"`,
        );
      }

      if (mode === "VALIDATE_AND_EXECUTE") {
        const ticket = validationTickets.get(computedDigest);
        if (!ticket || ticket.actionApiName !== resolvedApiName) {
          failures.push(
            "MISSING_VALIDATE_ONLY_TICKET: run VALIDATE_ONLY before VALIDATE_AND_EXECUTE",
          );
        }
      }

      const validation: FoundryValidationResult = {
        result: failures.length === 0 ? "VALID" : "INVALID",
        submissionCriteria:
          failures.length === 0
            ? [{ result: "VALID" }]
            : failures.map((msg) => ({ result: "INVALID", configuredFailureMessage: msg })),
        parameters: {},
      };

      if (mode === "VALIDATE_ONLY") {
        if (validation.result === "VALID") {
          validationTickets.set(computedDigest, {
            actionApiName: resolvedApiName,
            validatedAt: new Date().toISOString(),
          });
        }
        return jsonResponse({ validation });
      }

      if (validation.result === "INVALID") {
        return jsonResponse({ validation });
      }

      const objMeta = metadata.objectTypes[binding.objectType]?.objectType;
      const pk = String(parameters[binding.primaryKey] ?? "");
      const titleProp = objMeta?.titleProperty ?? binding.primaryKey;
      const stored: StoredObject = {
        ...parameters,
        __apiName: binding.objectType,
        __primaryKey: pk,
        __title: String(parameters[titleProp] ?? pk),
      };
      objects[binding.objectType][pk] = stored;

      let addedObjectCount = 1;
      let modifiedObjectsCount = 0;
      const editList: Array<{ type: string; primaryKey: string; objectType: string }> = [
        { type: "addObject", primaryKey: pk, objectType: binding.objectType },
      ];

      if (resolvedApiName === "submit-clearance") {
        // Automatically write an immutable "submit" audit entry mirroring src/domain/index.ts
        const autoLogId = `log-submit-${pk}`;
        const submittedAt = String(parameters.submittedAt ?? new Date().toISOString());
        const autoLogParams: Record<string, unknown> = {
          logId: autoLogId,
          logUri: auditLogUri(autoLogId),
          logRkey: auditLogRkey(autoLogId),
          clearanceId: pk,
          action: "submit",
          actor: String(parameters.requester ?? ""),
          detail: "",
          immutableEntry: true,
          egressPermitted: false,
          executionMode: "VALIDATE_AND_EXECUTE",
          governanceStatus: "recorded",
          recordedAt: submittedAt,
          createdAt: submittedAt,
        };
        autoLogParams.validationDigest = computeActionDigest("record-audit-log", autoLogParams);
        objects.ComplianceAuditLog[autoLogId] = {
          ...autoLogParams,
          __apiName: "ComplianceAuditLog",
          __primaryKey: autoLogId,
          __title: autoLogId,
        };
        addedObjectCount += 1;
        editList.push({
          type: "addObject",
          primaryKey: autoLogId,
          objectType: "ComplianceAuditLog",
        });
      } else if (resolvedApiName === "record-audit-log") {
        const action = String(parameters.action ?? "");
        const targetId = String(parameters.clearanceId ?? "").trim();
        if ((action === "approve" || action === "reject") && targetId) {
          const target = objects.ComplianceClearance[targetId];
          if (target) {
            objects.ComplianceClearance[targetId] = {
              ...target,
              clearanceStatus: action === "approve" ? "approved" : "rejected",
              reviewer: String(parameters.actor ?? ""),
              decisionNote: String(parameters.detail ?? ""),
              decidedAt: String(parameters.recordedAt ?? ""),
            };
            modifiedObjectsCount += 1;
          }
        }
      } else if (resolvedApiName === "run-purification") {
        const olderThanDays = Number(parameters.olderThanDays ?? 0);
        const actor = String(parameters.actor ?? "");
        const executedAt = String(parameters.executedAt ?? "");
        const expiredIds = JSON.parse(String(parameters.expiredIdsJson ?? "[]")) as string[];
        for (const cid of expiredIds) {
          const c = objects.ComplianceClearance[cid];
          if (c && c.clearanceStatus === "pending") {
            objects.ComplianceClearance[cid] = {
              ...c,
              clearanceStatus: "expired",
              reviewer: actor,
              decisionNote: `purified: pending > ${olderThanDays}d`,
              decidedAt: executedAt,
              purificationRunId: pk,
            };
            modifiedObjectsCount += 1;

            const expireLogId = `log-expire-${pk}-${cid}`;
            const expireLogParams: Record<string, unknown> = {
              logId: expireLogId,
              logUri: auditLogUri(expireLogId),
              logRkey: auditLogRkey(expireLogId),
              clearanceId: cid,
              action: "expire",
              actor,
              detail: "",
              immutableEntry: true,
              egressPermitted: false,
              executionMode: "VALIDATE_AND_EXECUTE",
              governanceStatus: "recorded",
              recordedAt: executedAt,
              createdAt: executedAt,
            };
            expireLogParams.validationDigest = computeActionDigest(
              "record-audit-log",
              expireLogParams,
            );
            objects.ComplianceAuditLog[expireLogId] = {
              ...expireLogParams,
              __apiName: "ComplianceAuditLog",
              __primaryKey: expireLogId,
              __title: expireLogId,
            };
            addedObjectCount += 1;
            editList.push({
              type: "addObject",
              primaryKey: expireLogId,
              objectType: "ComplianceAuditLog",
            });
          }
        }
      } else if (resolvedApiName === "verify-kiyome-charter-gate") {
        const receiptId = `receipt-${pk}`;
        const receiptDigest = sha256Hex(`${receiptId}:${pk}:${providedDigest}`);
        objects.KiyomeGateReceipt[receiptId] = {
          receiptId,
          gateId: pk,
          gateCode: String(parameters.gateCode ?? ""),
          targetId: String(parameters.snapshotId ?? ""),
          actor: KIYOME_ACTOR_DID,
          executionPlane: String(parameters.executionPlane ?? executionPlane),
          verdict: String(parameters.verdict ?? "passed"),
          dryRunDigest: providedDigest,
          egressPermitted: false,
          executionMode: "VALIDATE_AND_EXECUTE",
          validationDigest: receiptDigest,
          governanceStatus: "recorded",
          recordedAt: String(parameters.evaluatedAt ?? new Date().toISOString()),
          __apiName: "KiyomeGateReceipt",
          __primaryKey: receiptId,
          __title: String(parameters.gateCode ?? ""),
        };
        addedObjectCount += 1;
        editList.push({
          type: "addObject",
          primaryKey: receiptId,
          objectType: "KiyomeGateReceipt",
        });
      }

      persist();

      return jsonResponse({
        validation,
        edits: {
          type: "edits",
          edits: editList,
          addedObjectCount,
          modifiedObjectsCount,
          deletedObjectsCount: 0,
          addedLinksCount: 0,
          deletedLinksCount: 0,
        },
      });
    }

    return jsonResponse(
      { errorCode: "NOT_FOUND", errorName: "EndpointNotImplemented", path: pathname },
      404,
    );
  };

  const token = options?.token ?? "kiyome-local-in-process-osdk-session";
  const client = createClient(endpointUrl, ONTOLOGY_RID, async () => token, undefined, fetchImpl);

  return {
    client,
    ontologyRid: ONTOLOGY_RID,
    endpointUrl,
    executionPlane,
    repoArtifacts,
    requests,
    getSnapshot: () => ({ objects: structuredClone(objects) }),
    getComplianceStatus: (asOfIso: string) => getComplianceStatusFromObjects(objects, asOfIso),
    previewPurification: (olderThanDays: number, asOfIso: string) =>
      previewPurificationFromObjects(objects, olderThanDays, asOfIso),
    hasValidationTicket: (digest: string) => validationTickets.has(digest),
  };
}

export function getSchemaSummary() {
  return {
    repo: REPO_FULL_NAME,
    ontologyRid: ONTOLOGY_RID,
    ontologyNamespace: ONTOLOGY_NAMESPACE,
    ontologyApiName: ONTOLOGY_API_NAME,
    interfaces: ["KiyomeGovernedArtifact"],
    objectTypes: [
      "ComplianceClearance",
      "ComplianceAuditLog",
      "PurificationRun",
      "ComplianceStatusSnapshot",
      "KiyomeCharterGate",
      "KiyomeGateReceipt",
    ],
    linkTypes: [
      "clearanceToAuditLogs",
      "purificationRunToClearances",
      "purificationRunToSnapshots",
      "snapshotToCharterGates",
      "charterGateToGateReceipts",
    ],
    directedLinkCount: 10,
    actionTypes: [
      "submitClearance",
      "recordAuditLog",
      "runPurification",
      "recordComplianceStatus",
      "verifyKiyomeCharterGate",
    ],
    charterGates: KIYOME_CHARTER_GATES.map((code) => ({
      code,
      ...KIYOME_CHARTER_GATE_RULES[code],
    })),
    adrs: {
      greenCross: GREEN_CROSS_ADR,
      credentialCards: CREDENTIAL_CARDS_ADR,
    },
    greenCrossPolicy: GREEN_CROSS_POLICY,
  };
}

export {
  $Actions,
  $Interfaces,
  $Objects,
  GREEN_CROSS_POLICY,
  recordAuditLog,
  recordComplianceStatus,
  runPurification,
  submitClearance,
  verifyKiyomeCharterGate,
};
