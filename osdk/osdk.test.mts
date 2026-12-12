import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, it } from "node:test";
import {
  CREDENTIAL_CARDS_ADR,
  GREEN_CROSS_ADR,
  KIYOME_CHARTER_GATES,
  KIYOME_STORAGE_KEY,
  ONTOLOGY_API_NAME,
  ONTOLOGY_NAMESPACE,
  ONTOLOGY_RID,
  RESERVED_YATAVERSE_PORT,
} from "./constants.mts";
import { runInspect, runValidate } from "./cli.mts";
import {
  $Objects,
  assertSafeEndpoint,
  auditLogRkey,
  auditLogUri,
  clearanceRkey,
  clearanceUri,
  computeActionDigest,
  createKiyomeOsdkRuntime,
  getSchemaSummary,
  recordAuditLog,
  recordComplianceStatus,
  runPurification,
  submitClearance,
  verifyDomainClearingParity,
  verifyKiyomeCharterGate,
} from "./runtime.mts";

const osdkDir = import.meta.dirname;
const repoRoot = resolve(osdkDir, "..");

describe("Kiyome Palantir OSDK Ontology & Runtime", () => {
  it("matches generated ontology metadata and deterministic SDK manifest", () => {
    const manifest = JSON.parse(readFileSync(join(osdkDir, "sdk-manifest.json"), "utf8")) as {
      ontologyRid: string;
      ontologyApiName: string;
      ontologySha256: string;
      ontologyMetadataSha256: string;
      sdkTreeSha256: string;
      sdkSha256: string;
      fileCount: number;
      files: Array<{ path: string; sha256: string }>;
    };
    const schema = getSchemaSummary();

    assert.equal(manifest.ontologyRid, ONTOLOGY_RID);
    assert.equal(manifest.ontologyApiName, ONTOLOGY_API_NAME);
    assert.equal(schema.ontologyNamespace, ONTOLOGY_NAMESPACE);
    assert.equal(manifest.fileCount, manifest.files.length);
    assert.equal(manifest.fileCount, 19);
    assert.match(manifest.ontologySha256, /^[0-9a-f]{64}$/);
    assert.match(manifest.sdkTreeSha256, /^[0-9a-f]{64}$/);
    assert.match(manifest.sdkSha256, /^[0-9a-f]{64}$/);

    assert.equal(schema.interfaces.length, 1);
    assert.deepEqual(schema.interfaces, ["KiyomeGovernedArtifact"]);
    assert.equal(schema.objectTypes.length, 6);
    assert.equal(schema.linkTypes.length, 5);
    assert.equal(schema.directedLinkCount, 10);
    assert.equal(schema.actionTypes.length, 5);
    assert.equal(schema.charterGates.length, 7);
    assert.equal(schema.adrs.greenCross, GREEN_CROSS_ADR);
    assert.equal(schema.adrs.credentialCards, CREDENTIAL_CARDS_ADR);
    assert.equal(schema.greenCrossPolicy.reservedYataversePort, RESERVED_YATAVERSE_PORT);
    assert.equal(schema.greenCrossPolicy.port8788Touched, false);
  });

  it("loads seeded clearing objects and traverses all 5 OSDK links via pivotTo", async () => {
    const runtime = createKiyomeOsdkRuntime({ repoRoot });
    assert.equal(runtime.repoArtifacts.errors.length, 0);

    const clearances = await runtime.client($Objects.ComplianceClearance).fetchPage({ $pageSize: 20 });
    assert.equal(clearances.data.length, 3);

    // 1. ComplianceClearance -> ComplianceAuditLog (auditLogs)
    const logsForSeed1 = await runtime
      .client($Objects.ComplianceClearance)
      .where({ clearanceId: { $eq: "clearance-kiyome-seed-001" } })
      .pivotTo("auditLogs")
      .fetchPage({ $pageSize: 20 });
    assert.equal(logsForSeed1.data.length, 2);

    // 2. PurificationRun -> ComplianceClearance (expiredClearances)
    const expiredInRun1 = await runtime
      .client($Objects.PurificationRun)
      .where({ runId: { $eq: "purify-kiyome-seed-001" } })
      .pivotTo("expiredClearances")
      .fetchPage({ $pageSize: 20 });
    assert.equal(expiredInRun1.data.length, 1);
    assert.equal(expiredInRun1.data[0].clearanceId, "clearance-kiyome-seed-002");

    // 3. PurificationRun -> ComplianceStatusSnapshot (complianceSnapshots)
    const snapsFromRun1 = await runtime
      .client($Objects.PurificationRun)
      .where({ runId: { $eq: "purify-kiyome-seed-001" } })
      .pivotTo("complianceSnapshots")
      .fetchPage({ $pageSize: 20 });
    assert.equal(snapsFromRun1.data.length, 1);
    assert.equal(snapsFromRun1.data[0].snapshotId, "snapshot-kiyome-seed-001");

    // 4. ComplianceStatusSnapshot -> KiyomeCharterGate (charterGates)
    const linkedGates = await runtime
      .client($Objects.ComplianceStatusSnapshot)
      .where({ snapshotId: { $eq: "snapshot-kiyome-seed-001" } })
      .pivotTo("charterGates")
      .fetchPage({ $pageSize: 20 });
    assert.equal(linkedGates.data.length, KIYOME_CHARTER_GATES.length);

    // 5. KiyomeCharterGate -> KiyomeGateReceipt (gateReceipts)
    const linkedReceipts = await runtime
      .client($Objects.KiyomeCharterGate)
      .where({ gateId: { $eq: "gate-kiyome-ky1" } })
      .pivotTo("gateReceipts")
      .fetchPage({ $pageSize: 20 });
    assert.equal(linkedReceipts.data.length, 1);
  });

  it("executes VALIDATE_ONLY -> VALIDATE_AND_EXECUTE across all 5 actions with KY1-KY4 parity", async () => {
    const runtime = createKiyomeOsdkRuntime({ repoRoot });
    const now = "2026-12-12T06:00:00.000Z";

    // 1. submitClearance (submits a new pending clearance + auto-appends submit audit log)
    const cid = "clearance-cycle51-01";
    const subCore = {
      clearanceId: cid,
      clearanceUri: clearanceUri(cid),
      clearanceRkey: clearanceRkey(cid),
      subject: "quarterly-ledger-export",
      category: "finance" as const,
      detail: "Cycle 51 compliance export request",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: false,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const subDigest = computeActionDigest("submit-clearance", subCore);
    const subVal = await runtime
      .client(submitClearance)
      .applyAction(
        { ...subCore, executionMode: "VALIDATE_ONLY", validationDigest: subDigest },
        { $validateOnly: true },
      );
    assert.equal(subVal.result, "VALID");
    assert.equal(runtime.hasValidationTicket(subDigest), true);

    await runtime
      .client(submitClearance)
      .applyAction(
        { ...subCore, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: subDigest },
        { $returnEdits: true },
      );

    // 2. recordAuditLog (rejects clearance-cycle51-01 with reason & different reviewer)
    const rejLogId = "log-cycle51-reject-01";
    const rejCore = {
      logId: rejLogId,
      logUri: auditLogUri(rejLogId),
      logRkey: auditLogRkey(rejLogId),
      clearanceId: cid,
      action: "reject" as const,
      actor: "carol",
      detail: "missing tax receipt attachment",
      immutableEntry: true,
      egressPermitted: false,
      governanceStatus: "recorded" as const,
      recordedAt: now,
      createdAt: now,
    };
    const rejDigest = computeActionDigest("record-audit-log", rejCore);
    const rejVal = await runtime
      .client(recordAuditLog)
      .applyAction(
        { ...rejCore, executionMode: "VALIDATE_ONLY", validationDigest: rejDigest },
        { $validateOnly: true },
      );
    assert.equal(rejVal.result, "VALID");

    await runtime
      .client(recordAuditLog)
      .applyAction(
        { ...rejCore, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: rejDigest },
        { $returnEdits: true },
      );

    // Verify submit + reject logs linked to clearance-cycle51-01
    const cidLogs = await runtime
      .client($Objects.ComplianceClearance)
      .where({ clearanceId: { $eq: cid } })
      .pivotTo("auditLogs")
      .fetchPage({ $pageSize: 10 });
    assert.equal(cidLogs.data.length, 2);

    // 3. runPurification (expires stale seed clearance-kiyome-seed-003 older than 7 days)
    const runId = "purify-cycle51-01";
    const preview = runtime.previewPurification(7, now);
    assert.deepEqual(preview.expiredIds, ["clearance-kiyome-seed-003"]);
    assert.equal(preview.expiredCount, 1);

    const purCore = {
      runId,
      olderThanDays: 7,
      actor: "sys",
      expiredCount: preview.expiredCount,
      expiredIdsJson: JSON.stringify(preview.expiredIds),
      egressPermitted: false,
      governanceStatus: "recorded" as const,
      executedAt: now,
      createdAt: now,
    };
    const purDigest = computeActionDigest("run-purification", purCore);
    const purVal = await runtime
      .client(runPurification)
      .applyAction(
        { ...purCore, executionMode: "VALIDATE_ONLY", validationDigest: purDigest },
        { $validateOnly: true },
      );
    assert.equal(purVal.result, "VALID");

    await runtime
      .client(runPurification)
      .applyAction(
        { ...purCore, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: purDigest },
        { $returnEdits: true },
      );

    const purifiedClearances = await runtime
      .client($Objects.PurificationRun)
      .where({ runId: { $eq: runId } })
      .pivotTo("expiredClearances")
      .fetchPage({ $pageSize: 10 });
    assert.equal(purifiedClearances.data.length, 1);
    assert.equal(purifiedClearances.data[0].clearanceId, "clearance-kiyome-seed-003");
    assert.equal(purifiedClearances.data[0].clearanceStatus, "expired");

    // 4. recordComplianceStatus over post-purification state
    const parityCheck = await verifyDomainClearingParity(repoRoot);
    assert.equal(parityCheck.distAvailable, true);
    assert.equal(parityCheck.parity, true);

    const postStatus = runtime.getComplianceStatus(now);
    assert.equal(postStatus.pendingCount, 0);
    assert.equal(postStatus.approvedCount, 1);
    assert.equal(postStatus.rejectedCount, 1);
    assert.equal(postStatus.expiredCount, 2);
    assert.equal(postStatus.totalCount, 4);
    assert.equal(postStatus.approvalRate, 0.5);
    assert.equal(postStatus.oldestPendingDays, -1);

    const snapId = "snapshot-cycle51-01";
    const snapCore = {
      snapshotId: snapId,
      lastPurificationRunId: runId,
      pendingCount: postStatus.pendingCount,
      approvedCount: postStatus.approvedCount,
      rejectedCount: postStatus.rejectedCount,
      expiredCount: postStatus.expiredCount,
      totalCount: postStatus.totalCount,
      approvalRate: postStatus.approvalRate,
      oldestPendingDays: postStatus.oldestPendingDays,
      domainParityVerified: true,
      executionPlane: "awai-vm-linux" as const,
      egressPermitted: false,
      governanceStatus: "passed" as const,
      evaluatedAt: now,
      createdAt: now,
    };
    const snapDigest = computeActionDigest("record-compliance-status", snapCore);
    const snapVal = await runtime
      .client(recordComplianceStatus)
      .applyAction(
        { ...snapCore, executionMode: "VALIDATE_ONLY", validationDigest: snapDigest },
        { $validateOnly: true },
      );
    assert.equal(snapVal.result, "VALID");

    await runtime
      .client(recordComplianceStatus)
      .applyAction(
        { ...snapCore, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: snapDigest },
        { $returnEdits: true },
      );

    // 5. verifyKiyomeCharterGate (emits linked KiyomeGateReceipt)
    const gateCore = {
      gateId: "gate-cycle51-ky4",
      snapshotId: snapId,
      gateCode: "KY4" as const,
      gateTitle: "Deterministic Compliance Clearing Domain Parity",
      adrReference: "AWAI-3079",
      invariantSummary:
        "Verified all 8 BPMN compliance clearing operations against src/domain/index.ts.",
      verdict: "passed" as const,
      failureReason: "",
      executionPlane: "awai-vm-linux" as const,
      egressPermitted: false,
      governanceStatus: "passed" as const,
      evaluatedAt: now,
    };
    const gateDigest = computeActionDigest("verify-kiyome-charter-gate", gateCore);
    const gateVal = await runtime
      .client(verifyKiyomeCharterGate)
      .applyAction(
        { ...gateCore, executionMode: "VALIDATE_ONLY", validationDigest: gateDigest },
        { $validateOnly: true },
      );
    assert.equal(gateVal.result, "VALID");

    await runtime
      .client(verifyKiyomeCharterGate)
      .applyAction(
        { ...gateCore, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: gateDigest },
        { $returnEdits: true },
      );

    const emittedReceipts = await runtime
      .client($Objects.KiyomeCharterGate)
      .where({ gateId: { $eq: "gate-cycle51-ky4" } })
      .pivotTo("gateReceipts")
      .fetchPage({ $pageSize: 10 });
    assert.equal(emittedReceipts.data.length, 1);
    assert.equal(emittedReceipts.data[0].dryRunDigest, gateDigest);
  });

  it("fails closed when VALIDATE_AND_EXECUTE skips VALIDATE_ONLY admission", async () => {
    const runtime = createKiyomeOsdkRuntime({ repoRoot });
    const now = "2026-12-12T02:00:00.000Z";
    const cid = "clearance-skip-validate";
    const core = {
      clearanceId: cid,
      clearanceUri: clearanceUri(cid),
      clearanceRkey: clearanceRkey(cid),
      subject: "unvalidated-submission",
      category: "data" as const,
      detail: "",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: false,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const digest = computeActionDigest("submit-clearance", core);
    await assert.rejects(
      async () =>
        runtime
          .client(submitClearance)
          .applyAction(
            { ...core, executionMode: "VALIDATE_AND_EXECUTE", validationDigest: digest },
            { $returnEdits: true },
          ),
      /ActionValidationError|INVALID|MISSING_VALIDATE_ONLY_TICKET/i,
    );
    assert.equal(runtime.getSnapshot().objects.ComplianceClearance[cid], undefined);
  });

  it("enforces KY1 (duplicate/category), KY2 (self-review/reason/finality), KY3 (purification bounds), and KY4 (status parity) fail-closed", async () => {
    const runtime = createKiyomeOsdkRuntime({ repoRoot });
    const now = "2026-12-12T03:00:00.000Z";

    // KY1: duplicate clearanceId and unknown category rejected
    const dupId = "clearance-kiyome-seed-001";
    const dupCore = {
      clearanceId: dupId,
      clearanceUri: clearanceUri(dupId),
      clearanceRkey: clearanceRkey(dupId),
      subject: "dup",
      category: "weird" as unknown as "data",
      detail: "",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: false,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const dupVal = await runtime
      .client(submitClearance)
      .applyAction(
        {
          ...dupCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("submit-clearance", dupCore),
        },
        { $validateOnly: true },
      );
    assert.equal(dupVal.result, "INVALID");
    assert.ok(
      dupVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY1_CLEARANCE_ALREADY_EXISTS"),
      ),
    );
    assert.ok(
      dupVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY1_UNKNOWN_CATEGORY"),
      ),
    );

    // KY2: self-rejection with empty reason rejected
    const selfRejLogId = "log-self-reject";
    const selfRejCore = {
      logId: selfRejLogId,
      logUri: auditLogUri(selfRejLogId),
      logRkey: auditLogRkey(selfRejLogId),
      clearanceId: "clearance-kiyome-seed-003",
      action: "reject" as const,
      actor: "dave",
      detail: "",
      immutableEntry: true,
      egressPermitted: false,
      governanceStatus: "recorded" as const,
      recordedAt: now,
      createdAt: now,
    };
    const selfRejVal = await runtime
      .client(recordAuditLog)
      .applyAction(
        {
          ...selfRejCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("record-audit-log", selfRejCore),
        },
        { $validateOnly: true },
      );
    assert.equal(selfRejVal.result, "INVALID");
    assert.ok(
      selfRejVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY2_REVIEWER_IS_REQUESTER"),
      ),
    );
    assert.ok(
      selfRejVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY2_REJECTION_REASON_REQUIRED"),
      ),
    );

    // KY2: deciding an already-approved clearance rejected
    const redecideLogId = "log-redecide-approved";
    const redecideCore = {
      logId: redecideLogId,
      logUri: auditLogUri(redecideLogId),
      logRkey: auditLogRkey(redecideLogId),
      clearanceId: "clearance-kiyome-seed-001",
      action: "reject" as const,
      actor: "eve",
      detail: "too late",
      immutableEntry: true,
      egressPermitted: false,
      governanceStatus: "recorded" as const,
      recordedAt: now,
      createdAt: now,
    };
    const redecideVal = await runtime
      .client(recordAuditLog)
      .applyAction(
        {
          ...redecideCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("record-audit-log", redecideCore),
        },
        { $validateOnly: true },
      );
    assert.equal(redecideVal.result, "INVALID");
    assert.ok(
      redecideVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY2_CLEARANCE_NOT_PENDING"),
      ),
    );

    // KY3: negative olderThanDays rejected
    const badPurCore = {
      runId: "purify-negative",
      olderThanDays: -5,
      actor: "sys",
      expiredCount: 0,
      expiredIdsJson: "[]",
      egressPermitted: false,
      governanceStatus: "recorded" as const,
      executedAt: now,
      createdAt: now,
    };
    const badPurVal = await runtime
      .client(runPurification)
      .applyAction(
        {
          ...badPurCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("run-purification", badPurCore),
        },
        { $validateOnly: true },
      );
    assert.equal(badPurVal.result, "INVALID");
    assert.ok(
      badPurVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY3_OLDER_THAN_DAYS_OUT_OF_RANGE"),
      ),
    );

    // KY4: forged compliance status counts rejected
    const forgedSnapCore = {
      snapshotId: "snapshot-forged",
      lastPurificationRunId: "purify-kiyome-seed-001",
      pendingCount: 99,
      approvedCount: 0,
      rejectedCount: 0,
      expiredCount: 0,
      totalCount: 99,
      approvalRate: 0,
      oldestPendingDays: 0,
      domainParityVerified: true,
      executionPlane: "awai-vm-linux" as const,
      egressPermitted: false,
      governanceStatus: "passed" as const,
      evaluatedAt: now,
      createdAt: now,
    };
    const forgedSnapVal = await runtime
      .client(recordComplianceStatus)
      .applyAction(
        {
          ...forgedSnapCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("record-compliance-status", forgedSnapCore),
        },
        { $validateOnly: true },
      );
    assert.equal(forgedSnapVal.result, "INVALID");
    assert.ok(
      forgedSnapVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY4_COMPLIANCE_STATUS_MISMATCH"),
      ),
    );
  });

  it("enforces KY5 (ADR-2608130100 egress), KY6 (ADR-0093 secrets), and KY7 (Port 8788 / scope) fail-closed", async () => {
    assert.throws(
      () => assertSafeEndpoint("http://127.0.0.1:8788"),
      /PORT_8788_ISOLATION_VIOLATION/,
    );
    assert.throws(
      () => assertSafeEndpoint("http://localhost:8788"),
      /PORT_8788_ISOLATION_VIOLATION/,
    );
    assert.throws(
      () => assertSafeEndpoint("http://host.lima.internal:8788"),
      /PORT_8788_ISOLATION_VIOLATION/,
    );
    assert.throws(
      () => assertSafeEndpoint("https://api.gftd.co.jp"),
      /SCOPE_VIOLATION_GFTD_HOST/,
    );
    assert.throws(
      () => assertSafeEndpoint("https://external.example.com"),
      /ADR_2608130100_EGRESS_DENIED/,
    );

    const runtime = createKiyomeOsdkRuntime({ repoRoot });
    const now = "2026-12-12T04:00:00.000Z";

    // KY5: egressPermitted=true rejected
    const egressId = "clearance-egress-blocked";
    const egressCore = {
      clearanceId: egressId,
      clearanceUri: clearanceUri(egressId),
      clearanceRkey: clearanceRkey(egressId),
      subject: "egress-test",
      category: "data" as const,
      detail: "",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: true,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const egressVal = await runtime
      .client(submitClearance)
      .applyAction(
        {
          ...egressCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("submit-clearance", egressCore),
        },
        { $validateOnly: true },
      );
    assert.equal(egressVal.result, "INVALID");
    assert.ok(
      egressVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY5_ADR_2608130100_EGRESS_FORBIDDEN"),
      ),
    );

    // KY6: secret token leak rejected
    const syntheticToken = ["ghp", "1234567890abcdefghij1234567890"].join("_");
    const leakId = "clearance-secret-leak";
    const leakCore = {
      clearanceId: leakId,
      clearanceUri: clearanceUri(leakId),
      clearanceRkey: clearanceRkey(leakId),
      subject: `leaked-${syntheticToken}`,
      category: "access" as const,
      detail: "",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: false,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const leakVal = await runtime
      .client(submitClearance)
      .applyAction(
        {
          ...leakCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("submit-clearance", leakCore),
        },
        { $validateOnly: true },
      );
    assert.equal(leakVal.result, "INVALID");
    assert.ok(
      leakVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY6_ADR_0093_CREDENTIAL_LEAK"),
      ),
    );

    // KY7: port 8788 reference rejected
    const portId = "clearance-port-8788";
    const portCore = {
      clearanceId: portId,
      clearanceUri: clearanceUri(portId),
      clearanceRkey: clearanceRkey(portId),
      subject: "http://127.0.0.1:8788/api/v2/ontologies",
      category: "access" as const,
      detail: "",
      requester: "alice",
      clearanceStatus: "pending" as const,
      reviewer: "",
      decisionNote: "",
      purificationRunId: "",
      localOnlyStorageKey: KIYOME_STORAGE_KEY,
      egressPermitted: false,
      governanceStatus: "admitted" as const,
      submittedAt: now,
      decidedAt: "",
      createdAt: now,
    };
    const portVal = await runtime
      .client(submitClearance)
      .applyAction(
        {
          ...portCore,
          executionMode: "VALIDATE_ONLY",
          validationDigest: computeActionDigest("submit-clearance", portCore),
        },
        { $validateOnly: true },
      );
    assert.equal(portVal.result, "INVALID");
    assert.ok(
      portVal.submissionCriteria.some((c) =>
        c.configuredFailureMessage?.includes("KY7_PORT_8788_ISOLATION_VIOLATION"),
      ),
    );
  });

  it("runs CLI validate and inspect cleanly", async () => {
    const valOut = await runValidate();
    assert.equal(valOut.ok, true);
    assert.equal(valOut.counts.complianceClearances, 3);
    assert.equal(valOut.counts.complianceAuditLogs, 5);
    assert.equal(valOut.counts.purificationRuns, 1);
    assert.equal(valOut.counts.complianceStatusSnapshots, 1);
    assert.equal(valOut.counts.kiyomeCharterGates, 7);
    assert.equal(valOut.counts.kiyomeGateReceipts, 7);
    assert.equal(valOut.domainParity.parity, true);
    assert.equal(valOut.guardrails.port8788Touched, false);
    assert.equal(valOut.repoInvariants.bpmnValid, true);
    assert.equal(valOut.repoInvariants.bpmnTaskCount, 8);
    assert.equal(valOut.repoInvariants.allCharterGatesPassed, true);

    const inspectOut = await runInspect();
    assert.equal(inspectOut.ok, true);
    assert.equal(inspectOut.clearing.clearanceCount, 3);
    assert.equal(inspectOut.clearing.auditLogCount, 5);
    assert.equal(inspectOut.clearing.purificationRunCount, 1);
    assert.equal(inspectOut.clearing.statusSnapshotCount, 1);
    assert.equal(inspectOut.charterGates.length, 7);
  });
});
