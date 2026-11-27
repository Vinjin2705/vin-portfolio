import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Download,
  Grid2x2,
  Square,
  Timer,
  Trash2,
  VideoOff,
} from "lucide-react";
import { useDynamicIsland } from "@/context/DynamicIslandContext";
import {
  playPhotoBoothShutter,
  playPhotoBoothTick,
} from "@/utils/cameraSound";

interface PhotoEffect {
  id: string;
  label: string;
  filter: string;
}

const EFFECTS: PhotoEffect[] = [
  { id: "normal", label: "Normal", filter: "none" },
  { id: "sepia", label: "Sepia", filter: "sepia(0.88) contrast(1.06)" },
  { id: "noir", label: "B&W Noir", filter: "grayscale(1) contrast(1.25)" },
  { id: "warm", label: "Golden", filter: "saturate(1.35) sepia(0.22) brightness(1.04)" },
  { id: "thermal", label: "Thermal", filter: "hue-rotate(195deg) saturate(2.3) contrast(1.15)" },
  { id: "xray", label: "X-Ray", filter: "invert(0.92) grayscale(0.4) contrast(1.2)" },
  { id: "pop", label: "Pop Art", filter: "saturate(2.5) contrast(1.35)" },
  { id: "cyber", label: "Neon", filter: "hue-rotate(-45deg) saturate(1.8) contrast(1.12)" },
  { id: "dream", label: "Glow", filter: "brightness(1.08) contrast(0.94) saturate(1.2)" },
];

const TIMER_OPTIONS = [0, 3, 5, 10] as const;
type TimerSeconds = (typeof TIMER_OPTIONS)[number];

interface CapturedPhoto {
  id: string;
  url: string;
  effect: string;
  isFourUp: boolean;
}

interface PhotoBoothWindowProps {
  open: boolean;
  minimized: boolean;
  focused: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  reducedMotion: boolean;
}

