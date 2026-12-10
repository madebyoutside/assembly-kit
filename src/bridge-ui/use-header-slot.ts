import { useEffect, useRef } from "react";

/** Re-sends a header slot only when its visible content changes; `JSON.stringify` skips the handlers. */
export const useHeaderSlot = <T>({
  value,
  apply,
  clear,
}: {
  value: T | null;
  apply: (latest: { readonly current: T }) => void;
  clear: () => void;
}): void => {
  const latest = useRef(value);
  const clearRef = useRef(clear);

  useEffect(() => {
    latest.current = value;
    clearRef.current = clear;
  });

  const key = value === null ? null : JSON.stringify(value);

  useEffect(() => {
    if (key === null) {
      clearRef.current();
      return;
    }
    apply(latest as { readonly current: T });
    return () => clearRef.current();
  }, [key]);

  useEffect(() => {
    const handleUnload = (): void => clearRef.current();
    addEventListener("beforeunload", handleUnload);
    return () => removeEventListener("beforeunload", handleUnload);
  }, []);
};
