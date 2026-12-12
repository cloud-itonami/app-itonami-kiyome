import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CREDENTIAL_CARDS_ADR,
  GREEN_CROSS_ADR,
  GREEN_CROSS_POLICY,
  KIYOME_CHARTER_GATES,
  RESERVED_YATAVERSE_PORT,
} from "./constants.mts";
import {
  $Objects,
  createKiyomeOsdkRuntime,
  getSchemaSummary,
  verifyDomainClearingParity,
} from "./runtime.mts";

function parseArgs(argv: readonly string[]): {
  command: string;
  flags: Record<string, string | boolean>;
} {
  const [command = "validate", ...rest] = argv;
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = rest[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    }
  }
  return { command, flags };
}

export async function runValidate() {
  const runtime = createKiyomeOsdkRuntime();
  const artifacts = runtime.repoArtifacts;

  const clearances = await runtime.client($Objects.ComplianceClearance).fetchPage({ $pageSize: 50 });
  const auditLogs = await runtime.client($Objects.ComplianceAuditLog).fetchPage({ $pageSize: 50 });
  const purificationRuns = await runtime.client($Objects.PurificationRun).fetchPage({ $pageSize: 50 });
  const snapshots = await runtime
    .client($Objects.ComplianceStatusSnapshot)
    .fetchPage({ $pageSize: 50 });
  const gates = await runtime.client($Objects.KiyomeCharterGate).fetchPage({ $pageSize: 50 });
  const receipts = await runtime.client($Objects.KiyomeGateReceipt).fetchPage({ $pageSize: 50 });

  const seedSnapshot = snapshots.data[0];
  const linkedGates = seedSnapshot
    ? await runtime
        .client($Objects.ComplianceStatusSnapshot)
        .where({ snapshotId: { $eq: seedSnapshot.snapshotId } })
        .pivotTo("charterGates")
        .fetchPage({ $pageSize: 50 })
    : { data: [] };

  const allGatesPassed =
    linkedGates.data.length === KIYOME_CHARTER_GATES.length &&
    linkedGates.data.every((g) => g.verdict === "passed" && g.egressPermitted === false);

  const complianceStatus = runtime.getComplianceStatus("2026-12-12T00:00:00.000Z");
  const parityCheck = await verifyDomainClearingParity(artifacts.repoRoot);
  const domainParityOk = parityCheck.distAvailable ? parityCheck.parity : false;

  const ok =
    artifacts.errors.length === 0 &&
    clearances.data.length >= 3 &&
    auditLogs.data.length >= 5 &&
    purificationRuns.data.length >= 1 &&
    snapshots.data.length >= 1 &&
    gates.data.length === KIYOME_CHARTER_GATES.length &&
    receipts.data.length === KIYOME_CHARTER_GATES.length &&
    complianceStatus.totalCount === clearances.data.length &&
    allGatesPassed &&
    domainParityOk;

  return {
    ok,
    command: "validate",
    executionPlane: runtime.executionPlane,
    schema: getSchemaSummary(),
    counts: {
      complianceClearances: clearances.data.length,
      complianceAuditLogs: auditLogs.data.length,
      purificationRuns: purificationRuns.data.length,
      complianceStatusSnapshots: snapshots.data.length,
      kiyomeCharterGates: gates.data.length,
      kiyomeGateReceipts: receipts.data.length,
    },
    complianceStatus,
    domainParity: {
      distAvailable: parityCheck.distAvailable,
      parity: domainParityOk,
      totalClearances: parityCheck.totalClearances,
      totalAuditLogs: parityCheck.totalAuditLogs,
      checks: parityCheck.checks,
    },
    guardrails: {
      greenCrossAdr: GREEN_CROSS_ADR,
      egressPermitted: false,
      credentialCardsAdr: CREDENTIAL_CARDS_ADR,
      credentialStoragePlane: GREEN_CROSS_POLICY.credentialStoragePlane,
      reservedYataversePort: RESERVED_YATAVERSE_PORT,
      port8788Touched: false,
    },
    repoInvariants: {
      readmeEdnValid: artifacts.readmeEdnValid,
      kotodamaValid: artifacts.kotodamaValid,
      bpmnValid: artifacts.bpmnValid,
      bpmnTaskCount: artifacts.bpmnTaskCount,
      vendorPinsValid: artifacts.vendorPinsValid,
      vendorPinCount: artifacts.vendorPinCount,
      strictCspValid: artifacts.strictCspValid,
      hostInfoNoIpcValid: artifacts.hostInfoNoIpcValid,
      tauriReadOnlyCapValid: artifacts.tauriReadOnlyCapValid,
      collectionsValid: artifacts.collectionsValid,
      pnpmOnlyValid: artifacts.pnpmOnlyValid,
      allCharterGatesPassed: allGatesPassed,
    },
    sdkManifest: artifacts.sdkManifest,
    errors: artifacts.errors,
  };
}

export async function runInspect() {
  const runtime = createKiyomeOsdkRuntime();
  const snapshot = runtime.getSnapshot();
  const clearances = Object.values(snapshot.objects.ComplianceClearance).map((c) => ({
    clearanceId: c.clearanceId,
    subject: c.subject,
    category: c.category,
    requester: c.requester,
    clearanceStatus: c.clearanceStatus,
    reviewer: c.reviewer,
    purificationRunId: c.purificationRunId,
  }));
  const auditLogs = Object.values(snapshot.objects.ComplianceAuditLog).map((l) => ({
    logId: l.logId,
    clearanceId: l.clearanceId,
    action: l.action,
    actor: l.actor,
  }));
  const purificationRuns = Object.values(snapshot.objects.PurificationRun).map((r) => ({
    runId: r.runId,
    olderThanDays: r.olderThanDays,
    actor: r.actor,
    expiredCount: r.expiredCount,
  }));
  const statusSnapshots = Object.values(snapshot.objects.ComplianceStatusSnapshot).map((s) => ({
    snapshotId: s.snapshotId,
    lastPurificationRunId: s.lastPurificationRunId,
    totalCount: s.totalCount,
    approvalRate: s.approvalRate,
  }));
  const gates = Object.values(snapshot.objects.KiyomeCharterGate).map((g) => ({
    gateCode: g.gateCode,
    verdict: g.verdict,
    adrReference: g.adrReference,
  }));

  return {
    ok: runtime.repoArtifacts.errors.length === 0,
    command: "inspect",
    executionPlane: runtime.executionPlane,
    ontology: getSchemaSummary(),
    clearing: {
      clearanceCount: clearances.length,
      auditLogCount: auditLogs.length,
      purificationRunCount: purificationRuns.length,
      statusSnapshotCount: statusSnapshots.length,
      complianceStatus: runtime.getComplianceStatus("2026-12-12T00:00:00.000Z"),
      clearances,
      auditLogs,
      purificationRuns,
      statusSnapshots,
    },
    charterGates: gates,
    sdkManifest: runtime.repoArtifacts.sdkManifest,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { command } = parseArgs(process.argv.slice(2));
  let output: Record<string, unknown>;
  if (command === "validate") {
    output = await runValidate();
  } else if (command === "inspect") {
    output = await runInspect();
  } else {
    console.error(`Unknown command: ${command}. Expected validate | inspect`);
    process.exit(1);
  }
  console.log(JSON.stringify(output, null, 2));
  if (output.ok !== true) {
    process.exit(1);
  }
}
