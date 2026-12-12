import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordAuditLog {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    action: {
      displayName: 'Action';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    actor: {
      displayName: 'Actor';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    clearanceId: {
      displayName: 'ClearanceId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    detail: {
      displayName: 'Detail';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    immutableEntry: {
      displayName: 'ImmutableEntry';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    logId: {
      displayName: 'LogId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    logRkey: {
      displayName: 'LogRkey';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    logUri: {
      displayName: 'LogUri';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    recordedAt: {
      displayName: 'RecordedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  export interface Params {
    readonly action: ActionParam.PrimitiveType<'string'>;

    readonly actor: ActionParam.PrimitiveType<'string'>;

    readonly clearanceId: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly detail: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly immutableEntry: ActionParam.PrimitiveType<'boolean'>;

    readonly logId: ActionParam.PrimitiveType<'string'>;

    readonly logRkey: ActionParam.PrimitiveType<'string'>;

    readonly logUri: ActionParam.PrimitiveType<'string'>;

    readonly recordedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    applyAction<OP extends ApplyActionOptions>(
      args: recordAuditLog.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordAuditLog.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 *
 * @param {ActionParam.PrimitiveType<"string">} action
 * @param {ActionParam.PrimitiveType<"string">} actor
 * @param {ActionParam.PrimitiveType<"string">} clearanceId
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} detail
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} immutableEntry
 * @param {ActionParam.PrimitiveType<"string">} logId
 * @param {ActionParam.PrimitiveType<"string">} logRkey
 * @param {ActionParam.PrimitiveType<"string">} logUri
 * @param {ActionParam.PrimitiveType<"timestamp">} recordedAt
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface recordAuditLog extends ActionDefinition<recordAuditLog.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordAuditLog';
    description: '';
    displayName: 'Record Audit Log';
    modifiedEntities: {
      ComplianceAuditLog: {
        created: true;
        modified: false;
      };
    };
    parameters: recordAuditLog.ParamsDefinition;
    rid: 'ri.action.record-audit-log';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-audit-log';

    signatures: recordAuditLog.Signatures;
  };
  apiName: 'recordAuditLog';
  type: 'action';
  unsanitizedApiName: 'record-audit-log';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordAuditLog: recordAuditLog = {
  apiName: 'recordAuditLog',
  type: 'action',
  unsanitizedApiName: 'record-audit-log',
  osdkMetadata: $osdkMetadata,
};
