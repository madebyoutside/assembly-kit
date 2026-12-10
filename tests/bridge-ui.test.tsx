// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const header = vi.hoisted(() => ({
  setActionsMenu: vi.fn(),
  setBreadcrumbs: vi.fn(),
  setPrimaryCta: vi.fn(),
  setSecondaryCta: vi.fn(),
}));

vi.mock("@assembly-js/app-bridge", () => ({ AssemblyBridge: { header } }));

const { useBreadcrumbs, useIsEmbedded, usePrimaryCta } = await import("src/bridge-ui");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  vi.clearAllMocks();
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
});

const render = (node: React.ReactNode): void => {
  act(() => root.render(node));
};

describe("usePrimaryCta", () => {
  const Cta = ({ label, onClick }: { label: string; onClick: () => void }): null => {
    usePrimaryCta({ label, onClick });
    return null;
  };

  it("does not re-send an inline CTA whose label is unchanged, but calls the latest onClick", () => {
    const first = vi.fn();
    const second = vi.fn();
    render(<Cta label="Save" onClick={first} />);
    render(<Cta label="Save" onClick={second} />);

    expect(header.setPrimaryCta).toHaveBeenCalledTimes(1);
    header.setPrimaryCta.mock.calls[0]?.[0].onClick();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("re-sends when the label changes and clears on unmount", () => {
    render(<Cta label="Save" onClick={() => {}} />);
    render(<Cta label="Saving…" onClick={() => {}} />);
    expect(header.setPrimaryCta).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Saving…" }),
    );

    act(() => root.render(null));
    expect(header.setPrimaryCta).toHaveBeenLastCalledWith(null);
  });
});

describe("useBreadcrumbs", () => {
  const Crumbs = ({ onRootClick }: { onRootClick: () => void }): null => {
    useBreadcrumbs([{ label: "Tiers" }], { onRootClick });
    return null;
  };

  it("sends once for inline crumbs and wires onRootClick to the latest handler", () => {
    const first = vi.fn();
    const second = vi.fn();
    render(<Crumbs onRootClick={first} />);
    render(<Crumbs onRootClick={second} />);

    expect(header.setBreadcrumbs).toHaveBeenCalledTimes(1);
    const [items, options] = header.setBreadcrumbs.mock.calls[0] ?? [];
    expect(items).toEqual([{ label: "Tiers" }]);
    options.onRootClick();
    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });
});

describe("useIsEmbedded", () => {
  it("is false in a top-level window", () => {
    let embedded: boolean | undefined;
    const Probe = (): null => {
      embedded = useIsEmbedded();
      return null;
    };
    render(<Probe />);
    expect(embedded).toBe(false);
  });
});
