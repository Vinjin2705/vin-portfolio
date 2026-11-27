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
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onSeekTo?: (targetSec: number) => void;
  onOpenMedia?: () => void;
  /** Auto-collapse delay in ms. Defaults to 3500ms for `success`, disabled for `idle`/`loading`/`project`/`contact`. */
  autoCollapseMs?: number;
}

interface DynamicIslandContextValue {
  state: DynamicIslandState;
  payload: DynamicIslandPayload;
  trigger: (nextState: DynamicIslandState, nextPayload?: DynamicIslandPayload) => void;
  setBackgroundMedia: (mediaPayload: DynamicIslandPayload | null) => void;
  collapse: () => void;
}

const DynamicIslandContext = createContext<DynamicIslandContextValue | null>(null);

export function DynamicIslandProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DynamicIslandState>("idle");
  const [payload, setPayload] = useState<DynamicIslandPayload>({});
  const stateRef = useRef<DynamicIslandState>("idle");
  stateRef.current = state;
  const bgMediaRef = useRef<DynamicIslandPayload | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const restoreMediaOrIdle = useCallback(() => {
    if (bgMediaRef.current) {
      setState("media");
      setPayload(bgMediaRef.current);
    } else {
      setState("idle");
      setPayload({});
    }
  }, []);

  const collapse = useCallback(() => {
    clearTimer();
    if (stateRef.current === "media" || stateRef.current === "media-expanded") {
      bgMediaRef.current = null;
      setState("idle");
      setPayload({});
      return;
    }
    restoreMediaOrIdle();
  }, [clearTimer, restoreMediaOrIdle]);

  const setBackgroundMedia = useCallback(
    (mediaPayload: DynamicIslandPayload | null) => {
      bgMediaRef.current = mediaPayload;
      const cur = stateRef.current;
      if (cur === "idle" || cur === "media" || cur === "media-expanded") {
        clearTimer();
        if (mediaPayload) {
          setState(cur === "media-expanded" ? "media-expanded" : "media");
          setPayload(mediaPayload);
        } else {
          setState("idle");
          setPayload({});
        }
      }
    },
    [clearTimer],
  );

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
          timerRef.current = null;
          restoreMediaOrIdle();
        }, delay);
      }
    },
    [clearTimer, restoreMediaOrIdle],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo(
    () => ({ state, payload, trigger, setBackgroundMedia, collapse }),
    [state, payload, trigger, setBackgroundMedia, collapse],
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
