import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Disc3,
  FileText,
  Github,
  Linkedin,
  Loader2,
  Moon,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Timer,
  X,
} from "lucide-react";
import { DynamicIsland, DynamicIslandView } from "@/components/motion/dynamic-island";
import { useDynamicIsland } from "@/context/DynamicIslandContext";

interface PortfolioDynamicIslandProps {
  visible: boolean;
  themeMode?: "dark" | "light";
  onToggleTheme?: () => void;
  onOpenSpotify?: () => void;
  onOpenPhotoBooth?: () => void;
}

export function PortfolioDynamicIsland({
  visible,
  themeMode = "dark",
  onToggleTheme,
  onOpenSpotify,
  onOpenPhotoBooth,
}: PortfolioDynamicIslandProps) {
  const { state, payload, trigger, collapse } = useDynamicIsland();
  const [copied, setCopied] = useState(false);
  const [islandTab, setIslandTab] = useState<"contact" | "widgets">("contact");
  const [timerSec, setTimerSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [manilaTime, setManilaTime] = useState("");
  const [scrubPct, setScrubPct] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);

  const activeView = state === "idle" ? null : state;

  useEffect(() => {
    const update = () => {
      setManilaTime(
        new Date().toLocaleTimeString("en-US", {
          timeZone: "Asia/Manila",
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          trigger("success", {
            title: "Focus timer complete",
            subtitle: "Take a quick breather",
            autoCollapseMs: 4000,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec, trigger]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Dismiss expanded Contact Card or Expanded Media on Escape / outside click
  useEffect(() => {
    if (state !== "contact" && state !== "media-expanded") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (state === "media-expanded") {
          trigger("media", { ...payload, autoCollapseMs: 0 });
        } else {
          collapse();
        }
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (state === "media-expanded") {
          trigger("media", { ...payload, autoCollapseMs: 0 });
        } else {
          collapse();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [state, payload, trigger, collapse]);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText("blancocarlvincent@gmail.com").catch(() => {});
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-1.5 z-50 flex justify-center px-3"
      aria-label="Dynamic Island"
    >
      <div ref={containerRef} className="pointer-events-auto max-w-full">
        <DynamicIsland
          view={activeView}
          className={`text-white backdrop-blur-2xl ring-1 ring-white/15 shadow-[0_18px_46px_rgba(0,0,0,0.65)] ${
            state === "media" || state === "media-expanded" ? "bg-black" : "bg-[#090b10]/94"
          }`}
          compact={
            <button
              type="button"
              id="dynamic-island-idle"
              onClick={() => trigger("contact")}
              aria-label="Open Dynamic Island hub"
              title="Click for Contact & WinIsland Widgets"
              className="group flex h-[30px] min-w-[116px] cursor-pointer items-center justify-between gap-2.5 rounded-full px-3 focus-visible:outline-2 focus-visible:outline-white"
            >
              <img
                src="/capybara-logo.png"
                alt=""
                className="h-3.5 w-3.5 object-contain opacity-90 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
              />
              {timerSec > 0 ? (
                <span className="text-[11px] font-semibold tabular-nums text-amber-300">
                  {Math.floor(timerSec / 60)}:{(timerSec % 60).toString().padStart(2, "0")}
                </span>
              ) : null}
              <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]" />
              </span>
            </button>
          }
        >
          {/* Active Project while scrolling */}
          <DynamicIslandView id="project" className="px-3.5 py-2">
            <div className="flex w-max items-center gap-3 whitespace-nowrap">
              <button
                type="button"
                onClick={() => trigger("contact")}
                aria-label="Open quick contact card"
                className="flex cursor-pointer items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1 text-left hover:opacity-85 transition"
              >
                <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                <span className="text-xs font-semibold tracking-tight text-white">
                  {payload.projectName ?? payload.title ?? "Featured Project"}
                </span>
              </button>

              {payload.onDemo ? (
                <button
                  type="button"
                  onClick={payload.onDemo}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-black transition hover:bg-white/90 active:scale-95"
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : (
                <a
                  href={payload.demoUrl ?? "#work"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-black transition hover:bg-white/90 active:scale-95"
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </DynamicIslandView>

          {/* Expanded Contact & WinIsland Widgets Hub */}
          <DynamicIslandView id="contact" className="px-4 py-3.5">
            <div className="flex w-[292px] max-w-[calc(100vw-40px)] flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setIslandTab("contact")}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition ${
                      islandTab === "contact"
                        ? "bg-white text-black"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    Contact
                  </button>
                  <button
                    type="button"
                    onClick={() => setIslandTab("widgets")}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition ${
                      islandTab === "widgets"
                        ? "bg-white text-black"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    Widgets
                  </button>
                </div>
                <button
                  type="button"
                  onClick={collapse}
                  aria-label="Close Dynamic Island hub"
                  className="cursor-pointer rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white transition"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {islandTab === "contact" ? (
                <>
                  <div className="flex items-center gap-2">
                    <img
                      src="/capybara-logo.png"
                      alt=""
                      className="h-5 w-5 object-contain"
                    />
                    <div className="text-left leading-tight">
                      <div className="text-xs font-semibold text-white">Vin</div>
                      <div className="text-[10.5px] text-white/55">
                        blancocarlvincent@gmail.com &middot; Manila {manilaTime}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        copied
                          ? "bg-emerald-500 text-black"
                          : "bg-white text-black hover:bg-white/90"
                      }`}
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Email</span>
                        </>
                      )}
                    </button>

                    <a
                      href="https://github.com/Vinjin2705"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                      title="GitHub"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/85 ring-1 ring-white/12 transition hover:bg-white/20 hover:text-white"
                    >
                      <Github className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href="https://linkedin.com"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                      title="LinkedIn"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/85 ring-1 ring-white/12 transition hover:bg-white/20 hover:text-white"
                    >
                      <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href="#resume"
                      onClick={(e) => {
                        e.preventDefault();
                        trigger("success", {
                          title: "Resume ready",
                          subtitle: "Vin_Resume_2026.pdf",
                          autoCollapseMs: 3000,
                        });
                      }}
                      aria-label="Resume"
                      title="Resume"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/85 ring-1 ring-white/12 transition hover:bg-white/20 hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {/* Focus Timer Widget */}
                  <div className="flex items-center justify-between rounded-2xl bg-white/8 px-3 py-2 ring-1 ring-white/10">
                    <div className="flex items-center gap-2">
                      <Timer className="h-4 w-4 text-amber-300" aria-hidden="true" />
                      <div className="text-left leading-tight">
                        <div className="text-[11px] font-medium text-white/60">Focus Timer</div>
                        <div className="text-sm font-semibold tabular-nums text-white">
                          {Math.floor(timerSec / 60)}:{(timerSec % 60).toString().padStart(2, "0")}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {timerSec === 0 ? (
                        [5, 15, 25].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setTimerSec(mins * 60);
                              setTimerRunning(true);
                            }}
                            className="cursor-pointer rounded-full bg-white/12 px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-white/22"
                          >
                            {mins}m
                          </button>
                        ))
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setTimerRunning((r) => !r)}
                            aria-label={timerRunning ? "Pause timer" : "Resume timer"}
                            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white text-black"
                          >
                            {timerRunning ? (
                              <Pause className="h-3 w-3 fill-current" />
                            ) : (
                              <Play className="h-3 w-3 fill-current ml-0.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTimerRunning(false);
                              setTimerSec(0);
                            }}
                            aria-label="Reset timer"
                            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white/12 text-white/80 hover:bg-white/20"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick OS Launchers */}
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        collapse();
                        onOpenSpotify?.();
                      }}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-white/90 hover:bg-white/18 transition"
                    >
                      <Music2 className="h-3.5 w-3.5 text-[#1ed760]" aria-hidden="true" />
                      <span>Spotify</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        collapse();
                        onOpenPhotoBooth?.();
                      }}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-white/90 hover:bg-white/18 transition"
                    >
                      <Camera className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                      <span>Booth</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleTheme?.()}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-white/90 hover:bg-white/18 transition"
                    >
                      {themeMode === "dark" ? (
                        <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      ) : (
                        <Moon className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      )}
                      <span>{themeMode === "dark" ? "Light" : "Dark"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </DynamicIslandView>

          <DynamicIslandView id="loading" className="px-4 py-2.5">
            <div className="flex w-max items-center gap-3 whitespace-nowrap">
              <Loader2
                className="h-4 w-4 animate-spin text-amber-300 shrink-0"
                aria-hidden="true"
              />
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-white">
                  {payload.title ?? "Working..."}
                </div>
                {payload.subtitle ? (
                  <div className="text-[11px] text-white/60">
                    {payload.subtitle}
                  </div>
                ) : null}
              </div>
            </div>
          </DynamicIslandView>

          <DynamicIslandView id="success" className="px-4 py-2.5">
            <div className="flex w-max items-center gap-3 whitespace-nowrap">
              <CheckCircle2
                className="h-4 w-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-white">
                  {payload.title ?? "Done"}
                </div>
                {payload.subtitle ? (
                  <div className="text-[11px] text-white/60">
                    {payload.subtitle}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={collapse}
                aria-label="Dismiss notification"
                className="ml-1 cursor-pointer rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </DynamicIslandView>

          {/* Compact iOS-style Live Activity Media Pill (click to expand) */}
          <DynamicIslandView id="media" className="px-2.5 py-1.5">
            <button
              type="button"
              id="dynamic-island-media-pill"
              onClick={() => trigger("media-expanded", { ...payload, autoCollapseMs: 0 })}
              aria-label="Expand Now Playing"
              className="flex w-[228px] max-w-[calc(100vw-40px)] cursor-pointer items-center justify-between gap-2.5 rounded-full text-left transition hover:opacity-95"
            >
              <div className="flex min-w-0 items-center gap-2">
                {payload.artworkUrl ? (
                  <img
                    src={payload.artworkUrl}
                    alt=""
                    className="h-6 w-6 shrink-0 rounded-[6px] object-cover ring-1 ring-white/15"
                  />
                ) : (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-white/10 ring-1 ring-white/15">
                    <Disc3
                      className={`h-3.5 w-3.5 text-white/80 ${
                        payload.isPlaying ? "motion-safe:animate-spin" : ""
                      }`}
                      style={payload.isPlaying ? { animationDuration: "3.2s" } : undefined}
                      aria-hidden="true"
                    />
                  </div>
                )}
                <span className="truncate text-[11.5px] font-medium text-white/90">
                  {payload.title ?? "Now Playing"}
                </span>
              </div>

              {/* 6-bar rounded audio waveform */}
              <div className="flex h-4 shrink-0 items-center gap-[2.5px] pr-1" aria-hidden="true">
                {[10, 6, 15, 11, 13, 7].map((h, i) => (
                  <span
                    key={i}
                    style={{
                      height: `${h}px`,
                      animationDelay: `${i * 110}ms`,
                    }}
                    className={`w-[2.5px] rounded-full bg-white/75 ${
                      payload.isPlaying !== false ? "motion-safe:animate-pulse" : "opacity-40"
                    }`}
                  />
                ))}
              </div>
            </button>
          </DynamicIslandView>

          {/* Expanded Apple Now Playing Card */}
          <DynamicIslandView id="media-expanded" className="p-4">
            <div className="flex w-[316px] max-w-[calc(100vw-36px)] flex-col gap-3.5">
              {/* Top Row: Album Art + Song Title / Subtitle + 6-Bar Waveform */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => trigger("media", { ...payload, autoCollapseMs: 0 })}
                  aria-label="Collapse Now Playing"
                  className="shrink-0 cursor-pointer transition hover:opacity-90"
                >
                  {payload.artworkUrl ? (
                    <img
                      src={payload.artworkUrl}
                      alt=""
                      className="h-12 w-12 rounded-[10px] object-cover ring-1 ring-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-white/10 ring-1 ring-white/15">
                      <Disc3 className="h-6 w-6 text-white/80" aria-hidden="true" />
                    </div>
                  )}
                </button>

                <div className="min-w-0 flex-1 text-left leading-snug">
                  <div className="truncate text-[14px] font-semibold tracking-tight text-white">
                    {payload.title ?? "Now Playing"}
                  </div>
                  <div className="truncate text-[13px] text-white/55">
                    {payload.subtitle ?? "Spotify"}
                  </div>
                </div>

                <div className="flex h-4 shrink-0 items-center gap-[2px]" aria-hidden="true">
                  {[8, 12, 6, 15, 10, 7].map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${h}px`,
                        animationDelay: `${i * 95}ms`,
                      }}
                      className={`w-[2px] rounded-full bg-white/55 ${
                        payload.isPlaying !== false ? "motion-safe:animate-pulse" : "opacity-40"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Middle Row: Clickable & Draggable Progress Scrubber */}
              {(() => {
                const dur = payload.durationMs ?? 0;
                const rawPos = payload.positionMs ?? 0;
                const livePct = dur > 0 ? Math.min(100, Math.max(0, (rawPos / dur) * 100)) : 0;
                const pct = scrubPct ?? livePct;
                const pos = scrubPct !== null ? Math.round((scrubPct / 100) * dur) : rawPos;
                const rem = Math.max(0, dur - pos);
                const fmt = (ms: number) => {
                  const s = Math.floor(ms / 1000);
                  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
                };

                const computeRatio = (clientX: number) => {
                  const el = scrubberRef.current;
                  if (!el) return 0;
                  const rect = el.getBoundingClientRect();
                  if (rect.width <= 0) return 0;
                  return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
                };

                const handleScrubStart = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (dur <= 0 || !payload.onSeekTo) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setScrubPct(computeRatio(e.clientX) * 100);
                };

                const handleScrubMove = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (scrubPct === null) return;
                  setScrubPct(computeRatio(e.clientX) * 100);
                };

                const handleScrubEnd = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (scrubPct === null) return;
                  const ratio = computeRatio(e.clientX);
                  setScrubPct(null);
                  payload.onSeekTo?.(Math.floor((ratio * dur) / 1000));
                };

                return (
                  <div className="flex items-center gap-2.5 text-[11px] font-medium tabular-nums text-white/45">
                    <span className="w-8 text-left">{fmt(pos)}</span>
                    <div
                      ref={scrubberRef}
                      role="slider"
                      tabIndex={0}
                      aria-label="Song progress"
                      aria-valuemin={0}
                      aria-valuemax={Math.floor(dur / 1000)}
                      aria-valuenow={Math.floor(pos / 1000)}
                      onPointerDown={handleScrubStart}
                      onPointerMove={handleScrubMove}
                      onPointerUp={handleScrubEnd}
                      onPointerCancel={() => setScrubPct(null)}
                      onKeyDown={(e) => {
                        if (dur <= 0 || !payload.onSeekTo) return;
                        const curSec = Math.floor(rawPos / 1000);
                        if (e.key === "ArrowRight") {
                          e.preventDefault();
                          payload.onSeekTo(Math.min(Math.floor(dur / 1000), curSec + 5));
                        } else if (e.key === "ArrowLeft") {
                          e.preventDefault();
                          payload.onSeekTo(Math.max(0, curSec - 5));
                        }
                      }}
                      className="group relative flex h-4 flex-1 cursor-pointer touch-none items-center"
                    >
                      <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-white/80 transition-[width] duration-75"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span
                        aria-hidden="true"
                        style={{ left: `${pct}%` }}
                        className={`pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.6)] transition-transform ${
                          scrubPct !== null ? "scale-110" : "scale-75 group-hover:scale-100"
                        }`}
                      />
                    </div>
                    <span className="w-9 text-right">{dur > 0 ? `-${fmt(rem)}` : "-0:00"}</span>
                  </div>
                );
              })()}

              {/* Bottom Row: Previous Track, Play/Pause, Next Track + Open Spotify */}
              <div className="relative flex items-center justify-center gap-7 pt-0.5">
                <button
                  type="button"
                  onClick={() => payload.onPrevTrack?.()}
                  aria-label="Previous song"
                  className="cursor-pointer p-1 text-white transition hover:opacity-75 active:scale-90"
                >
                  <SkipBack className="h-6 w-6 fill-current" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => payload.onTogglePlay?.()}
                  aria-label={payload.isPlaying ? "Pause" : "Play"}
                  className="cursor-pointer p-1 text-white transition hover:opacity-80 active:scale-90"
                >
                  {payload.isPlaying ? (
                    <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-7 w-7 fill-current" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => payload.onNextTrack?.()}
                  aria-label="Next song"
                  className="cursor-pointer p-1 text-white transition hover:opacity-75 active:scale-90"
                >
                  <SkipForward className="h-6 w-6 fill-current" aria-hidden="true" />
                </button>

                {payload.onOpenMedia ? (
                  <button
                    type="button"
                    onClick={() => payload.onOpenMedia?.()}
                    aria-label="Open Spotify window"
                    title="Open Spotify window"
                    className="absolute right-0 cursor-pointer p-1 text-white/55 transition hover:text-white active:scale-90"
                  >
                    <Radio className="h-5 w-5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </DynamicIslandView>

          <DynamicIslandView id="action" className="px-4 py-2.5">
            <div className="flex w-max items-center gap-3 whitespace-nowrap">
              <Sparkles
                className="h-4 w-4 text-violet-300 shrink-0"
                aria-hidden="true"
              />
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-white">
                  {payload.title ?? "Activity"}
                </div>
                {payload.subtitle ? (
                  <div className="text-[11px] text-white/60">
                    {payload.subtitle}
                  </div>
                ) : null}
              </div>
              {payload.actionLabel && payload.onAction ? (
                <button
                  type="button"
                  onClick={() => payload.onAction?.()}
                  className="ml-1 cursor-pointer rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-white/90 active:scale-95 transition"
                >
                  {payload.actionLabel}
                </button>
              ) : null}
              <button
                type="button"
                onClick={collapse}
                aria-label="Close action"
                className="cursor-pointer rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </DynamicIslandView>
        </DynamicIsland>
      </div>
    </div>
  );
}
