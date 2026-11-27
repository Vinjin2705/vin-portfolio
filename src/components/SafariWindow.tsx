import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Lock,
  RotateCw,
  Star,
} from "lucide-react";

export interface SafariBookmark {
  id: string;
  label: string;
  subtitle: string;
  url: string;
}

export const PROJECT_BOOKMARKS: SafariBookmark[] = [
  {
    id: "umak-csfd",
    label: "UMAK CSFD",
    subtitle: "umak-csfd.vercel.app",
    url: "https://umak-csfd.vercel.app/",
  },
  {
    id: "automata-calculator",
    label: "Automata Calculator",
    subtitle: "automata-calculator.vercel.app",
    url: "https://automata-calculator.vercel.app/",
  },
];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "https://umak-csfd.vercel.app/";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes(".")) return `https://${trimmed}`;
  return `https://www.bing.com/search?q=${encodeURIComponent(trimmed)}`;
}

interface SafariWindowProps {
  open: boolean;
  minimized: boolean;
  focused: boolean;
  initialUrl?: string;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function SafariWindow({
  open,
  minimized,
  focused,
  initialUrl,
  onFocus,
  onMinimize,
  onClose,
}: SafariWindowProps) {
  const [history, setHistory] = useState<string[]>([
    initialUrl ?? PROJECT_BOOKMARKS[0].url,
  ]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const currentUrl = history[historyIdx] ?? PROJECT_BOOKMARKS[0].url;
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 780 : false,
  );

  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth <= 780);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (initialUrl && initialUrl !== currentUrl) {
      navigateTo(initialUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const navigateTo = (rawUrl: string) => {
    const nextUrl = normalizeUrl(rawUrl);
    setHistory((prev) => [...prev.slice(0, historyIdx + 1), nextUrl]);
    setHistoryIdx((idx) => idx + 1);
    setUrlInput(nextUrl);
    setLoading(true);
  };

  const handleBack = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setUrlInput(history[nextIdx]);
    setLoading(true);
  };

  const handleForward = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setUrlInput(history[nextIdx]);
    setLoading(true);
  };

  const handleReload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(urlInput);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) {
      e.preventDefault();
    }
  };

  const handleStartDrag = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, input, a") || isMaximized || isNarrow) {
      return;
    }
    onFocus();

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    setIsDragging(true);

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setOffset({
        x: dragRef.current.baseX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.baseY + (ev.clientY - dragRef.current.startY),
      });
    };

    const onUp = () => {
      dragRef.current = null;
      setIsDragging(false);
      window.removeEventListener("pointermove", onMove);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
  };

  if (!open) return null;

  const activeX = isNarrow ? 0 : offset.x;
  const activeY = isNarrow ? 0 : offset.y;

  return (
    <div
      role="dialog"
      aria-label="Safari"
      onPointerDown={onFocus}
      style={{
        translate: isMaximized
          ? minimized
            ? "0px calc(44dvh)"
            : "0px 0px"
          : minimized
            ? "-50% calc(44dvh)"
            : `calc(-50% + ${activeX}px) calc(-50% + ${activeY}px)`,
        transform: minimized
          ? "perspective(900px) rotateX(18deg) scaleX(0.06) scaleY(0.14)"
          : undefined,
      }}
      className={`liquid-glass fixed flex origin-bottom flex-col overflow-hidden text-white shadow-[0_30px_80px_rgba(0,0,0,0.65)] ${
        isDragging
          ? "transition-none"
          : "transition-[transform,translate,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      } ${focused ? "z-30" : "z-20"} ${
        isMaximized
          ? "inset-3 bottom-20 top-10 rounded-[20px]"
          : "left-1/2 top-1/2 h-[min(590px,calc(100dvh-116px))] w-[min(880px,calc(100vw-24px))] rounded-[22px]"
      } ${
        minimized ? "pointer-events-none opacity-0" : "scale-100 opacity-100"
      }`}
    >
      {/* Safari Toolbar */}
      <div
        onPointerDown={handleStartDrag}
        title="Drag Safari window"
        className="flex h-12 shrink-0 cursor-grab select-none items-center gap-3 border-b border-white/12 bg-black/35 px-3.5 active:cursor-grabbing"
      >
        <div className="group flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safari"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#ff5f57] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            &times;
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize Safari"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#febc2e] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            &minus;
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMaximized((v) => !v);
              setOffset({ x: 0, y: 0 });
            }}
            aria-label="Toggle full Safari"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#28c840] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            +
          </button>
        </div>

        {/* Back / Forward */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={handleBack}
            disabled={historyIdx <= 0}
            aria-label="Back"
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={historyIdx >= history.length - 1}
            aria-label="Forward"
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-white/80 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Address Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/14 bg-white/10 px-3 py-1.5 focus-within:border-white/35"
        >
          <Lock className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
          <label htmlFor="safari-url-input" className="sr-only">
            Website address
          </label>
          <input
            id="safari-url-input"
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter project URL..."
            className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload page"
            title="Reload"
            className="cursor-pointer rounded-full p-0.5 text-white/60 hover:text-white"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${loading ? "motion-safe:animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </form>

        {/* Open in Real Browser Tab */}
        <a
          href={currentUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Open in new tab"
          title="Open in new browser tab"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white/85 hover:bg-white/20 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Open</span>
        </a>
      </div>

      {/* Favorites / Project Shortcuts Strip */}
      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-white/10 bg-black/20 px-3.5 py-1.5">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-white/50">
          <Star className="h-3 w-3 text-amber-300" aria-hidden="true" />
          <span>Projects</span>
        </span>
        {PROJECT_BOOKMARKS.map((bm) => {
          const active = currentUrl.replace(/\/$/, "") === bm.url.replace(/\/$/, "");
          return (
            <button
              key={bm.id}
              type="button"
              onClick={() => navigateTo(bm.url)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? "bg-[#0a84ff] text-white shadow-sm"
                  : "bg-white/10 text-white/80 hover:bg-white/18 hover:text-white"
              }`}
            >
              <Globe className="h-3 w-3" aria-hidden="true" />
              <span>{bm.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Website Viewport */}
      <div className="relative flex-1 bg-white">
        <iframe
          key={`${currentUrl}-${reloadKey}`}
          src={currentUrl}
          title="Safari Viewport"
          onLoad={() => setLoading(false)}
          className="h-full w-full border-0"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>
    </div>
  );
}
