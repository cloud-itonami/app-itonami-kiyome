<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# cloud-itonami/app-itonami-kiyome — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.cloud-itonami-app-itonami-kiyome-v1`
- **Display Name**: Kiyome Compliance Clearance
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `kiyomeComplianceClearanceToRepositoryAnchor` -> `gov.RepositoryAnchor`, `kiyomeComplianceClearanceToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 1 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `ComplianceClearance` (PK: `entityId`) — A clearance request that must be approved or rejected by a separate reviewer before execution.
- `ComplianceAuditLog` (PK: `entityId`) — Immutable log entry recording every state change in the clearance lifecycle.
- `KiyomeCharterGate` (PK: `entityId`) — A governance gate that validates whether an artifact conforms to the Kiyome charter before execution.
- `PurificationRun` (PK: `entityId`) — A batch execution that expires pending clearance requests older than a specified threshold.
- `ComplianceStatusSnapshot` (PK: `entityId`) — A point-in-time snapshot of overall compliance posture across all clearance records.
- `KiyomeGateReceipt` (PK: `entityId`) — A receipt confirming that a charter gate evaluation was performed and recorded.
