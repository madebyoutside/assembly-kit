import { AssemblyBridge } from "@assembly-js/app-bridge";
import type { CtaConfig } from "@assembly-js/app-bridge";

import { useHeaderSlot } from "./use-header-slot";

/**
 * Registers a primary CTA button in the Assembly dashboard header and clears
 * it on unmount or page unload.
 *
 * Safe to pass an inline object: the header is only updated when `label` or
 * `icon` change, and clicks always call the latest `onClick`.
 *
 * @param cta - Label, icon, and click handler for the primary CTA.
 * @param show - Whether the CTA is visible. Defaults to true.
 */
export const usePrimaryCta = (cta: CtaConfig, show = true): void => {
  useHeaderSlot({
    value: show ? cta : null,
    apply: (latest) =>
      AssemblyBridge.header.setPrimaryCta({
        ...latest.current,
        onClick: () => latest.current.onClick(),
      }),
    clear: () => AssemblyBridge.header.setPrimaryCta(null),
  });
};
