import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type DynamicIslandState =
  | "idle"
  | "project"
  | "contact"
  | "loading"
  | "success"
  | "media"
  | "media-expanded"
  | "action";

export interface DynamicIslandPayload {
  title?: string;
  subtitle?: string;
  artworkUrl?: string;
  positionMs?: number;
  durationMs?: number;
  projectName?: string;
  demoUrl?: string;
  onDemo?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onSeekBy?: (deltaSec: number) => void;
  onOpenMedia?: () => void;
  /** Auto-collapse delay in ms. Defaults to 3500ms for `success`, disabled for `idle`/`loading`/`project`/`contact`. */
  autoCollapseMs?: number;
}

interface DynamicIslandContextValue {
  state: DynamicIslandState;
  payload: DynamicIslandPayload;
  trigger: (nextState: DynamicIslandState, nextPayload?: DynamicIslandPayload) => void;
  collapse: () => void;
}

const DynamicIslandContext = createContext<DynamicIslandContextValue | null>(null);

export function DynamicIslandProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DynamicIslandState>("idle");
  const [payload, setPayload] = useState<DynamicIslandPayload>({});
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const collapse = useCallback(() => {
    clearTimer();
    setState("idle");
    setPayload({});
  }, [clearTimer]);

  const trigger = useCallback(
    (nextState: DynamicIslandState, nextPayload: DynamicIslandPayload = {}) => {
      clearTimer();
      setState(nextState);
      setPayload(nextPayload);

      const defaultCollapse =
        nextState === "success" ? 3500 : nextState === "media" ? 4500 : undefined;
      const delay = nextPayload.autoCollapseMs ?? defaultCollapse;

      if (nextState !== "idle" && delay && delay > 0) {
        timerRef.current = window.setTimeout(() => {
          setState("idle");
          setPayload({});
          timerRef.current = null;
        }, delay);
      }
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo(
    () => ({ state, payload, trigger, collapse }),
    [state, payload, trigger, collapse],
  );

  return (
    <DynamicIslandContext.Provider value={value}>
      {children}
    </DynamicIslandContext.Provider>
  );
}

export function useDynamicIsland() {
  const ctx = useContext(DynamicIslandContext);
  if (!ctx) {
    throw new Error("useDynamicIsland must be used inside <DynamicIslandProvider>");
  }
  return ctx;
}
