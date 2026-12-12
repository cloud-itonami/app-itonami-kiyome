import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { ComplianceAuditLog } from './ComplianceAuditLog.js';
import type { PurificationRun } from './PurificationRun.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace ComplianceClearance {
  export type PropertyKeys =
    | 'category'
    | 'clearanceId'
    | 'clearanceRkey'
    | 'clearanceStatus'
    | 'clearanceUri'
    | 'createdAt'
    | 'decidedAt'
    | 'decisionNote'
    | 'detail'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'localOnlyStorageKey'
    | 'purificationRunId'
    | 'requester'
    | 'reviewer'
    | 'subject'
    | 'submittedAt'
    | 'validationDigest';

  export interface Links {
    readonly auditLogs: ComplianceAuditLog.ObjectSet;
    readonly purificationRun: $SingleLinkAccessor<PurificationRun>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'Category'
     */
    readonly category: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ClearanceId'
     */
    readonly clearanceId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'ClearanceRkey'
     */
    readonly clearanceRkey: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ClearanceStatus'
     */
    readonly clearanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ClearanceUri'
     */
    readonly clearanceUri: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DecidedAt'
     */
    readonly decidedAt: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DecisionNote'
     */
    readonly decisionNote: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Detail'
     */
    readonly detail: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LocalOnlyStorageKey'
     */
    readonly localOnlyStorageKey: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PurificationRunId'
     */
    readonly purificationRunId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Requester'
     */
    readonly requester: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Reviewer'
     */
    readonly reviewer: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Subject'
     */
    readonly subject: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SubmittedAt'
     */
    readonly submittedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<ComplianceClearance, ComplianceClearance.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceClearance.Props = keyof ComplianceClearance.Props,
  > = $Osdk.Instance<ComplianceClearance, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceClearance.Props = keyof ComplianceClearance.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface ComplianceClearance extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'ComplianceClearance';
  primaryKeyApiName: 'clearanceId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: ComplianceClearance.ObjectSet;
    props: ComplianceClearance.Props;
    linksType: ComplianceClearance.Links;
    strictProps: ComplianceClearance.StrictProps;
    requiredProps: 'clearanceId';
    apiName: 'ComplianceClearance';
    description: 'Compliance clearance request (cloud.itonami.apps.kiyome.clearance) transitioning from pending to approved, rejected, or expired via purification.';
    displayName: 'Compliance Clearance';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      KiyomeGovernedArtifact: {};
    };
    inverseInterfaceMap: {
      KiyomeGovernedArtifact: {};
    };
    links: {
      auditLogs: $ObjectMetadata.Link<ComplianceAuditLog, true>;
      purificationRun: $ObjectMetadata.Link<PurificationRun, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'clearanceId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'Category'
       */
      category: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ClearanceId'
       */
      clearanceId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ClearanceRkey'
       */
      clearanceRkey: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ClearanceStatus'
       */
      clearanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ClearanceUri'
       */
      clearanceUri: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DecidedAt'
       */
      decidedAt: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DecisionNote'
       */
      decisionNote: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Detail'
       */
      detail: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LocalOnlyStorageKey'
       */
      localOnlyStorageKey: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PurificationRunId'
       */
      purificationRunId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Requester'
       */
      requester: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Reviewer'
       */
      reviewer: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Subject'
       */
      subject: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SubmittedAt'
       */
      submittedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.ComplianceClearance';
    status: 'ACTIVE';
    titleProperty: 'clearanceId';
    type: 'object';
    visibility: undefined;
  };
}

export const ComplianceClearance = {
  type: 'object',
  apiName: 'ComplianceClearance',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'clearanceId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.ComplianceClearance',
  },
} satisfies ComplianceClearance & { internalDoNotUseMetadata: { rid: string } } as ComplianceClearance;
