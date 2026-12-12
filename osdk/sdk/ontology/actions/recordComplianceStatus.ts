import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordComplianceStatus {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    approvalRate: {
      displayName: 'ApprovalRate';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    approvedCount: {
      displayName: 'ApprovedCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    domainParityVerified: {
      displayName: 'DomainParityVerified';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    evaluatedAt: {
      displayName: 'EvaluatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionPlane: {
      displayName: 'ExecutionPlane';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    expiredCount: {
      displayName: 'ExpiredCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    lastPurificationRunId: {
      displayName: 'LastPurificationRunId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    oldestPendingDays: {
      displayName: 'OldestPendingDays';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    pendingCount: {
      displayName: 'PendingCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    rejectedCount: {
      displayName: 'RejectedCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    snapshotId: {
      displayName: 'SnapshotId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    totalCount: {
      displayName: 'TotalCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  export interface Params {
    readonly approvalRate: ActionParam.PrimitiveType<'double'>;

    readonly approvedCount: ActionParam.PrimitiveType<'integer'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly domainParityVerified: ActionParam.PrimitiveType<'boolean'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly evaluatedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly executionPlane: ActionParam.PrimitiveType<'string'>;

    readonly expiredCount: ActionParam.PrimitiveType<'integer'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly lastPurificationRunId: ActionParam.PrimitiveType<'string'>;

    readonly oldestPendingDays: ActionParam.PrimitiveType<'integer'>;

    readonly pendingCount: ActionParam.PrimitiveType<'integer'>;

    readonly rejectedCount: ActionParam.PrimitiveType<'integer'>;

    readonly snapshotId: ActionParam.PrimitiveType<'string'>;

    readonly totalCount: ActionParam.PrimitiveType<'integer'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    applyAction<OP extends ApplyActionOptions>(
      args: recordComplianceStatus.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordComplianceStatus.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 *
 * @param {ActionParam.PrimitiveType<"double">} approvalRate
 * @param {ActionParam.PrimitiveType<"integer">} approvedCount
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} domainParityVerified
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"timestamp">} evaluatedAt
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} executionPlane
 * @param {ActionParam.PrimitiveType<"integer">} expiredCount
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} lastPurificationRunId
 * @param {ActionParam.PrimitiveType<"integer">} oldestPendingDays
 * @param {ActionParam.PrimitiveType<"integer">} pendingCount
 * @param {ActionParam.PrimitiveType<"integer">} rejectedCount
 * @param {ActionParam.PrimitiveType<"string">} snapshotId
 * @param {ActionParam.PrimitiveType<"integer">} totalCount
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface recordComplianceStatus extends ActionDefinition<recordComplianceStatus.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordComplianceStatus';
    description: '';
    displayName: 'Record Compliance Status';
    modifiedEntities: {
      ComplianceStatusSnapshot: {
        created: true;
        modified: false;
      };
    };
    parameters: recordComplianceStatus.ParamsDefinition;
    rid: 'ri.action.record-compliance-status';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-compliance-status';

    signatures: recordComplianceStatus.Signatures;
  };
  apiName: 'recordComplianceStatus';
  type: 'action';
  unsanitizedApiName: 'record-compliance-status';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordComplianceStatus: recordComplianceStatus = {
  apiName: 'recordComplianceStatus',
  type: 'action',
  unsanitizedApiName: 'record-compliance-status',
  osdkMetadata: $osdkMetadata,
};