export function PhotoBoothWindow({
  open,
  minimized,
  focused,
  onFocus,
  onMinimize,
  onClose,
  reducedMotion,
}: PhotoBoothWindowProps) {
  const { trigger } = useDynamicIsland();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  const [offset, setOffset] = useState({ x: 24, y: -12 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [burstMode, setBurstMode] = useState<"single" | "four">("single");
  const [timerSec, setTimerSec] = useState<TimerSeconds>(3);
  const [effectsOpen, setEffectsOpen] = useState(false);
  const [activeEffect, setActiveEffect] = useState<PhotoEffect>(EFFECTS[0]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [burstProgress, setBurstProgress] = useState<string[]>([]);
  const [flashing, setFlashing] = useState(false);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) ?? null;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => { });
      }
      setCameraReady(true);
    } catch {
      setCameraError("Camera access blocked or not connected. Studio preview mode active.");
      setCameraReady(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopCamera();
      setCountdown(null);
      setEffectsOpen(false);
      setBurstProgress([]);
    }
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const handleStartDrag = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || isMaximized) return;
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
      const maxX = Math.max(80, window.innerWidth * 0.45);
      const maxY = Math.max(80, window.innerHeight * 0.38);
      setOffset({
        x: Math.min(maxX, Math.max(-maxX, dragRef.current.baseX + (ev.clientX - dragRef.current.startX))),
        y: Math.min(maxY, Math.max(-maxY, dragRef.current.baseY + (ev.clientY - dragRef.current.startY))),
      });
    };

    const onUp = () => {
      dragRef.current = null;
      setIsDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  };

  /** Captures one raw 4:3 frame onto an offscreen canvas with the active effect baked in. */
  const captureRawCanvas = useCallback(
    (shotLabel?: string): HTMLCanvasElement => {
      const canvas = document.createElement("canvas");
      const width = 960;
      const height = 720;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;

      ctx.save();
      ctx.filter = activeEffect.filter;

      const video = videoRef.current;
      if (cameraReady && video && video.videoWidth > 0) {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        const vRatio = video.videoWidth / video.videoHeight;
        const cRatio = width / height;
        let sx = 0,
          sy = 0,
          sw = video.videoWidth,
          sh = video.videoHeight;
        if (vRatio > cRatio) {
          sw = video.videoHeight * cRatio;
          sx = (video.videoWidth - sw) / 2;
        } else {
          sh = video.videoWidth / cRatio;
          sy = (video.videoHeight - sh) / 2;
        }
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
      } else {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, "#1c2234");
        grad.addColorStop(0.55, "#2b2338");
        grad.addColorStop(1, "#4c3228");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "600 28px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          shotLabel ? `Photo Booth · ${shotLabel}` : "Photo Booth Snapshot",
          width / 2,
          height / 2 + 6,
        );
        ctx.font = "400 16px Inter, sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillText(`Effect: ${activeEffect.label}`, width / 2, height / 2 + 38);
      }
      ctx.restore();
      return canvas;
    },
    [activeEffect, cameraReady],
  );

  /** Composites 4 captured frames into a single Mac Photo Booth 2x2 collage PNG. */
  const composeFourUpCollage = (frames: HTMLCanvasElement[]): string => {
    const out = document.createElement("canvas");
    const cellW = 480;
    const cellH = 360;
    const gap = 14;
    const pad = 16;
    out.width = pad * 2 + cellW * 2 + gap;
    out.height = pad * 2 + cellH * 2 + gap;
    const ctx = out.getContext("2d")!;

    ctx.fillStyle = "#f4f4f6";
    ctx.fillRect(0, 0, out.width, out.height);

    const coords = [
      [pad, pad],
      [pad + cellW + gap, pad],
      [pad, pad + cellH + gap],
      [pad + cellW + gap, pad + cellH + gap],
    ];
    frames.forEach((frame, idx) => {
      const [x, y] = coords[idx];
      ctx.drawImage(frame, x, y, cellW, cellH);
    });

    return out.toDataURL("image/png");
  };

  const triggerFlash = useCallback(() => {
    playPhotoBoothShutter(reducedMotion);
    if (!reducedMotion) {
      setFlashing(true);
      window.setTimeout(() => setFlashing(false), 300);
    }
  }, [reducedMotion]);

  const runCountdown = async (seconds: number) => {
    if (seconds <= 0) return;
    for (let n = seconds; n >= 1; n--) {
      setCountdown(n);
      playPhotoBoothTick(reducedMotion);
      await new Promise((r) => window.setTimeout(r, reducedMotion ? 100 : 650));
    }
    setCountdown(null);
  };

  const handleShutterClick = async () => {
    if (countdown !== null || burstProgress.length > 0) return;
    setSelectedPhotoId(null);
    setEffectsOpen(false);

    if (burstMode === "single") {
      await runCountdown(timerSec);
      triggerFlash();
      const raw = captureRawCanvas();
      const shot: CapturedPhoto = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: raw.toDataURL("image/png"),
        effect: activeEffect.label,
        isFourUp: false,
      };
      setPhotos((prev) => [shot, ...prev]);
      trigger("success", {
        title: "Photo captured",
        subtitle: `Photo Booth · ${activeEffect.label}`,
        autoCollapseMs: 3000,
      });
    } else {
      const frames: HTMLCanvasElement[] = [];
      const previews: string[] = [];
      await runCountdown(timerSec);
      for (let i = 0; i < 4; i++) {
        if (i > 0) {
          await new Promise((r) =>
            window.setTimeout(r, reducedMotion ? 120 : 520),
          );
        }
        triggerFlash();
        const raw = captureRawCanvas(`Frame ${i + 1}/4`);
        frames.push(raw);
        previews.push(raw.toDataURL("image/png"));
        setBurstProgress([...previews]);
      }

      await new Promise((r) => window.setTimeout(r, 260));
      const collageUrl = composeFourUpCollage(frames);
      const shot: CapturedPhoto = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: collageUrl,
        effect: activeEffect.label,
        isFourUp: true,
      };
      setBurstProgress([]);
      setPhotos((prev) => [shot, ...prev]);
      setSelectedPhotoId(shot.id);
      trigger("success", {
        title: "4-up photo captured",
        subtitle: `Photo Booth · ${activeEffect.label}`,
        autoCollapseMs: 3200,
      });
    }
  };

  const cycleTimer = () => {
    const idx = TIMER_OPTIONS.indexOf(timerSec);
    setTimerSec(TIMER_OPTIONS[(idx + 1) % TIMER_OPTIONS.length]);
  };

  const handleDownload = (photo: CapturedPhoto) => {
    const a = document.createElement("a");
    a.href = photo.url;
    a.download = `photo-booth-${photo.isFourUp ? "4up-" : ""}${photo.id}.png`;
    a.click();
    trigger("success", {
      title: "Saved photo",
      subtitle: "Downloaded PNG",
      autoCollapseMs: 2800,
    });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Photo Booth"
      onPointerDown={onFocus}
      style={{
        translate: isMaximized
          ? minimized
            ? "0px calc(44dvh)"
            : "0px 0px"
          : minimized
            ? "-50% calc(44dvh)"
            : `calc(-50% + ${offset.x}px) calc(-50% + ${offset.y}px)`,
        transform: minimized
          ? "perspective(900px) rotateX(18deg) scaleX(0.06) scaleY(0.14)"
          : undefined,
      }}
      className={`liquid-glass fixed flex origin-bottom flex-col overflow-hidden text-white shadow-[0_30px_80px_rgba(0,0,0,0.65)] ${
        isDragging
          ? "transition-none"
          : "transition-[transform,translate,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      } ${focused ? "z-30" : "z-20"
        } ${isMaximized
          ? "inset-3 bottom-20 top-10 rounded-[20px]"
          : "left-1/2 top-1/2 max-h-[calc(100dvh-112px)] w-[min(660px,calc(100vw-24px))] rounded-[22px]"
        } ${minimized ? "pointer-events-none opacity-0" : "scale-100 opacity-100"}`}
    >
      {/* Screen flash overlay on picture capture */}
      {flashing ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 bg-white opacity-95 transition-opacity duration-300"
        />
      ) : null}

      {/* Draggable Photo Booth Window Title Bar */}
      <div
        onPointerDown={handleStartDrag}
        title="Drag window"
        className="relative flex h-10 shrink-0 touch-none cursor-grab select-none items-center justify-between border-b border-white/12 bg-black/30 px-4 active:cursor-grabbing"
      >
        <div className="group flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Photo Booth"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#ff5f57] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            &times;
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize Photo Booth"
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
            aria-label="Toggle full window"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#28c840] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-2 text-[13px] font-semibold tracking-tight text-white/95">
          {cameraReady ? (
            <span
              className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]"
              title="Camera active"
            />
          ) : null}
          <span>Photo Booth</span>
        </div>

        <div className="w-12" />
      </div>

      {/* Live Viewfinder / 4-Up Grid / Captured Photo Stage */}
      <div className="relative aspect-[4/3] min-h-0 w-full flex-1 overflow-hidden bg-[#10131c]">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover [transform:scaleX(-1)] ${selectedPhoto || burstProgress.length > 0 ? "hidden" : "block"
            }`}
          style={{ filter: activeEffect.filter }}
        />

        {/* Live 4-Up Grid while capturing 4-pic strip */}
        {burstProgress.length > 0 ? (
          <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-2 bg-[#f4f4f6] p-2.5">
            {[0, 1, 2, 3].map((slotIdx) => (
              <div
                key={slotIdx}
                className="relative overflow-hidden bg-[#141824]"
              >
                {burstProgress[slotIdx] ? (
                  <img
                    src={burstProgress[slotIdx]}
                    alt={`Burst frame ${slotIdx + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-medium text-white/40">
                    {slotIdx + 1} / 4
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : null}

        {/* Selected snapshot review (supports 1-up and 2x2 4-up layout!) */}
        {selectedPhoto && burstProgress.length === 0 ? (
          <div className="relative flex h-full w-full items-center justify-center bg-black/80">
            <img
              src={selectedPhoto.url}
              alt="Captured Photo Booth snapshot"
              className="h-full w-full object-contain"
            />
            <div className="absolute right-3 top-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownload(selectedPhoto)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black shadow-lg transition hover:bg-white/90"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhotos((prev) =>
                    prev.filter((p) => p.id !== selectedPhoto.id),
                  );
                  setSelectedPhotoId(null);
                }}
                aria-label="Delete snapshot"
                className="cursor-pointer rounded-full bg-black/60 p-2 text-white/85 backdrop-blur-md hover:bg-red-500 hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedPhotoId(null)}
                className="cursor-pointer rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-black/80"
              >
                Live Camera
              </button>
            </div>
          </div>
        ) : null}

        {/* Studio Fallback Preview when webcam is unavailable */}
        {!cameraReady && !selectedPhoto && burstProgress.length === 0 ? (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
            style={{
              filter: activeEffect.filter,
              background:
                "radial-gradient(circle at 50% 35%, rgba(245,158,66,0.22), rgba(20,24,38,0.96) 70%)",
            }}
          >
            <img
              src="/capybara-logo.png"
              alt=""
              className="h-16 w-16 opacity-85 drop-shadow-[0_0_18px_rgba(255,255,255,0.4)]"
            />
            <div className="max-w-xs text-xs text-white/75">
              {cameraError ?? "Starting MacBook camera..."}
            </div>
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white ring-1 ring-white/20 hover:bg-white/25"
            >
              <VideoOff className="h-3.5 w-3.5" />
              <span>Retry Camera</span>
            </button>
          </div>
        ) : null}

        {/* Effects 3x3 Overlay Grid */}
        {effectsOpen && !selectedPhoto ? (
          <div className="absolute inset-0 z-20 grid grid-cols-3 gap-2.5 bg-black/70 p-4 backdrop-blur-md">
            {EFFECTS.map((fx) => {
              const isCurrent = fx.id === activeEffect.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => {
                    setActiveEffect(fx);
                    setEffectsOpen(false);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition ${isCurrent
                    ? "border-white bg-white/20"
                    : "border-white/15 bg-white/5 hover:bg-white/15"
                    }`}
                >
                  <div
                    className="h-10 w-16 rounded-lg bg-gradient-to-br from-amber-400 via-rose-400 to-indigo-500"
                    style={{ filter: fx.filter }}
                  />
                  <span className="text-[11.5px] font-medium text-white">
                    {fx.label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Countdown Overlay */}
        {countdown !== null ? (
          <div
            aria-live="assertive"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20"
          >
            <span className="text-7xl font-semibold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)]">
              {countdown}
            </span>
          </div>
        ) : null}

        {/* Filmstrip tray along bottom of viewfinder */}
        {photos.length > 0 && burstProgress.length === 0 ? (
          <div className="macos-scroll absolute inset-x-0 bottom-2 z-10 flex items-center gap-2 overflow-x-auto px-3 py-1">
            {photos.map((shot) => (
              <button
                key={shot.id}
                type="button"
                onClick={() => setSelectedPhotoId(shot.id)}
                className={`relative h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 shadow-md transition hover:scale-105 ${selectedPhotoId === shot.id
                  ? "border-white"
                  : "border-white/40"
                  }`}
              >
                <img
                  src={shot.url}
                  alt={`Snapshot (${shot.effect})`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Bottom Control Bar: Only Pic Modes + Timer (left) | Red Shutter (center) | Effects (right) */}
      <div className="relative flex h-16 shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-black/35 px-4">
        <div className="flex items-center gap-2">
          {/* Mode Switcher: 4-Up Layout vs Single Photo (NO Video!) */}
          <div className="inline-flex items-center gap-1 rounded-full bg-white/10 p-1 ring-1 ring-white/15">
            <button
              type="button"
              id="photobooth-4up-btn"
              onClick={() => setBurstMode("four")}
              aria-label="4-photo layout"
              title="4-Photo Layout"
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full transition ${burstMode === "four"
                ? "bg-white text-black"
                : "text-white/75 hover:text-white"
                }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              id="photobooth-single-btn"
              onClick={() => setBurstMode("single")}
              aria-label="Single photo mode"
              title="Single Photo"
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full transition ${burstMode === "single"
                ? "bg-white text-black"
                : "text-white/75 hover:text-white"
                }`}
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Timer Selector Pill (0s / 3s / 5s / 10s) */}
          <button
            type="button"
            id="photobooth-timer-btn"
            onClick={cycleTimer}
            aria-label={`Photo timer: ${timerSec === 0 ? "Off" : `${timerSec} seconds`}`}
            title="Click to cycle timer (Off / 3s / 5s / 10s)"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11.5px] font-medium text-white ring-1 ring-white/15 transition hover:bg-white/20 active:scale-95"
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{timerSec === 0 ? "Off" : `${timerSec}s`}</span>
          </button>
        </div>

        {/* Iconic Red Circular Photo Booth Shutter Button */}
        <button
          type="button"
          id="photobooth-shutter"
          onClick={handleShutterClick}
          disabled={countdown !== null || burstProgress.length > 0}
          aria-label="Take picture"
          className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-[#ff3b30] text-white shadow-[0_0_0_3px_rgba(255,255,255,0.22),0_6px_18px_rgba(255,59,48,0.5)] transition hover:scale-105 hover:bg-[#ff453a] active:scale-95 disabled:opacity-60"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Effects Pill Button */}
        <button
          type="button"
          id="photobooth-effects-btn"
          onClick={() => setEffectsOpen((v) => !v)}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition active:scale-95 ${effectsOpen
            ? "bg-white text-black ring-white"
            : "bg-white/12 text-white ring-white/20 hover:bg-white/20"
            }`}
        >
          Effects{activeEffect.id !== "normal" ? ` · ${activeEffect.label}` : ""}
        </button>
      </div>
    </div>
  );
}
