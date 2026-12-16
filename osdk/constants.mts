export const REPO_FULL_NAME = "cloud-itonami/app-itonami-kiyome" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-kiyome-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.kiyomecomplianceclearance" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiKiyome" as const;
export const ONTOLOGY_DISPLAY_NAME = "Kiyome Compliance Clearance" as const;
export const ONTOLOGY_SUMMARY = "Ontology for managing compliance clearance requests through approval, rejection, and purification workflows with immutable audit logging." as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "kiyomeComplianceClearanceToRepositoryAnchor",
    "fromObject": "ComplianceClearance",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "kiyomeComplianceClearanceToCanonicalParent",
    "fromObject": "ComplianceClearance",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 1 as const;
export const SDK_PACKAGE_NAME = "@itonami/kiyome-compliance-clearance-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "ComplianceClearance": "entityId",
  "ComplianceAuditLog": "entityId",
  "KiyomeCharterGate": "entityId",
  "PurificationRun": "entityId",
  "ComplianceStatusSnapshot": "entityId",
  "KiyomeGateReceipt": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "submit-clearance-request": {
    "objectType": "ComplianceClearance",
    "primaryKey": "entityId"
  },
  "approve-clearance": {
    "objectType": "ComplianceClearance",
    "primaryKey": "entityId"
  },
  "reject-clearance": {
    "objectType": "ComplianceClearance",
    "primaryKey": "entityId"
  },
  "run-purification": {
    "objectType": "PurificationRun",
    "primaryKey": "entityId"
  },
  "verify-charter-gate": {
    "objectType": "KiyomeCharterGate",
    "primaryKey": "entityId"
  },
  "record-compliance-status": {
    "objectType": "ComplianceStatusSnapshot",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
