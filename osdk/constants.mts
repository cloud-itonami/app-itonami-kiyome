export const REPO_FULL_NAME = "cloud-itonami/app-itonami-kiyome" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-kiyome-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.kiyome" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiKiyome" as const;
export const ONTOLOGY_DISPLAY_NAME = "Kiyome Compliance Clearing Ontology" as const;

export const KIYOME_ACTOR_DID = "did:web:kiyome.itonami.cloud" as const;
export const KIYOME_ACTOR_ID = "kiyome" as const;
export const KIYOME_ACTOR_NANOID = "j6x1brhm" as const;
export const KIYOME_ACTOR_AVATAR = "✨" as const;
export const KIYOME_APP_ID = "cloud.itonami.kiyome" as const;
export const KIYOME_STORE_ID = "network.itonami.kiyome" as const;
export const KIYOME_STORAGE_KEY = "itonami.kiyome.v1" as const;

export const CLEARANCE_CATEGORIES = ["data", "finance", "content", "access", "other"] as const;
export type ClearanceCategory = (typeof CLEARANCE_CATEGORIES)[number];

export const CLEARANCE_STATUSES = ["pending", "approved", "rejected", "expired"] as const;
export type ClearanceStatus = (typeof CLEARANCE_STATUSES)[number];

export const AUDIT_ACTIONS = ["submit", "approve", "reject", "expire", "note"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const MAX_PURIFICATION_DAYS = 36_500 as const;

export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const GREEN_CROSS_POLICY = {
  adr: GREEN_CROSS_ADR,
  credentialCardsAdr: CREDENTIAL_CARDS_ADR,
  failClosed: true,
  egressPermittedByDefault: false,
  zeroUnreviewedFallback: true,
  credentialStoragePlane: "host-or-vm-keystore-only",
  credentialsNeverInPromptsOrLogs: true,
  reservedYataversePort: RESERVED_YATAVERSE_PORT,
  port8788Touched: false,
  allowedOrgs: ["kotoba-lang", "com-junkawasaki", "cloud-itonami", "network-awai"] as const,
  excludedOrgs: ["mithril-lang"] as const,
  excludedRepos: ["kotoba-lang/hikari-baito-ludo"] as const,
} as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const EXECUTION_PLANES = ["awai-vm-linux", "21mbp-node24"] as const;
export type ExecutionPlane = (typeof EXECUTION_PLANES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const GATE_VERDICTS = ["passed", "rejected"] as const;
export type GateVerdict = (typeof GATE_VERDICTS)[number];

export const KIYOME_CHARTER_GATES = ["KY1", "KY2", "KY3", "KY4", "KY5", "KY6", "KY7"] as const;
export type KiyomeCharterGateCode = (typeof KIYOME_CHARTER_GATES)[number];

export const KIYOME_CHARTER_GATE_RULES: Record<
  KiyomeCharterGateCode,
  {
    readonly title: string;
    readonly adr: string;
    readonly invariant: string;
  }
> = {
  KY1: {
    title: "Clearance Submission & Category Validation",
    adr: "AWAI-3079",
    invariant:
      "Every ComplianceClearance requires non-empty clearanceId, subject, and requester, a valid category (data|finance|content|access|other), canonical clearanceRkey/clearanceUri, and idempotent alreadyExists parity.",
  },
  KY2: {
    title: "Separation of Duties, Single-Decision Finality & Immutable Audit Trail",
    adr: "AWAI-3079",
    invariant:
      "Approval or rejection requires reviewer !== requester, rejection requires a non-empty reason, only pending clearances can be decided, and every transition appends an immutable ComplianceAuditLog.",
  },
  KY3: {
    title: "Purification Cutoff & Bounded Non-Negative Invariants",
    adr: "AWAI-3079",
    invariant:
      "PurificationRun requires non-negative integer olderThanDays within [0, 36500], non-empty actor, exact expiration of stale pending clearances, and non-negative integer counts across ComplianceStatusSnapshot.",
  },
  KY4: {
    title: "Deterministic Compliance Clearing Domain Parity",
    adr: "AWAI-3079",
    invariant:
      "OSDK ComplianceClearance, ComplianceAuditLog, PurificationRun, and ComplianceStatusSnapshot verify exact functional parity across all 8 BPMN domain functions directly against src/domain/index.ts.",
  },
  KY5: {
    title: "Green-Cross Security Zero-Egress & Strict CSP Boundary",
    adr: GREEN_CROSS_ADR,
    invariant:
      "Fail-closed ADR-2608130100 policy: egressPermitted=false, descriptor operations: [] and workers: [], strict CSP, static host-info.js without IPC, read-only allow-awai-host-info capability, and vendor/PINS.json integrity.",
  },
  KY6: {
    title: "Credential Cards Keystore Isolation",
    adr: CREDENTIAL_CARDS_ADR,
    invariant:
      "ADR-0093 keystore-only policy: secrets and tokens never appear in OSDK object properties, action parameters, prompts, or receipts.",
  },
  KY7: {
    title: "Control-Plane Hygiene, Port 8788 Isolation & Deterministic SDK Manifest",
    adr: "AWAI-4352",
    invariant:
      "Reserved Yataverse port 8788 is never contacted or bound (port8788Touched=false), *.gftd.*/excluded orgs fail closed, zero .sh/.mjs with pnpm@10.17.1, and deterministic SDK manifest parity.",
  },
};

export const KIYOME_EXPECTED_COLLECTIONS = [
  "cloud.itonami.apps.kiyome.auditLog",
  "cloud.itonami.apps.kiyome.clearance",
] as const;

export const KIYOME_EXPECTED_BPMN_TASKS = [
  "cloud.itonami.apps.kiyome.submitClearance",
  "cloud.itonami.apps.kiyome.listClearances",
  "cloud.itonami.apps.kiyome.approveClearance",
  "cloud.itonami.apps.kiyome.rejectClearance",
  "cloud.itonami.apps.kiyome.createAuditLog",
  "cloud.itonami.apps.kiyome.listAuditLogs",
  "cloud.itonami.apps.kiyome.getComplianceStatus",
  "cloud.itonami.apps.kiyome.runPurification",
] as const;

export const KIYOME_EXPECTED_CSP_PREFIX =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src ipc: http://ipc.localhost" as const;
