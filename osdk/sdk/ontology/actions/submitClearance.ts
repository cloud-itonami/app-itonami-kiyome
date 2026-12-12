import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace submitClearance {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    category: {
      displayName: 'Category';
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
    clearanceRkey: {
      displayName: 'ClearanceRkey';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    clearanceStatus: {
      displayName: 'ClearanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    clearanceUri: {
      displayName: 'ClearanceUri';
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
    decidedAt: {
      displayName: 'DecidedAt';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    decisionNote: {
      displayName: 'DecisionNote';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    localOnlyStorageKey: {
      displayName: 'LocalOnlyStorageKey';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    purificationRunId: {
      displayName: 'PurificationRunId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    requester: {
      displayName: 'Requester';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    reviewer: {
      displayName: 'Reviewer';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    subject: {
      displayName: 'Subject';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    submittedAt: {
      displayName: 'SubmittedAt';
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
    readonly category: ActionParam.PrimitiveType<'string'>;

    readonly clearanceId: ActionParam.PrimitiveType<'string'>;

    readonly clearanceRkey: ActionParam.PrimitiveType<'string'>;

    readonly clearanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly clearanceUri: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly decidedAt: ActionParam.PrimitiveType<'string'>;

    readonly decisionNote: ActionParam.PrimitiveType<'string'>;

    readonly detail: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly localOnlyStorageKey: ActionParam.PrimitiveType<'string'>;

    readonly purificationRunId: ActionParam.PrimitiveType<'string'>;

    readonly requester: ActionParam.PrimitiveType<'string'>;

    readonly reviewer: ActionParam.PrimitiveType<'string'>;

    readonly subject: ActionParam.PrimitiveType<'string'>;

    readonly submittedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    applyAction<OP extends ApplyActionOptions>(
      args: submitClearance.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<submitClearance.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 *
 * @param {ActionParam.PrimitiveType<"string">} category
 * @param {ActionParam.PrimitiveType<"string">} clearanceId
 * @param {ActionParam.PrimitiveType<"string">} clearanceRkey
 * @param {ActionParam.PrimitiveType<"string">} clearanceStatus
 * @param {ActionParam.PrimitiveType<"string">} clearanceUri
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} decidedAt
 * @param {ActionParam.PrimitiveType<"string">} decisionNote
 * @param {ActionParam.PrimitiveType<"string">} detail
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} localOnlyStorageKey
 * @param {ActionParam.PrimitiveType<"string">} purificationRunId
 * @param {ActionParam.PrimitiveType<"string">} requester
 * @param {ActionParam.PrimitiveType<"string">} reviewer
 * @param {ActionParam.PrimitiveType<"string">} subject
 * @param {ActionParam.PrimitiveType<"timestamp">} submittedAt
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface submitClearance extends ActionDefinition<submitClearance.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'submitClearance';
    description: '';
    displayName: 'Submit Clearance';
    modifiedEntities: {
      ComplianceClearance: {
        created: true;
        modified: false;
      };
    };
    parameters: submitClearance.ParamsDefinition;
    rid: 'ri.action.submit-clearance';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'submit-clearance';

    signatures: submitClearance.Signatures;
  };
  apiName: 'submitClearance';
  type: 'action';
  unsanitizedApiName: 'submit-clearance';
  osdkMetadata: typeof $osdkMetadata;
}

export const submitClearance: submitClearance = {
  apiName: 'submitClearance',
  type: 'action',
  unsanitizedApiName: 'submit-clearance',
  osdkMetadata: $osdkMetadata,
};
