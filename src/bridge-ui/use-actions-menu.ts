import { AssemblyBridge } from "@assembly-js/app-bridge";
import type { ActionMenuItem } from "@assembly-js/app-bridge";

import { useHeaderSlot } from "./use-header-slot";

/**
 * Registers an actions menu in the Assembly dashboard header and clears it on
 * unmount or page unload.
 *
 * Safe to pass an inline array: the header is only updated when an item's
 * label, icon or color change, and clicks always call the latest `onClick`.
 *
 * @param items - Array of menu items with labels, icons, and click handlers.
 * @param show - Whether the menu is visible. Defaults to true.
 */
export const useActionsMenu = (items: ActionMenuItem[], show = true): void => {
  useHeaderSlot({
    value: show ? items : null,
    apply: (latest) =>
      AssemblyBridge.header.setActionsMenu(
        latest.current.map((item, index) => ({
          ...item,
          onClick: () => latest.current[index]?.onClick(),
        })),
      ),
    clear: () => AssemblyBridge.header.setActionsMenu([]),
  });
};
