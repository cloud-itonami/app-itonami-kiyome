import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { ComplianceClearance } from './ComplianceClearance.js';
import type { ComplianceStatusSnapshot } from './ComplianceStatusSnapshot.js';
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

export namespace PurificationRun {
  export type PropertyKeys =
    | 'actor'
    | 'createdAt'
    | 'egressPermitted'
    | 'executedAt'
    | 'executionMode'
    | 'expiredCount'
    | 'expiredIdsJson'
    | 'governanceStatus'
    | 'olderThanDays'
    | 'runId'
    | 'validationDigest';

  export interface Links {
    readonly complianceSnapshots: ComplianceStatusSnapshot.ObjectSet;
    readonly expiredClearances: ComplianceClearance.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'Actor'
     */
    readonly actor: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutedAt'
     */
    readonly executedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExpiredCount'
     */
    readonly expiredCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExpiredIdsJson'
     */
    readonly expiredIdsJson: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OlderThanDays'
     */
    readonly olderThanDays: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RunId'
     */
    readonly runId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<PurificationRun, PurificationRun.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof PurificationRun.Props = keyof PurificationRun.Props,
  > = $Osdk.Instance<PurificationRun, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof PurificationRun.Props = keyof PurificationRun.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface PurificationRun extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'PurificationRun';
  primaryKeyApiName: 'runId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: PurificationRun.ObjectSet;
    props: PurificationRun.Props;
    linksType: PurificationRun.Links;
    strictProps: PurificationRun.StrictProps;
    requiredProps: 'runId';
    apiName: 'PurificationRun';
    description: 'Kiyome purification pass (runPurification) expiring stale pending ComplianceClearance items older than olderThanDays and recording audit entries.';
    displayName: 'Purification Run';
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
      complianceSnapshots: $ObjectMetadata.Link<ComplianceStatusSnapshot, true>;
      expiredClearances: $ObjectMetadata.Link<ComplianceClearance, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'runId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'Actor'
       */
      actor: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutedAt'
       */
      executedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExpiredCount'
       */
      expiredCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExpiredIdsJson'
       */
      expiredIdsJson: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OlderThanDays'
       */
      olderThanDays: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RunId'
       */
      runId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.PurificationRun';
    status: 'ACTIVE';
    titleProperty: 'runId';
    type: 'object';
    visibility: undefined;
  };
}

export const PurificationRun = {
  type: 'object',
  apiName: 'PurificationRun',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'runId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.PurificationRun',
  },
} satisfies PurificationRun & { internalDoNotUseMetadata: { rid: string } } as PurificationRun;
