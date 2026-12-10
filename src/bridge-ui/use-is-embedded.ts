import { useSyncExternalStore } from "react";

const subscribe = (): (() => void) => () => {};

const isEmbedded = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    // Reading a cross-origin `window.top` throws, which only happens inside a frame.
    return true;
  }
};

/**
 * Whether the app is running inside an iframe (e.g. the Assembly dashboard),
 * so pages can hide chrome the host header already shows.
 *
 * Returns `false` during server rendering and hydration, then the real value.
 */
export const useIsEmbedded = (): boolean =>
  useSyncExternalStore(subscribe, isEmbedded, () => false);
