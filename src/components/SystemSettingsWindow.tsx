import { useRef, useState } from "react";
import {
  ChevronLeft,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Upload,
  Volume2,
} from "lucide-react";
import { useDynamicIsland } from "@/context/DynamicIslandContext";

export interface WallpaperOption {
  id: string;
  label: string;
  subtitle: string;
  src: string;
}

export const BUILTIN_WALLPAPERS: WallpaperOption[] = [
  {
    id: "alpine-clouds",
    label: "Alpine Storm",
    subtitle: "Dramatic ridge & mist",
    src: "/alpine-clouds.jpg",
  },
  {
    id: "twilight-peaks",
    label: "Twilight Peaks",
    subtitle: "Crisp high-altitude dusk",
    src: "/twilight-peaks.jpg",
  },
];

export const ACCENT_COLORS = [
  { id: "amber", label: "Orange", value: "#f59e42" },
  { id: "blue", label: "Blue", value: "#0a84ff" },
  { id: "purple", label: "Purple", value: "#bf5af2" },
  { id: "pink", label: "Pink", value: "#ff375f" },
  { id: "red", label: "Red", value: "#ff453a" },
  { id: "gold", label: "Gold", value: "#ffd60a" },
  { id: "green", label: "Green", value: "#30d158" },
  { id: "graphite", label: "Graphite", value: "#98989d" },
] as const;

type SettingsSection = "wallpaper" | "appearance" | "sound";

interface SystemSettingsWindowProps {
  open: boolean;
  minimized: boolean;
  focused: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  wallpapers: WallpaperOption[];
  activeWallpaperId: string;
  onSelectWallpaper: (wp: WallpaperOption) => void;
  onUploadWallpaper: (file: File) => void;
  themeMode: "dark" | "light";
  onChangeThemeMode: (mode: "dark" | "light") => void;
  accentColor: string;
  onChangeAccentColor: (color: string) => void;
  glassBlur: number;
  onChangeGlassBlur: (v: number) => void;
  glassTint: number;
  onChangeGlassTint: (v: number) => void;
  onResetGlass: () => void;
  onReplayBoot: () => void;
}

