import { AssemblyBridge } from "@assembly-js/app-bridge";
import type { BreadcrumbItem } from "@assembly-js/app-bridge";

import { useHeaderSlot } from "./use-header-slot";

/**
 * Sets the breadcrumb trail in the Assembly dashboard header and clears it on
 * unmount or page unload.
 *
 * Safe to pass inline arrays and handlers: the header is only updated when the
 * labels, which crumbs are clickable, or whether the root crumb is clickable
 * change. Clicks always call the latest handlers.
 *
 * @param items - Breadcrumb items. Items with an `onClick` render as links.
 * @param options.onRootClick - Makes the app-name root crumb the host prepends clickable.
 */
export const useBreadcrumbs = (
  items: BreadcrumbItem[],
  { onRootClick }: { onRootClick?: () => void } = {},
): void => {
  useHeaderSlot({
    value: {
      crumbs: items.map((item) => ({ ...item, clickable: item.onClick !== undefined })),
      onRootClick,
      rootClickable: onRootClick !== undefined,
    },
    apply: (latest) =>
      AssemblyBridge.header.setBreadcrumbs(
        latest.current.crumbs.map(({ label, clickable }, index) => ({
          label,
          ...(clickable ? { onClick: () => latest.current.crumbs[index]?.onClick?.() } : {}),
        })),
        latest.current.rootClickable ? { onRootClick: () => latest.current.onRootClick?.() } : {},
      ),
    clear: () => AssemblyBridge.header.setBreadcrumbs([]),
  });
};
