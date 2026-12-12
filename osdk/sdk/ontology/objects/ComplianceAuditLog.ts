import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { ComplianceClearance } from './ComplianceClearance.js';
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

export namespace ComplianceAuditLog {
  export type PropertyKeys =
    | 'action'
    | 'actor'
    | 'clearanceId'
    | 'createdAt'
    | 'detail'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'immutableEntry'
    | 'logId'
    | 'logRkey'
    | 'logUri'
    | 'recordedAt'
    | 'validationDigest';

  export interface Links {
    readonly clearance: $SingleLinkAccessor<ComplianceClearance>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'Action'
     */
    readonly action: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Actor'
     */
    readonly actor: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ClearanceId'
     */
    readonly clearanceId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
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
     *   display name: 'ImmutableEntry'
     */
    readonly immutableEntry: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LogId'
     */
    readonly logId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'LogRkey'
     */
    readonly logRkey: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LogUri'
     */
    readonly logUri: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RecordedAt'
     */
    readonly recordedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<ComplianceAuditLog, ComplianceAuditLog.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceAuditLog.Props = keyof ComplianceAuditLog.Props,
  > = $Osdk.Instance<ComplianceAuditLog, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceAuditLog.Props = keyof ComplianceAuditLog.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface ComplianceAuditLog extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'ComplianceAuditLog';
  primaryKeyApiName: 'logId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: ComplianceAuditLog.ObjectSet;
    props: ComplianceAuditLog.Props;
    linksType: ComplianceAuditLog.Links;
    strictProps: ComplianceAuditLog.StrictProps;
    requiredProps: 'logId';
    apiName: 'ComplianceAuditLog';
    description: 'Immutable append-only audit entry (cloud.itonami.apps.kiyome.auditLog) recording every clearance submission, decision, purification expiration, or manual note.';
    displayName: 'Compliance Audit Log';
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
      clearance: $ObjectMetadata.Link<ComplianceClearance, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'logId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'Action'
       */
      action: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Actor'
       */
      actor: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ClearanceId'
       */
      clearanceId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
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
       *   display name: 'ImmutableEntry'
       */
      immutableEntry: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LogId'
       */
      logId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LogRkey'
       */
      logRkey: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LogUri'
       */
      logUri: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RecordedAt'
       */
      recordedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.ComplianceAuditLog';
    status: 'ACTIVE';
    titleProperty: 'logId';
    type: 'object';
    visibility: undefined;
  };
}

export const ComplianceAuditLog = {
  type: 'object',
  apiName: 'ComplianceAuditLog',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'logId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.ComplianceAuditLog',
  },
} satisfies ComplianceAuditLog & { internalDoNotUseMetadata: { rid: string } } as ComplianceAuditLog;
