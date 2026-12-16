import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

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

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objComplianceClearance = defineObject({
  apiName: "ComplianceClearance",
  displayName: "Compliance Clearance",
  pluralDisplayName: "Compliance Clearances",
  description: "A clearance request that must be approved or rejected by a separate reviewer before execution.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    category: str(),
    status: str(),
    submittedBy: str(),
    reviewedBy: str(),
    rejectionReason: str(),
    submittedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objComplianceAuditLog = defineObject({
  apiName: "ComplianceAuditLog",
  displayName: "Compliance Audit Log",
  pluralDisplayName: "Compliance Audit Logs",
  description: "Immutable log entry recording every state change in the clearance lifecycle.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    action: str(),
    actorId: str(),
    targetClearanceId: str(),
    occurredAt: ts(),
    detail: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKiyomeCharterGate = defineObject({
  apiName: "KiyomeCharterGate",
  displayName: "Kiyome Charter Gate",
  pluralDisplayName: "Kiyome Charter Gates",
  description: "A governance gate that validates whether an artifact conforms to the Kiyome charter before execution.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    gateVerdict: str(),
    checkedAt: ts(),
    isBlocking: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPurificationRun = defineObject({
  apiName: "PurificationRun",
  displayName: "Purification Run",
  pluralDisplayName: "Purification Runs",
  description: "A batch execution that expires pending clearance requests older than a specified threshold.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    thresholdDays: int(),
    expiredCount: int(),
    startedAt: ts(),
    completedAt: ts(),
    isComplete: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objComplianceStatusSnapshot = defineObject({
  apiName: "ComplianceStatusSnapshot",
  displayName: "Compliance Status Snapshot",
  pluralDisplayName: "Compliance Status Snapshots",
  description: "A point-in-time snapshot of overall compliance posture across all clearance records.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    pendingCount: int(),
    approvedCount: int(),
    rejectedCount: int(),
    expiredCount: int(),
    capturedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKiyomeGateReceipt = defineObject({
  apiName: "KiyomeGateReceipt",
  displayName: "Kiyome Gate Receipt",
  pluralDisplayName: "Kiyome Gate Receipts",
  description: "A receipt confirming that a charter gate evaluation was performed and recorded.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    gateId: str(),
    receiptDigest: str(),
    issuedAt: ts(),
    isVerified: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkClearanceAuditTrail = defineLink({
  apiName: "clearanceAuditTrail",
  one: {
    object: objComplianceClearance,
    metadata: {
      apiName: "auditEntries",
      displayName: "auditEntries",
      pluralDisplayName: "auditEntries",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceAuditLog,
    metadata: {
      apiName: "clearanceRecord",
      displayName: "clearanceRecord",
      pluralDisplayName: "clearanceRecord",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkCharterGateReceipt = defineLink({
  apiName: "charterGateReceipt",
  one: {
    object: objKiyomeCharterGate,
    metadata: {
      apiName: "receipts",
      displayName: "receipts",
      pluralDisplayName: "receipts",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKiyomeGateReceipt,
    metadata: {
      apiName: "charterGate",
      displayName: "charterGate",
      pluralDisplayName: "charterGate",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkPurificationExpiredClearance = defineLink({
  apiName: "purificationExpiredClearance",
  one: {
    object: objPurificationRun,
    metadata: {
      apiName: "expiredRecords",
      displayName: "expiredRecords",
      pluralDisplayName: "expiredRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceClearance,
    metadata: {
      apiName: "purificationRun",
      displayName: "purificationRun",
      pluralDisplayName: "purificationRun",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkStatusSnapshotClearance = defineLink({
  apiName: "statusSnapshotClearance",
  one: {
    object: objComplianceStatusSnapshot,
    metadata: {
      apiName: "trackedClearances",
      displayName: "trackedClearances",
      pluralDisplayName: "trackedClearances",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceClearance,
    metadata: {
      apiName: "statusSnapshot",
      displayName: "statusSnapshot",
      pluralDisplayName: "statusSnapshot",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkGateReceiptAuditEntry = defineLink({
  apiName: "gateReceiptAuditEntry",
  one: {
    object: objKiyomeGateReceipt,
    metadata: {
      apiName: "auditEntries",
      displayName: "auditEntries",
      pluralDisplayName: "auditEntries",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceAuditLog,
    metadata: {
      apiName: "gateReceipt",
      displayName: "gateReceipt",
      pluralDisplayName: "gateReceipt",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "kiyomeComplianceClearanceToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "kiyomeComplianceClearanceGovernedRecords",
      displayName: "kiyomeComplianceClearanceGovernedRecords",
      pluralDisplayName: "kiyomeComplianceClearanceGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceClearance,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "kiyomeComplianceClearanceToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "kiyomeComplianceClearanceDomainItems",
      displayName: "kiyomeComplianceClearanceDomainItems",
      pluralDisplayName: "kiyomeComplianceClearanceDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objComplianceClearance,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionSubmitClearanceRequest = defineCreateObjectAction({
  objectType: objComplianceClearance,
  apiName: "submit-clearance-request",
  displayName: "Submit Clearance Request",
  description: "Creates a new compliance clearance request in pending status and records an audit log entry.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    category: reqStr(),
    status: reqStr(),
    submittedBy: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionApproveClearance = defineCreateObjectAction({
  objectType: objComplianceClearance,
  apiName: "approve-clearance",
  displayName: "Approve Clearance",
  description: "Approves a pending clearance request. Only a reviewer different from the submitter may approve, and approval is recorded once.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    category: reqStr(),
    status: reqStr(),
    submittedBy: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRejectClearance = defineCreateObjectAction({
  objectType: objComplianceClearance,
  apiName: "reject-clearance",
  displayName: "Reject Clearance",
  description: "Rejects a pending clearance request with a mandatory reason. The rejection is logged in the audit trail.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    category: reqStr(),
    status: reqStr(),
    submittedBy: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRunPurification = defineCreateObjectAction({
  objectType: objPurificationRun,
  apiName: "run-purification",
  displayName: "Run Purification",
  description: "Initiates a purification run that expires all pending clearance requests older than the specified threshold in days.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    thresholdDays: reqInt(),
    expiredCount: reqInt(),
    startedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionVerifyCharterGate = defineCreateObjectAction({
  objectType: objKiyomeCharterGate,
  apiName: "verify-charter-gate",
  displayName: "Verify Charter Gate",
  description: "Evaluates a charter gate against the current artifact state and produces a verdict with a validation digest.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    gateVerdict: reqStr(),
    checkedAt: reqTs(),
    isBlocking: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRecordComplianceStatus = defineCreateObjectAction({
  objectType: objComplianceStatusSnapshot,
  apiName: "record-compliance-status",
  displayName: "Record Compliance Status",
  description: "Captures a point-in-time snapshot of compliance counts and governance status across all clearance records.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    pendingCount: reqInt(),
    approvedCount: reqInt(),
    rejectedCount: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