export function SystemSettingsWindow({
  open,
  minimized,
  focused,
  onFocus,
  onMinimize,
  onClose,
  wallpapers,
  activeWallpaperId,
  onSelectWallpaper,
  onUploadWallpaper,
  themeMode,
  onChangeThemeMode,
  accentColor,
  onChangeAccentColor,
  glassBlur,
  onChangeGlassBlur,
  glassTint,
  onChangeGlassTint,
  onResetGlass,
  onReplayBoot,
}: SystemSettingsWindowProps) {
  const { trigger } = useDynamicIsland();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  const [section, setSection] = useState<SettingsSection>("wallpaper");
  const [offset, setOffset] = useState({ x: -24, y: 12 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  const activeWallpaper =
    wallpapers.find((w) => w.id === activeWallpaperId) ?? wallpapers[0];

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

  if (!open) return null;

  const isLight = themeMode === "light";

  return (
    <div
      role="dialog"
      aria-label="System Settings"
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
      className={`liquid-glass fixed grid origin-bottom overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.6)] ${
        isLight ? "text-[#14171f]" : "text-white"
      } ${
        isDragging
          ? "transition-none"
          : "transition-[transform,translate,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      } ${focused ? "z-30" : "z-20"} ${
        isMaximized
          ? "inset-3 bottom-20 top-10 rounded-[22px]"
          : "left-1/2 top-1/2 max-h-[calc(100dvh-116px)] w-[min(760px,calc(100vw-24px))] rounded-[24px]"
      } grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] md:h-[520px] md:grid-cols-[215px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] ${
        minimized ? "pointer-events-none opacity-0" : "scale-100 opacity-100"
      }`}
    >
      {/* Left Sidebar (macOS System Settings style) */}
      <aside
        style={{ background: "var(--glass-sidebar-fill)" }}
        className={`flex min-w-0 flex-col gap-3 border-b px-3 py-3 md:border-b-0 md:border-r md:px-3.5 md:py-4 ${
          isLight ? "border-black/10" : "border-white/10"
        }`}
      >
        <div
          onPointerDown={handleStartDrag}
          title="Drag window"
          className="group flex touch-none cursor-grab items-center gap-2 px-1 py-0.5 active:cursor-grabbing"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close System Settings"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#ff5f57] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            &times;
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize System Settings"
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

        {/* Profile Row */}
        <div className="hidden items-center gap-2.5 px-1.5 py-1 md:flex">
          <div
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full p-1.5 ring-1 ${
              isLight
                ? "bg-black/25 ring-black/10"
                : "bg-white/15 ring-white/15"
            }`}
          >
            <img
              src="/capybara-logo.png"
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">Vin</div>
            <div
              className={`text-[11px] ${
                isLight ? "text-black/55" : "text-white/55"
              }`}
            >
              Portfolio Settings
            </div>
          </div>
        </div>

        {/* Focused Personal-Site Settings Categories */}
        <nav
          aria-label="Settings sections"
          className="flex flex-row flex-wrap gap-1 md:flex-col"
        >
          {(
            [
              {
                id: "wallpaper",
                label: "Wallpaper",
                icon: <ImageIcon className="h-3.5 w-3.5" />,
                bg: "bg-gradient-to-br from-[#38bdf8] to-[#0284c7]",
              },
              {
                id: "appearance",
                label: "Appearance",
                icon: <Palette className="h-3.5 w-3.5" />,
                bg: "bg-gradient-to-br from-[#34d399] to-[#059669]",
              },
              {
                id: "sound",
                label: "Boot & Sound",
                icon: <Volume2 className="h-3.5 w-3.5" />,
                bg: "bg-gradient-to-br from-[#fb923c] to-[#ea580c]",
              },
            ] as const
          ).map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[13px] font-medium transition md:w-full ${
                  active
                    ? "bg-[#0a84ff] text-white shadow-sm"
                    : isLight
                      ? "text-black/80 hover:bg-black/5"
                      : "text-white/80 hover:bg-white/10"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-[7px] text-white shadow-sm ${item.bg}`}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Settings Content */}
      <div className="flex min-h-0 min-w-0 flex-col">
        <div
          onPointerDown={handleStartDrag}
          className={`flex h-12 shrink-0 touch-none cursor-grab select-none items-center justify-between border-b px-5 active:cursor-grabbing ${
            isLight ? "border-black/10" : "border-white/10"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`grid h-7 w-7 place-items-center rounded-full ${
                isLight ? "bg-black/5 text-black/45" : "bg-white/10 text-white/55"
              }`}
              aria-hidden="true"
            >
              <ChevronLeft className="h-4 w-4" />
            </span>
            <h2 className="text-[15px] font-semibold tracking-tight">
              {section === "wallpaper"
                ? "Wallpaper"
                : section === "appearance"
                  ? "Appearance"
                  : "Boot & Sound"}
            </h2>
          </div>
        </div>

        <div className="macos-scroll flex-1 overflow-y-auto p-5">
          {section === "wallpaper" ? (
            <div className="flex flex-col gap-5">
              {/* Active Wallpaper Preview Card */}
              <div
                className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center ${
                  isLight
                    ? "border-black/10 bg-white/55"
                    : "border-white/12 bg-white/5"
                }`}
              >
                <img
                  src={activeWallpaper.src}
                  alt={activeWallpaper.label}
                  className="h-24 w-40 shrink-0 rounded-xl object-cover ring-1 ring-white/20"
                />
                <div className="flex-1">
                  <div className="text-xs font-medium opacity-60">
                    Current Wallpaper
                  </div>
                  <div className="mt-0.5 text-sm font-semibold">
                    {activeWallpaper.label}
                  </div>
                  <div className="text-xs opacity-65">
                    {activeWallpaper.subtitle}
                  </div>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadWallpaper(file);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    id="settings-upload-bg-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition active:scale-95 ${
                      isLight
                        ? "bg-black/10 text-black hover:bg-black/15"
                        : "bg-white/15 text-white hover:bg-white/25"
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Choose Photo&hellip;</span>
                  </button>
                </div>
              </div>

              {/* Built-in & Custom Wallpapers Grid */}
              <div>
                <div className="mb-2.5 text-xs font-semibold opacity-60">
                  Golden Gate Collection
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {wallpapers.map((wp) => {
                    const selected = wp.id === activeWallpaper.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        data-wallpaper-id={wp.id}
                        onClick={() => {
                          onSelectWallpaper(wp);
                          trigger("success", {
                            title: "Wallpaper updated",
                            subtitle: wp.label,
                            autoCollapseMs: 2600,
                          });
                        }}
                        className="group flex cursor-pointer flex-col gap-1.5 text-left"
                      >
                        <div
                          className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl transition ${
                            selected
                              ? "ring-2 ring-[#0a84ff] ring-offset-2 ring-offset-transparent"
                              : "ring-1 ring-white/15 group-hover:ring-white/40"
                          }`}
                        >
                          <img
                            src={wp.src}
                            alt={wp.label}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </div>
                        <span className="truncate text-xs font-medium">
                          {wp.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {section === "appearance" ? (
            <div className="flex flex-col gap-4">
              {/* Appearance Mode (Dark / Light cards inspired by macOS System Settings) */}
              <div
                className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                  isLight
                    ? "border-black/10 bg-white/55"
                    : "border-white/12 bg-white/5"
                }`}
              >
                <span className="text-sm font-medium">Appearance</span>
                <div className="flex items-center gap-3">
                  {(
                    [
                      {
                        id: "light",
                        label: "Light",
                        previewBg: "bg-gradient-to-br from-[#e2ecff] to-[#f8fafc]",
                        cardBg: "bg-white/85",
                      },
                      {
                        id: "dark",
                        label: "Dark",
                        previewBg: "bg-gradient-to-br from-[#182238] to-[#0b0f18]",
                        cardBg: "bg-black/60",
                      },
                    ] as const
                  ).map((mode) => {
                    const active = themeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        data-theme-mode={mode.id}
                        onClick={() => onChangeThemeMode(mode.id)}
                        className="flex cursor-pointer flex-col items-center gap-1"
                      >
                        <div
                          className={`relative h-12 w-18 overflow-hidden rounded-xl p-1.5 transition ${mode.previewBg} ${
                            active
                              ? "ring-2 ring-[#0a84ff]"
                              : "ring-1 ring-white/20 opacity-80 hover:opacity-100"
                          }`}
                        >
                          <div
                            className={`h-full w-full rounded-md ${mode.cardBg} p-1`}
                          >
                            <div className="flex gap-0.5">
                              <span className="h-1 w-1 rounded-full bg-[#ff5f57]" />
                              <span className="h-1 w-1 rounded-full bg-[#febc2e]" />
                              <span className="h-1 w-1 rounded-full bg-[#28c840]" />
                            </div>
                          </div>
                        </div>
                        <span className="text-[11.5px] font-medium">
                          {mode.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Swatches */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                  isLight
                    ? "border-black/10 bg-white/55"
                    : "border-white/12 bg-white/5"
                }`}
              >
                <span className="text-sm font-medium">Accent Color</span>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_COLORS.map((c) => {
                    const active = accentColor === c.value;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`${c.label} accent`}
                        title={c.label}
                        onClick={() => onChangeAccentColor(c.value)}
                        style={{ backgroundColor: c.value }}
                        className={`h-5 w-5 cursor-pointer rounded-full transition hover:scale-110 ${
                          active
                            ? "ring-2 ring-white ring-offset-2 ring-offset-black/40"
                            : "ring-1 ring-black/20"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Liquid Glass Sliders */}
              <div
                className={`flex flex-col gap-3 rounded-2xl border p-4 ${
                  isLight
                    ? "border-black/10 bg-white/55"
                    : "border-white/12 bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Liquid Glass</span>
                  <button
                    type="button"
                    onClick={onResetGlass}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium opacity-75 transition hover:bg-white/15 hover:opacity-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs opacity-80">
                  <label htmlFor="settings-glass-blur">Diffusion Blur</label>
                  <span>{glassBlur}px</span>
                </div>
                <input
                  id="settings-glass-blur"
                  type="range"
                  min={8}
                  max={48}
                  value={glassBlur}
                  onChange={(e) => onChangeGlassBlur(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#0a84ff]"
                />

                <div className="flex items-center justify-between text-xs opacity-80">
                  <label htmlFor="settings-glass-tint">Frost Tint Opacity</label>
                  <span>{glassTint}%</span>
                </div>
                <input
                  id="settings-glass-tint"
                  type="range"
                  min={14}
                  max={64}
                  value={glassTint}
                  onChange={(e) => onChangeGlassTint(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#0a84ff]"
                />
              </div>
            </div>
          ) : null}

          {section === "sound" ? (
            <div className="flex flex-col gap-4">
              <div
                className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                  isLight
                    ? "border-black/10 bg-white/55"
                    : "border-white/12 bg-white/5"
                }`}
              >
                <div>
                  <div className="text-sm font-medium">
                    Mac Startup Chime &amp; Capybara Boot
                  </div>
                  <div className="text-xs opacity-65">
                    Plays the F# major startup chord and shows the glowing boot screen.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayBoot();
                  }}
                  className="shrink-0 cursor-pointer rounded-full bg-[#0a84ff] px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 active:scale-95"
                >
                  Replay Boot
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
