import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

import type {
  InterfaceDefinition as $InterfaceDefinition,
  InterfaceMetadata as $InterfaceMetadata,
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export type OsdkObjectLinks$KiyomeGovernedArtifact = {};

export namespace KiyomeGovernedArtifact {
  export type PropertyKeys = 'egressPermitted' | 'executionMode' | 'governanceStatus' | 'validationDigest';

  export interface Props {
    /**
     *   display name: 'Egress Permitted',
     *
     *   description: Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed, zero network egress).
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   display name: 'Execution Mode',
     *
     *   description: Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   display name: 'Governance Status',
     *
     *   description: Fail-closed OSDK governance status.
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   display name: 'Validation Digest',
     *
     *   description: Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<KiyomeGovernedArtifact, KiyomeGovernedArtifact.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof KiyomeGovernedArtifact.Props = keyof KiyomeGovernedArtifact.Props,
  > = $Osdk.Instance<KiyomeGovernedArtifact, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof KiyomeGovernedArtifact.Props = keyof KiyomeGovernedArtifact.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface KiyomeGovernedArtifact extends $InterfaceDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'interface';
  apiName: 'KiyomeGovernedArtifact';
  __DefinitionMetadata?: {
    objectSet: KiyomeGovernedArtifact.ObjectSet;
    props: KiyomeGovernedArtifact.Props;
    linksType: OsdkObjectLinks$KiyomeGovernedArtifact;
    strictProps: KiyomeGovernedArtifact.StrictProps;
    apiName: 'KiyomeGovernedArtifact';
    description: 'Common interface for cloud-itonami/app-itonami-kiyome (Kiyome Compliance Clearing) objects governed under charter gates KY1-KY7, Green-Cross (ADR-2608130100), and Credential Cards (ADR-0093).';
    displayName: 'Kiyome Governed Artifact';
    implementedBy: [];
    implements: [];
    links: {};
    properties: {
      /**
       *   display name: 'Egress Permitted',
       *
       *   description: Green-Cross ADR-2608130100 egress flag; defaults to false (fail-closed, zero network egress).
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   display name: 'Execution Mode',
       *
       *   description: Palantir OSDK governed execution mode (VALIDATE_ONLY or VALIDATE_AND_EXECUTE).
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   display name: 'Governance Status',
       *
       *   description: Fail-closed OSDK governance status.
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   display name: 'Validation Digest',
       *
       *   description: Canonical SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.interface.KiyomeGovernedArtifact';
    type: 'interface';
  };
}

export const KiyomeGovernedArtifact = {
  type: 'interface',
  apiName: 'KiyomeGovernedArtifact',
  osdkMetadata: $osdkMetadata,
  internalDoNotUseMetadata: {
    rid: 'ri.interface.KiyomeGovernedArtifact',
  },
} satisfies KiyomeGovernedArtifact & { internalDoNotUseMetadata: { rid: string } } as KiyomeGovernedArtifact;
