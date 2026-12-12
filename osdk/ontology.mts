import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
} from "@osdk/maker";
import {
  AUDIT_ACTIONS,
  CLEARANCE_CATEGORIES,
  CLEARANCE_STATUSES,
  EXECUTION_MODES,
  EXECUTION_PLANES,
  GATE_VERDICTS,
  GOVERNANCE_STATUSES,
  KIYOME_CHARTER_GATES,
} from "./constants.mts";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const requiredStr = () => ({ customParameterType: "string" as const, required: true });
const requiredInt = () => ({ customParameterType: "integer" as const, required: true });
const requiredDbl = () => ({ customParameterType: "double" as const, required: true });
const requiredBool = () => ({ customParameterType: "boolean" as const, required: true });
const requiredTs = () => ({ customParameterType: "timestamp" as const, required: true });
const requiredChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description:
    "Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});

export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description:
    "Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).",
});

export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description:
    "Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed, zero network egress).",
});

export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance status.",
});

// 1 Interface: KiyomeGovernedArtifact
export const kiyomeGovernedArtifact = defineInterface({
  apiName: "KiyomeGovernedArtifact",
  displayName: "Kiyome Governed Artifact",
  description:
    "Common interface for cloud-itonami/app-itonami-kiyome (Kiyome Compliance Clearing) objects governed under charter gates KY1-KY7, Green-Cross (ADR-2608130100), and Credential Cards (ADR-0093).",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: kiyomeGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

// 1/6: ComplianceClearance (cloud.itonami.apps.kiyome.clearance)
export const complianceClearance = defineObject({
  apiName: "ComplianceClearance",
  displayName: "Compliance Clearance",
  pluralDisplayName: "Compliance Clearances",
  description:
    "Compliance clearance request (cloud.itonami.apps.kiyome.clearance) transitioning from pending to approved, rejected, or expired via purification.",
  primaryKeyPropertyApiName: "clearanceId",
  titlePropertyApiName: "clearanceId",
  implementsInterfaces: interfaceMapping,
  properties: {
    clearanceId: str(),
    clearanceUri: str(),
    clearanceRkey: str(),
    subject: str(),
    category: str(),
    detail: str(),
    requester: str(),
    clearanceStatus: str(),
    reviewer: str(),
    decisionNote: str(),
    purificationRunId: str(),
    localOnlyStorageKey: str(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    submittedAt: ts(),
    decidedAt: str(),
    createdAt: ts(),
  },
});

// 2/6: ComplianceAuditLog (cloud.itonami.apps.kiyome.auditLog)
export const complianceAuditLog = defineObject({
  apiName: "ComplianceAuditLog",
  displayName: "Compliance Audit Log",
  pluralDisplayName: "Compliance Audit Logs",
  description:
    "Immutable append-only audit entry (cloud.itonami.apps.kiyome.auditLog) recording every clearance submission, decision, purification expiration, or manual note.",
  primaryKeyPropertyApiName: "logId",
  titlePropertyApiName: "logId",
  implementsInterfaces: interfaceMapping,
  properties: {
    logId: str(),
    logUri: str(),
    logRkey: str(),
    clearanceId: str(),
    action: str(),
    actor: str(),
    detail: str(),
    immutableEntry: bool(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    recordedAt: ts(),
    createdAt: ts(),
  },
});

// 3/6: PurificationRun (runPurification)
export const purificationRun = defineObject({
  apiName: "PurificationRun",
  displayName: "Purification Run",
  pluralDisplayName: "Purification Runs",
  description:
    "Kiyome purification pass (runPurification) expiring stale pending ComplianceClearance items older than olderThanDays and recording audit entries.",
  primaryKeyPropertyApiName: "runId",
  titlePropertyApiName: "runId",
  implementsInterfaces: interfaceMapping,
  properties: {
    runId: str(),
    olderThanDays: int(),
    actor: str(),
    expiredCount: int(),
    expiredIdsJson: str(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    executedAt: ts(),
    createdAt: ts(),
  },
});

// 4/6: ComplianceStatusSnapshot (getComplianceStatus)
export const complianceStatusSnapshot = defineObject({
  apiName: "ComplianceStatusSnapshot",
  displayName: "Compliance Status Snapshot",
  pluralDisplayName: "Compliance Status Snapshots",
  description:
    "Deterministic compliance status summary (getComplianceStatus) capturing per-state clearance counts, approval rate, oldest pending age, and src/domain/index.ts parity.",
  primaryKeyPropertyApiName: "snapshotId",
  titlePropertyApiName: "snapshotId",
  implementsInterfaces: interfaceMapping,
  properties: {
    snapshotId: str(),
    lastPurificationRunId: str(),
    pendingCount: int(),
    approvedCount: int(),
    rejectedCount: int(),
    expiredCount: int(),
    totalCount: int(),
    approvalRate: dbl(),
    oldestPendingDays: int(),
    domainParityVerified: bool(),
    executionPlane: str(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    evaluatedAt: ts(),
    createdAt: ts(),
  },
});

// 5/6: KiyomeCharterGate (KY1-KY7)
export const kiyomeCharterGate = defineObject({
  apiName: "KiyomeCharterGate",
  displayName: "Kiyome Charter Gate",
  pluralDisplayName: "Kiyome Charter Gates",
  description:
    "Fail-closed Kiyome charter gate (KY1-KY7) enforcing clearance validation, separation of duties & immutable audit logs, purification bounds, deterministic domain parity, ADR-2608130100 Green-Cross, ADR-0093 Credential Cards, and control-plane hygiene.",
  primaryKeyPropertyApiName: "gateId",
  titlePropertyApiName: "gateCode",
  implementsInterfaces: interfaceMapping,
  properties: {
    gateId: str(),
    snapshotId: str(),
    gateCode: str(),
    gateTitle: str(),
    adrReference: str(),
    invariantSummary: str(),
    verdict: str(),
    failureReason: str(),
    executionPlane: str(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    evaluatedAt: ts(),
  },
});

// 6/6: KiyomeGateReceipt
export const kiyomeGateReceipt = defineObject({
  apiName: "KiyomeGateReceipt",
  displayName: "Kiyome Gate Receipt",
  pluralDisplayName: "Kiyome Gate Receipts",
  description:
    "Verifiable admission and execution receipt for a Kiyome charter gate under VALIDATE_ONLY -> VALIDATE_AND_EXECUTE.",
  primaryKeyPropertyApiName: "receiptId",
  titlePropertyApiName: "gateCode",
  implementsInterfaces: interfaceMapping,
  properties: {
    receiptId: str(),
    gateId: str(),
    gateCode: str(),
    targetId: str(),
    actor: str(),
    executionPlane: str(),
    verdict: str(),
    dryRunDigest: str(),
    egressPermitted: bool(),
    executionMode: str(),
    validationDigest: str(),
    governanceStatus: str(),
    recordedAt: ts(),
  },
});

// 5 LinkTypes (10 directed links)
export const linkClearanceToAuditLogs = defineLink({
  apiName: "clearanceToAuditLogs",
  one: {
    object: complianceClearance,
    metadata: {
      apiName: "auditLogs",
      displayName: "Compliance Audit Log",
      pluralDisplayName: "Compliance Audit Logs",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: complianceAuditLog,
    metadata: {
      apiName: "clearance",
      displayName: "Compliance Clearance",
      pluralDisplayName: "Compliance Clearances",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "clearanceId",
});

export const linkPurificationRunToClearances = defineLink({
  apiName: "purificationRunToClearances",
  one: {
    object: purificationRun,
    metadata: {
      apiName: "expiredClearances",
      displayName: "Expired Clearance",
      pluralDisplayName: "Expired Clearances",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: complianceClearance,
    metadata: {
      apiName: "purificationRun",
      displayName: "Purification Run",
      pluralDisplayName: "Purification Runs",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "purificationRunId",
});

export const linkPurificationRunToSnapshots = defineLink({
  apiName: "purificationRunToSnapshots",
  one: {
    object: purificationRun,
    metadata: {
      apiName: "complianceSnapshots",
      displayName: "Compliance Status Snapshot",
      pluralDisplayName: "Compliance Status Snapshots",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: complianceStatusSnapshot,
    metadata: {
      apiName: "lastPurificationRun",
      displayName: "Last Purification Run",
      pluralDisplayName: "Last Purification Runs",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "lastPurificationRunId",
});

export const linkSnapshotToCharterGates = defineLink({
  apiName: "snapshotToCharterGates",
  one: {
    object: complianceStatusSnapshot,
    metadata: {
      apiName: "charterGates",
      displayName: "Charter Gate",
      pluralDisplayName: "Charter Gates",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: kiyomeCharterGate,
    metadata: {
      apiName: "complianceSnapshot",
      displayName: "Compliance Status Snapshot",
      pluralDisplayName: "Compliance Status Snapshots",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "snapshotId",
});

export const linkCharterGateToGateReceipts = defineLink({
  apiName: "charterGateToGateReceipts",
  one: {
    object: kiyomeCharterGate,
    metadata: {
      apiName: "gateReceipts",
      displayName: "Gate Receipt",
      pluralDisplayName: "Gate Receipts",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: kiyomeGateReceipt,
    metadata: {
      apiName: "charterGate",
      displayName: "Charter Gate",
      pluralDisplayName: "Charter Gates",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "gateId",
});

// 5 ActionTypes (all enforcing VALIDATE_ONLY -> VALIDATE_AND_EXECUTE with SHA-256 ticket binding)
export const actionSubmitClearance = defineCreateObjectAction({
  objectType: complianceClearance,
  apiName: "submit-clearance",
  displayName: "Submit Clearance",
  status: "active",
  parameterConfiguration: {
    clearanceId: requiredStr(),
    clearanceUri: requiredStr(),
    clearanceRkey: requiredStr(),
    subject: requiredStr(),
    category: requiredChoice(CLEARANCE_CATEGORIES),
    detail: requiredStr(),
    requester: requiredStr(),
    clearanceStatus: requiredChoice(CLEARANCE_STATUSES),
    reviewer: requiredStr(),
    decisionNote: requiredStr(),
    purificationRunId: requiredStr(),
    localOnlyStorageKey: requiredStr(),
    egressPermitted: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    governanceStatus: requiredChoice(GOVERNANCE_STATUSES),
    submittedAt: requiredTs(),
    decidedAt: requiredStr(),
    createdAt: requiredTs(),
  },
});

export const actionRecordAuditLog = defineCreateObjectAction({
  objectType: complianceAuditLog,
  apiName: "record-audit-log",
  displayName: "Record Audit Log",
  status: "active",
  parameterConfiguration: {
    logId: requiredStr(),
    logUri: requiredStr(),
    logRkey: requiredStr(),
    clearanceId: requiredStr(),
    action: requiredChoice(AUDIT_ACTIONS),
    actor: requiredStr(),
    detail: requiredStr(),
    immutableEntry: requiredBool(),
    egressPermitted: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    governanceStatus: requiredChoice(GOVERNANCE_STATUSES),
    recordedAt: requiredTs(),
    createdAt: requiredTs(),
  },
});

export const actionRunPurification = defineCreateObjectAction({
  objectType: purificationRun,
  apiName: "run-purification",
  displayName: "Run Purification",
  status: "active",
  parameterConfiguration: {
    runId: requiredStr(),
    olderThanDays: requiredInt(),
    actor: requiredStr(),
    expiredCount: requiredInt(),
    expiredIdsJson: requiredStr(),
    egressPermitted: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    governanceStatus: requiredChoice(GOVERNANCE_STATUSES),
    executedAt: requiredTs(),
    createdAt: requiredTs(),
  },
});

export const actionRecordComplianceStatus = defineCreateObjectAction({
  objectType: complianceStatusSnapshot,
  apiName: "record-compliance-status",
  displayName: "Record Compliance Status",
  status: "active",
  parameterConfiguration: {
    snapshotId: requiredStr(),
    lastPurificationRunId: requiredStr(),
    pendingCount: requiredInt(),
    approvedCount: requiredInt(),
    rejectedCount: requiredInt(),
    expiredCount: requiredInt(),
    totalCount: requiredInt(),
    approvalRate: requiredDbl(),
    oldestPendingDays: requiredInt(),
    domainParityVerified: requiredBool(),
    executionPlane: requiredChoice(EXECUTION_PLANES),
    egressPermitted: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    governanceStatus: requiredChoice(GOVERNANCE_STATUSES),
    evaluatedAt: requiredTs(),
    createdAt: requiredTs(),
  },
});

export const actionVerifyKiyomeCharterGate = defineCreateObjectAction({
  objectType: kiyomeCharterGate,
  apiName: "verify-kiyome-charter-gate",
  displayName: "Verify Kiyome Charter Gate",
  status: "active",
  parameterConfiguration: {
    gateId: requiredStr(),
    snapshotId: requiredStr(),
    gateCode: requiredChoice(KIYOME_CHARTER_GATES),
    gateTitle: requiredStr(),
    adrReference: requiredStr(),
    invariantSummary: requiredStr(),
    verdict: requiredChoice(GATE_VERDICTS),
    failureReason: requiredStr(),
    executionPlane: requiredChoice(EXECUTION_PLANES),
    egressPermitted: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    governanceStatus: requiredChoice(GOVERNANCE_STATUSES),
    evaluatedAt: requiredTs(),
  },
});
