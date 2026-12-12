import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { PurificationRun } from './PurificationRun.js';
import type { KiyomeCharterGate } from './KiyomeCharterGate.js';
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

export namespace ComplianceStatusSnapshot {
  export type PropertyKeys =
    | 'approvalRate'
    | 'approvedCount'
    | 'createdAt'
    | 'domainParityVerified'
    | 'egressPermitted'
    | 'evaluatedAt'
    | 'executionMode'
    | 'executionPlane'
    | 'expiredCount'
    | 'governanceStatus'
    | 'lastPurificationRunId'
    | 'oldestPendingDays'
    | 'pendingCount'
    | 'rejectedCount'
    | 'snapshotId'
    | 'totalCount'
    | 'validationDigest';

  export interface Links {
    readonly charterGates: KiyomeCharterGate.ObjectSet;
    readonly lastPurificationRun: $SingleLinkAccessor<PurificationRun>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ApprovalRate'
     */
    readonly approvalRate: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ApprovedCount'
     */
    readonly approvedCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DomainParityVerified'
     */
    readonly domainParityVerified: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EvaluatedAt'
     */
    readonly evaluatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionPlane'
     */
    readonly executionPlane: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExpiredCount'
     */
    readonly expiredCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LastPurificationRunId'
     */
    readonly lastPurificationRunId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OldestPendingDays'
     */
    readonly oldestPendingDays: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PendingCount'
     */
    readonly pendingCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RejectedCount'
     */
    readonly rejectedCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SnapshotId'
     */
    readonly snapshotId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'TotalCount'
     */
    readonly totalCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<ComplianceStatusSnapshot, ComplianceStatusSnapshot.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceStatusSnapshot.Props = keyof ComplianceStatusSnapshot.Props,
  > = $Osdk.Instance<ComplianceStatusSnapshot, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof ComplianceStatusSnapshot.Props = keyof ComplianceStatusSnapshot.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface ComplianceStatusSnapshot extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'ComplianceStatusSnapshot';
  primaryKeyApiName: 'snapshotId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: ComplianceStatusSnapshot.ObjectSet;
    props: ComplianceStatusSnapshot.Props;
    linksType: ComplianceStatusSnapshot.Links;
    strictProps: ComplianceStatusSnapshot.StrictProps;
    requiredProps: 'snapshotId';
    apiName: 'ComplianceStatusSnapshot';
    description: 'Deterministic compliance status summary (getComplianceStatus) capturing per-state clearance counts, approval rate, oldest pending age, and src/domain/index.ts parity.';
    displayName: 'Compliance Status Snapshot';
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
      charterGates: $ObjectMetadata.Link<KiyomeCharterGate, true>;
      lastPurificationRun: $ObjectMetadata.Link<PurificationRun, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'snapshotId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ApprovalRate'
       */
      approvalRate: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ApprovedCount'
       */
      approvedCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DomainParityVerified'
       */
      domainParityVerified: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EvaluatedAt'
       */
      evaluatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionPlane'
       */
      executionPlane: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExpiredCount'
       */
      expiredCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LastPurificationRunId'
       */
      lastPurificationRunId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OldestPendingDays'
       */
      oldestPendingDays: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PendingCount'
       */
      pendingCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RejectedCount'
       */
      rejectedCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SnapshotId'
       */
      snapshotId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TotalCount'
       */
      totalCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.ComplianceStatusSnapshot';
    status: 'ACTIVE';
    titleProperty: 'snapshotId';
    type: 'object';
    visibility: undefined;
  };
}

export const ComplianceStatusSnapshot = {
  type: 'object',
  apiName: 'ComplianceStatusSnapshot',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'snapshotId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.ComplianceStatusSnapshot',
  },
} satisfies ComplianceStatusSnapshot & { internalDoNotUseMetadata: { rid: string } } as ComplianceStatusSnapshot;
