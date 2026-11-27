import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Power,
  X,
} from "lucide-react";
import { PhotoBoothWindow } from "@/components/PhotoBoothWindow";
import { PortfolioDynamicIsland } from "@/components/PortfolioDynamicIsland";
import { SafariWindow } from "@/components/SafariWindow";
import {
  SpotifyWindow,
  type SpotifyEmbedController,
  type SpotifyPlaybackInfo,
} from "@/components/SpotifyWindow";
import {
  BUILTIN_WALLPAPERS,
  SystemSettingsWindow,
  type WallpaperOption,
} from "@/components/SystemSettingsWindow";
import { useDynamicIsland } from "@/context/DynamicIslandContext";
import { playMacStartupChime } from "@/utils/macChime";

type BootPhase = "power" | "booting" | "desktop";
type TabId = "overview" | "work" | "about" | "contact";

interface ProjectItem {
  id: string;
  idx: string;
  title: string;
  desc: string;
  tag: string;
  demoSummary: string;
  demoUrl: string;
}

const PROJECTS: ProjectItem[] = [
  {
    id: "umak-csfd",
    idx: "01 / WEB PLATFORM",
    title: "UMAK CSFD",
    desc: "Live production web application for UMAK CSFD — click Live Demo to browse it directly inside Safari.",
    tag: "React · Vercel · 2026",
    demoSummary: "Hosted at umak-csfd.vercel.app — opens live inside your built-in Safari browser.",
    demoUrl: "https://umak-csfd.vercel.app/",
  },
  {
    id: "automata-calculator",
    idx: "02 / COMPUTATION TOOL",
    title: "Automata Calculator",
    desc: "Interactive automata theory & computation calculator — click Live Demo to launch it inside Safari.",
    tag: "Web App · Vercel · 2026",
    demoSummary: "Hosted at automata-calculator.vercel.app — opens live inside your built-in Safari browser.",
    demoUrl: "https://automata-calculator.vercel.app/",
  },
  {
    id: "kinetic-ds",
    idx: "02 / DESIGN SYSTEM",
    title: "Kinetic Design System",
    desc: "Spring-based motion vocabulary, accessible primitives, and live interactive documentation for a next-gen creative suite.",
    tag: "TypeScript · Motion · 2026",
    demoSummary: "Interactive spring-physics tokens, keyboard-reachable popovers, and zero-CLS layout primitives.",
    demoUrl: "#demo-kinetic",
  },
  {
    id: "spatial-commerce",
    idx: "02 / REAL-TIME 3D",
    title: "Spatial Commerce Flagship",
    desc: "Custom refractive glass shaders and GPU-accelerated scroll choreography running at 60 fps on desktop and mobile.",
    tag: "Three.js · GLSL · 2026",
    demoSummary: "Real-time specular refraction material studio with cursor-tracked Fresnel rim lighting.",
    demoUrl: "#demo-spatial",
  },
  {
    id: "audio-stage",
    idx: "03 / AUDIO & WEB",
    title: "Audio-Reactive Stage",
    desc: "Browser-based F# major synthesizer and reactive particle stage built from scratch with the WebAudio API.",
    tag: "WebAudio · WebGL · 2025",
    demoSummary: "Procedural harmonic synthesis paired with FFT-driven visualizers at zero external asset weight.",
    demoUrl: "#demo-audio",
  },
  {
    id: "editorial-archive",
    idx: "04 / BRAND FLAGSHIP",
    title: "Editorial Archive",
    desc: "High-contrast typographic portfolio and case-study engine powered by native CSS View Transitions.",
    tag: "React · View Transitions · 2025",
    demoSummary: "Shared-element document transitions with crisp editorial scale and instant keyboard navigation.",
    demoUrl: "#demo-editorial",
  },
];

const TAB_LABELS: Record<TabId, string> = {
  overview: "Overview",
  work: "Selected Work",
  about: "About & Stack",
  contact: "Contact",
};

export default function App() {
  const reducedMotion = Boolean(useReducedMotion());
  const { state: islandState, trigger, setBackgroundMedia, collapse } = useDynamicIsland();

  const [phase, setPhase] = useState<BootPhase>(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "desktop"
      : "power",
  );
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [navHistory, setNavHistory] = useState<TabId[]>(["overview"]);
  const [navIndex, setNavIndex] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [winOffset, setWinOffset] = useState({ x: 0, y: 0 });
  const [winDragging, setWinDragging] = useState(false);
  const [capyMenuOpen, setCapyMenuOpen] = useState(false);
  const [ccOpen, setCcOpen] = useState(false);
  const [glassBlur, setGlassBlur] = useState(28);
  const [glassTint, setGlassTint] = useState(34);
  const [clockText, setClockText] = useState("");
  const [demoProject, setDemoProject] = useState<ProjectItem | null>(null);
  const [photoBoothOpen, setPhotoBoothOpen] = useState(false);
  const [photoBoothMinimized, setPhotoBoothMinimized] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsMinimized, setSettingsMinimized] = useState(false);
  const [spotifyOpen, setSpotifyOpen] = useState(false);
  const [spotifyMinimized, setSpotifyMinimized] = useState(false);
  const [safariOpen, setSafariOpen] = useState(false);
  const [safariMinimized, setSafariMinimized] = useState(false);
  const [safariUrl, setSafariUrl] = useState("https://umak-csfd.vercel.app/");
  const spotifyControllerRef = useRef<SpotifyEmbedController | null>(null);
  const [focusedWindow, setFocusedWindow] = useState<
    "main" | "photobooth" | "settings" | "spotify" | "safari"
  >("main");
  const [wallpapers, setWallpapers] = useState<WallpaperOption[]>(BUILTIN_WALLPAPERS);
  const [activeWallpaperId, setActiveWallpaperId] = useState<string>(BUILTIN_WALLPAPERS[0].id);
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [accentColor, setAccentColor] = useState<string>("#f59e42");

  const activeWallpaper =
    wallpapers.find((w) => w.id === activeWallpaperId) ?? wallpapers[0];

  const bootTimerRef = useRef<number | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const islandStateRef = useRef(islandState);
  islandStateRef.current = islandState;
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  // Sync live Liquid Glass CSS variables (Dark / Light + Diffusion + Accent)
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--glass-blur", `${glassBlur}px`);
    root.setProperty("--accent", accentColor);
    if (themeMode === "light") {
      root.setProperty(
        "--glass-fill",
        `rgba(244, 246, 252, ${Math.min(0.84, (glassTint + 26) / 100).toFixed(2)})`,
      );
      root.setProperty(
        "--glass-sidebar-fill",
        `rgba(232, 236, 246, ${Math.min(0.88, (glassTint + 32) / 100).toFixed(2)})`,
      );
    } else {
      root.setProperty(
        "--glass-fill",
        `rgba(20, 24, 34, ${(glassTint / 100).toFixed(2)})`,
      );
      root.setProperty(
        "--glass-sidebar-fill",
        `rgba(12, 15, 24, ${Math.min(0.75, (glassTint + 8) / 100).toFixed(2)})`,
      );
    }
  }, [glassBlur, glassTint, themeMode, accentColor]);

  const handleUploadWallpaper = (file: File) => {
    const url = URL.createObjectURL(file);
    const id = `custom-${Date.now()}`;
    const custom: WallpaperOption = {
      id,
      label: file.name.replace(/\.[^/.]+$/, "").slice(0, 26) || "Custom Photo",
      subtitle: "Uploaded image",
      src: url,
    };
    setWallpapers((prev) => [custom, ...prev]);
    setActiveWallpaperId(id);
    trigger("success", {
      title: "Wallpaper updated",
      subtitle: custom.label,
      autoCollapseMs: 2800,
    });
  };

  // Live macOS menu bar clock
  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Date().toLocaleTimeString([], {
          weekday: "short",
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Close menus on outside click or Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCapyMenuOpen(false);
        setCcOpen(false);
        setDemoProject(null);
      }
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-menu-surface]")) {
        setCapyMenuOpen(false);
        setCcOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onDocClick);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onDocClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (bootTimerRef.current !== null) window.clearTimeout(bootTimerRef.current);
    };
  }, []);

  const openProjectDemo = (proj: ProjectItem) => {
    if (/^https?:\/\//i.test(proj.demoUrl)) {
      setSafariUrl(proj.demoUrl);
      setSafariOpen(true);
      setSafariMinimized(false);
      setFocusedWindow("safari");
      return;
    }
    setDemoProject(proj);
  };

  // Scroll-driven Dynamic Island: morph to active project card while scrolling, idle dot at top
  useEffect(() => {
    if (phase !== "desktop") return;
    const rootEl = scrollBodyRef.current;
    if (!rootEl) return;

    const cards = Array.from(rootEl.querySelectorAll<HTMLElement>("[data-project-id]"));
    if (cards.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (islandStateRef.current === "contact") return;
        if (rootEl.scrollTop < 36) {
          if (islandStateRef.current === "project") collapse();
          return;
        }
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const id = visible[0].target.getAttribute("data-project-id");
          const proj = PROJECTS.find((p) => p.id === id);
          if (proj) {
            trigger("project", {
              projectName: proj.title,
              demoUrl: proj.demoUrl,
              onDemo: () => openProjectDemo(proj),
            });
          }
        }
      },
      { root: rootEl, threshold: [0.45, 0.7] },
    );

    cards.forEach((c) => observer.observe(c));

    const onScroll = () => {
      if (rootEl.scrollTop < 36 && islandStateRef.current === "project") {
        collapse();
      }
    };
    rootEl.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      rootEl.removeEventListener("scroll", onScroll);
    };
  }, [phase, activeTab, trigger, collapse]);

  const runBootSequence = useCallback(() => {
    if (bootTimerRef.current !== null) window.clearTimeout(bootTimerRef.current);
    setCapyMenuOpen(false);
    setCcOpen(false);
    playMacStartupChime(reducedMotion);
    setPhase("booting");

    bootTimerRef.current = window.setTimeout(
      () => {
        setPhase("desktop");
        trigger("media", {
          title: "Golden Gate OS",
          subtitle: "Startup Chime · F# Major",
          autoCollapseMs: 3600,
        });
      },
      reducedMotion ? 80 : 1450,
    );
  }, [reducedMotion, trigger]);

  const applyTabView = (tab: TabId) => {
    setActiveTab(tab);
    setIsMinimized(false);
    setCapyMenuOpen(false);
    setCcOpen(false);
    if (scrollBodyRef.current) scrollBodyRef.current.scrollTop = 0;
    if (islandStateRef.current === "project") collapse();
  };

  const selectTab = (tab: TabId) => {
    if (tab !== activeTab) {
      const next = [...navHistory.slice(0, navIndex + 1), tab];
      setNavHistory(next);
      setNavIndex(next.length - 1);
    }
    applyTabView(tab);
  };

  const navigateHistory = (delta: -1 | 1) => {
    const nextIdx = navIndex + delta;
    if (nextIdx < 0 || nextIdx >= navHistory.length) return;
    setNavIndex(nextIdx);
    applyTabView(navHistory[nextIdx]);
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const handleCopyEmail = () => {
    trigger("loading", {
      title: "Copying email...",
      subtitle: "blancocarlvincent@gmail.com",
    });
    navigator.clipboard?.writeText("blancocarlvincent@gmail.com").catch(() => {});
    window.setTimeout(() => {
      trigger("success", {
        title: "Copied to clipboard",
        subtitle: "blancocarlvincent@gmail.com",
        autoCollapseMs: 3500,
      });
    }, 550);
  };

  const handleStartDrag = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || isMaximized) return;

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: winOffset.x,
      baseY: winOffset.y,
    };
    setWinDragging(true);

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const maxX = Math.max(80, window.innerWidth * 0.45);
      const maxY = Math.max(80, window.innerHeight * 0.38);
      setWinOffset({
        x: Math.min(maxX, Math.max(-maxX, dragRef.current.baseX + (ev.clientX - dragRef.current.startX))),
        y: Math.min(maxY, Math.max(-maxY, dragRef.current.baseY + (ev.clientY - dragRef.current.startY))),
      });
    };

    const onUp = () => {
      dragRef.current = null;
      setWinDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050507]">
      {/* 1. Power-on Standby Screen (guarantees WebAudio chime unlock on click) */}
      {phase === "power" ? (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-5 bg-black">
          <button
            type="button"
            id="power-btn"
            onClick={runBootSequence}
            aria-label="Power on and enter portfolio"
            className="inline-flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[radial-gradient(circle_at_50%_28%,#1e1e24_0%,#0c0c10_100%)] text-white/85 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_0_28px_rgba(185,171,255,0.16)] transition duration-200 hover:scale-105 hover:border-white/35 hover:text-white hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_0_38px_rgba(185,171,255,0.36)] active:scale-95"
          >
            <Power className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </button>
          <span className="select-none text-[11px] uppercase tracking-[0.22em] text-white/40">
            Press to boot
          </span>
        </div>
      ) : null}

      {/* 2. Glowing Capybara Boot Screen */}
      {phase === "booting" ? (
        <div
          role="status"
          aria-label="Booting portfolio"
          className="fixed inset-0 z-[55] flex items-center justify-center bg-black"
        >
          <img
            src="/capybara-logo.png"
            alt=""
            aria-hidden="true"
            className="capybara-logo w-28 select-none"
          />
        </div>
      ) : null}

      {/* 3. Top-Center Dynamic Island */}
      <PortfolioDynamicIsland
        visible={phase === "desktop"}
        themeMode={themeMode}
        onToggleTheme={() => setThemeMode((m) => (m === "dark" ? "light" : "dark"))}
        onOpenSpotify={() => {
          setSpotifyOpen(true);
          setSpotifyMinimized(false);
          setFocusedWindow("spotify");
        }}
        onOpenPhotoBooth={() => {
          setPhotoBoothOpen(true);
          setPhotoBoothMinimized(false);
          setFocusedWindow("photobooth");
        }}
      />

      {/* 4. macOS "Golden Gate" Liquid Glass Desktop */}
      <div
        data-theme={themeMode}
        className="relative flex h-full w-full flex-col overflow-hidden"
      >
        {/* Golden Gate Active Wallpaper */}
        <div
          aria-hidden="true"
          className={`fixed -inset-4 z-0 bg-[#090d16] bg-cover bg-[center_45%] transition-transform duration-1000 ease-out ${
            phase === "desktop" ? "scale-100" : "scale-[1.03]"
          }`}
          style={{ backgroundImage: `url("${activeWallpaper.src}")` }}
        />
        {/* Subtle edge protection so transparent menu text stays legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[1]"
          style={{
            background:
              "linear-gradient(180deg, rgba(6, 9, 16, 0.36) 0%, rgba(6, 9, 16, 0) 12%), linear-gradient(0deg, rgba(6, 9, 16, 0.4) 0%, rgba(6, 9, 16, 0) 18%)",
          }}
        />

        {/* Completely Transparent Top Menu Bar (NO background bar, NO border) */}
        <header
          aria-label="Desktop menu bar"
          className="relative z-30 flex h-8 shrink-0 select-none items-center justify-between bg-transparent px-3.5 text-[13px] text-white/95 [text-shadow:0_1px_6px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center gap-1" data-menu-surface>
            <button
              type="button"
              id="capy-menu-btn"
              aria-haspopup="menu"
              aria-expanded={capyMenuOpen}
              aria-label="Capybara system menu"
              onClick={() => {
                setCcOpen(false);
                setCapyMenuOpen((v) => !v);
              }}
              className={`inline-flex h-6 cursor-pointer items-center rounded-full px-2.5 transition active:scale-95 ${
                capyMenuOpen ? "bg-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]" : "hover:bg-white/15"
              }`}
            >
              <img
                src="/capybara-logo.png"
                alt=""
                className="h-[17px] w-auto drop-shadow-[0_1px_5px_rgba(0,0,0,0.5)]"
              />
            </button>
            <button
              type="button"
              onClick={() => selectTab("overview")}
              className="inline-flex h-6 cursor-pointer items-center rounded-md px-2 font-semibold tracking-tight transition hover:bg-white/15 active:scale-95"
            >
              Vin
            </button>
            <button
              type="button"
              onClick={() => selectTab("work")}
              className="hidden h-6 cursor-pointer items-center rounded-md px-2 text-white/85 transition hover:bg-white/15 md:inline-flex"
            >
              Work
            </button>
            <button
              type="button"
              onClick={() => selectTab("about")}
              className="hidden h-6 cursor-pointer items-center rounded-md px-2 text-white/85 transition hover:bg-white/15 md:inline-flex"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => selectTab("contact")}
              className="hidden h-6 cursor-pointer items-center rounded-md px-2 text-white/85 transition hover:bg-white/15 md:inline-flex"
            >
              Contact
            </button>
          </div>

          <div className="flex items-center gap-1" data-menu-surface>
            <button
              type="button"
              id="cc-toggle-btn"
              aria-haspopup="dialog"
              aria-expanded={ccOpen}
              onClick={() => {
                setCapyMenuOpen(false);
                setCcOpen((v) => !v);
              }}
              className={`hidden h-6 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition active:scale-95 sm:inline-flex ${
                ccOpen ? "bg-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]" : "hover:bg-white/15"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(54,214,126,0.9)]" />
              <span>Glass</span>
            </button>
            <span className="px-2 text-[12.5px] font-medium tabular-nums">
              {clockText}
            </span>
          </div>
        </header>

        {/* Capybara System Dropdown (macOS Liquid Glass floating menu) */}
        {capyMenuOpen ? (
          <div
            id="capy-dropdown"
            data-menu-surface
            role="menu"
            className="liquid-glass fixed left-2.5 top-9 z-45 w-[244px] rounded-[20px] p-1.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => selectTab("about")}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>About This Portfolio</span>
              <span className="text-[11px] text-white/45">27.0</span>
            </button>
            <div className="mx-2 my-1.5 h-px bg-white/12" />
            <button
              type="button"
              role="menuitem"
              onClick={() => selectTab("work")}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>Selected Work</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setCapyMenuOpen(false);
                setPhotoBoothOpen(true);
                setPhotoBoothMinimized(false);
                setFocusedWindow("photobooth");
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>Photo Booth&hellip;</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setCapyMenuOpen(false);
                setSafariOpen(true);
                setSafariMinimized(false);
                setFocusedWindow("safari");
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>Safari (Projects)&hellip;</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setCapyMenuOpen(false);
                setSpotifyOpen(true);
                setSpotifyMinimized(false);
                setFocusedWindow("spotify");
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>Spotify&hellip;</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setCapyMenuOpen(false);
                setSettingsOpen(true);
                setSettingsMinimized(false);
                setFocusedWindow("settings");
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>System Settings&hellip;</span>
              <ChevronRight className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            </button>
            <div className="mx-2 my-1.5 h-px bg-white/12" />
            <button
              type="button"
              role="menuitem"
              onClick={runBootSequence}
              className="flex w-full cursor-pointer items-center justify-between rounded-[11px] px-3 py-1.5 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/16"
            >
              <span>Restart &amp; Play Chime</span>
              <span className="text-[11px] text-white/45">&#8984;R</span>
            </button>
          </div>
        ) : null}

        {/* Golden Gate Liquid Glass Control Center */}
        {ccOpen ? (
          <div
            id="control-center"
            data-menu-surface
            role="dialog"
            aria-label="Liquid Glass settings"
            className="liquid-glass fixed right-3 top-9 z-45 w-[280px] rounded-[22px] p-3.5"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/55">
                Golden Gate &middot; Glass
              </p>
              <button
                type="button"
                onClick={() => {
                  setGlassBlur(28);
                  setGlassTint(34);
                }}
                className="cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium text-white/70 transition hover:bg-white/14 hover:text-white"
              >
                Reset
              </button>
            </div>
            <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between text-xs font-medium">
                <label htmlFor="glass-slider">Liquid Glass Diffusion</label>
                <span>{glassBlur}px</span>
              </div>
              <input
                id="glass-slider"
                type="range"
                min={8}
                max={48}
                value={glassBlur}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setGlassBlur(next);
                  trigger("success", {
                    title: `Glass diffusion · ${next}px`,
                    subtitle: `Frost tint ${glassTint}%`,
                    autoCollapseMs: 2200,
                  });
                }}
                className="w-full cursor-pointer accent-white"
              />
              <div className="flex items-center justify-between text-xs font-medium">
                <label htmlFor="tint-slider">Frost Tint Opacity</label>
                <span>{glassTint}%</span>
              </div>
              <input
                id="tint-slider"
                type="range"
                min={14}
                max={64}
                value={glassTint}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setGlassTint(next);
                  trigger("success", {
                    title: `Frost tint · ${next}%`,
                    subtitle: `Diffusion ${glassBlur}px`,
                    autoCollapseMs: 2200,
                  });
                }}
                className="w-full cursor-pointer accent-white"
              />
            </div>
          </div>
        ) : null}

        {/* Main Workspace */}
        <main
          className={`relative flex min-h-0 flex-1 items-center justify-center p-2.5 pb-[76px] md:p-8 md:pb-[88px] ${
            focusedWindow === "main" ? "z-30" : "z-10"
          }`}
        >
          <section
            aria-label="Vin Portfolio"
            onPointerDown={() => setFocusedWindow("main")}
            style={{
              translate: isMinimized
                ? "0px calc(44dvh)"
                : `${winOffset.x}px ${winOffset.y}px`,
              transform: isMinimized
                ? reducedMotion
                  ? undefined
                  : "perspective(900px) rotateX(18deg) scaleX(0.06) scaleY(0.14)"
                : undefined,
            }}
            className={`liquid-glass grid origin-bottom overflow-hidden ${
              winDragging
                ? "transition-none"
                : "transition-[transform,translate,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            } ${
              isMaximized
                ? "h-full w-full rounded-[18px]"
                : "h-full w-full max-w-[1040px] md:h-[min(620px,100%)] rounded-[22px] md:rounded-[26px]"
            } grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[230px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] ${
              isMinimized
                ? "pointer-events-none opacity-0"
                : phase === "desktop"
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-4 scale-[0.975] opacity-0"
            }`}
          >
            {/* Golden Gate Edge-to-Edge Sidebar */}
            <aside
              style={{ background: "var(--glass-sidebar-fill)" }}
              className="macos-scroll flex min-w-0 flex-col gap-2 overflow-y-auto border-b border-white/10 px-3 py-2.5 md:gap-4 md:border-b-0 md:border-r md:px-3.5 md:py-4"
            >
              <div
                onPointerDown={handleStartDrag}
                title="Drag window"
                className="group flex touch-none cursor-grab items-center gap-2 px-1.5 py-0.5 active:cursor-grabbing"
              >
                <button
                  type="button"
                  aria-label="Minimize window"
                  onClick={handleMinimize}
                  className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#ff5f57] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70 active:scale-90"
                >
                  &times;
                </button>
                <button
                  type="button"
                  aria-label="Minimize window"
                  onClick={handleMinimize}
                  className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#febc2e] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70 active:scale-90"
                >
                  &minus;
                </button>
                <button
                  type="button"
                  aria-label="Toggle full window"
                  onClick={() => {
                    setIsMaximized((v) => !v);
                    setWinOffset({ x: 0, y: 0 });
                  }}
                  className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#28c840] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70 active:scale-90"
                >
                  +
                </button>
              </div>

              <div className="min-w-0">
                <div className="mb-1 hidden px-2.5 text-[11px] font-semibold tracking-[0.04em] text-white/40 md:block">
                  Portfolio
                </div>
                <nav
                  role="tablist"
                  aria-label="Portfolio sections"
                  className="flex flex-row flex-wrap gap-1.5 md:flex-col md:gap-1"
                >
                  {(
                    [
                      { id: "overview", label: "Overview", icon: "/icons/finder.png" },
                      { id: "work", label: "Selected Work", icon: "/icons/apps.png" },
                      { id: "about", label: "About & Stack", icon: "/icons/terminal.png" },
                      { id: "contact", label: "Contact", icon: "/icons/mail.png" },
                    ] as const
                  ).map((item) => {
                    const selected = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => selectTab(item.id)}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[12.5px] font-medium transition active:scale-[0.98] md:w-full md:px-2.5 md:py-2 md:text-[13.5px] ${
                          selected
                            ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                            : "text-white/75 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <img
                          src={item.icon}
                          alt=""
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] md:h-6 md:w-6"
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-auto hidden items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-2.5 md:flex">
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full p-1.5 ${
                    themeMode === "light" ? "bg-black/25" : "bg-white/12"
                  }`}
                >
                  <img
                    src="/capybara-logo.png"
                    alt="Vin capybara mark"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-[13px] font-semibold leading-tight text-white">Vin</div>
                  <div className="text-[11px] text-white/55">Manila &middot; UTC+8</div>
                </div>
              </div>
            </aside>

            {/* Main Window Pane */}
            <div className="flex min-h-0 min-w-0 flex-col">
              <div
                onPointerDown={handleStartDrag}
                className="hidden h-[54px] shrink-0 touch-none cursor-grab select-none items-center justify-between border-b border-white/10 px-6 active:cursor-grabbing md:flex"
              >
                <div className="flex items-center gap-3 text-[13px] font-medium text-white/70">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigateHistory(-1)}
                      disabled={navIndex <= 0}
                      aria-label="Back"
                      title="Back"
                      className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-white/85 transition hover:bg-white/15 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateHistory(1)}
                      disabled={navIndex >= navHistory.length - 1}
                      aria-label="Forward"
                      title="Forward"
                      className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-white/85 transition hover:bg-white/15 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Macintosh HD</span>
                    <span aria-hidden="true">/</span>
                    <strong className="font-semibold text-white">
                      {TAB_LABELS[activeTab]}
                    </strong>
                  </div>
                </div>
                <div className="liquid-glass--pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11.5px] font-medium text-white/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(54,214,126,0.85)]" />
                  <span>Available for projects</span>
                </div>
              </div>

              <div ref={scrollBodyRef} className="macos-scroll flex-1 overflow-y-auto p-5 md:p-8">
                {activeTab === "overview" ? (
                  <div className="flex flex-col gap-8">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                        Creative Technologist &amp; Designer
                      </div>
                      <h1 className="mt-2 mb-3 text-[34px] font-semibold leading-[0.98] tracking-[-0.04em] text-white md:text-[56px]">
                        Interfaces
                        <br />
                        <span className="bg-gradient-to-b from-white to-white/65 bg-clip-text text-transparent">
                          in motion.
                        </span>
                      </h1>
                      <p className="max-w-[46ch] text-[14.5px] leading-relaxed text-white/75 md:text-[16.5px]">
                        Designing and engineering tactile web experiences, real-time 3D,
                        and software with an unmistakable point of view.
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => selectTab("work")}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0b0d14] shadow-lg transition hover:scale-[1.03] hover:bg-[#f2f4f8] active:scale-[0.97]"
                        >
                          <span>Selected work</span>
                          <span aria-hidden="true">&rarr;</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => trigger("contact")}
                          className="liquid-glass--pill inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-medium text-white transition hover:scale-[1.03] hover:bg-white/15 active:scale-[0.97]"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Quick contact</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => selectTab("work")}
                        className="flex cursor-pointer flex-col gap-2 rounded-[18px] border border-white/12 bg-white/5 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 active:scale-[0.98]"
                      >
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                          01
                        </span>
                        <h2 className="text-[15px] font-semibold tracking-tight text-white">
                          Kinetic Design System
                        </h2>
                        <p className="text-[13px] leading-snug text-white/70">
                          Motion tokens and interactive primitives built for tactile web apps.
                        </p>
                        <span className="mt-auto pt-1.5 text-[11.5px] font-medium text-amber-300">
                          Design Systems &rarr;
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab("work")}
                        className="flex cursor-pointer flex-col gap-2 rounded-[18px] border border-white/12 bg-white/5 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 active:scale-[0.98]"
                      >
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                          02
                        </span>
                        <h2 className="text-[15px] font-semibold tracking-tight text-white">
                          Spatial Commerce
                        </h2>
                        <p className="text-[13px] leading-snug text-white/70">
                          Real-time WebGL product stage with 60 fps mobile interactions.
                        </p>
                        <span className="mt-auto pt-1.5 text-[11.5px] font-medium text-amber-300">
                          Three.js &middot; GLSL &rarr;
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab("about")}
                        className="flex cursor-pointer flex-col gap-2 rounded-[18px] border border-white/12 bg-white/5 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 active:scale-[0.98]"
                      >
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                          03
                        </span>
                        <h2 className="text-[15px] font-semibold tracking-tight text-white">
                          Dynamic Island Lab
                        </h2>
                        <p className="text-[13px] leading-snug text-white/70">
                          Scroll into projects below or tap the top pill to open quick contact.
                        </p>
                        <span className="mt-auto pt-1.5 text-[11.5px] font-medium text-amber-300">
                          Explore states &rarr;
                        </span>
                      </button>
                    </div>

                    {/* Scrollable Featured Projects (triggers Dynamic Island on scroll) */}
                    <div className="flex flex-col gap-4 border-t border-white/10 pt-6">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
                          Featured Projects &mdash; Scroll to sync Dynamic Island
                        </span>
                      </div>
                      {PROJECTS.map((proj) => (
                        <article
                          key={proj.id}
                          data-project-id={proj.id}
                          className="flex min-h-[185px] flex-col justify-between gap-4 rounded-[20px] border border-white/12 bg-white/[0.06] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:border-white/25 hover:bg-white/[0.09]"
                        >
                          <div>
                            <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                              {proj.idx}
                            </span>
                            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
                              {proj.title}
                            </h3>
                            <p className="mt-1.5 max-w-[54ch] text-[13.5px] leading-relaxed text-white/75">
                              {proj.desc}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs font-medium text-amber-300">
                              {proj.tag}
                            </span>
                            <button
                              type="button"
                              onClick={() => openProjectDemo(proj)}
                              className="liquid-glass--pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
                            >
                              <span>Live Demo</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}

                {activeTab === "work" ? (
                  <div className="flex flex-col gap-5">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                        Case Studies
                      </div>
                      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">
                        Selected work.
                      </h2>
                    </div>
                    <div className="flex flex-col gap-4">
                      {PROJECTS.map((proj) => (
                        <article
                          key={proj.id}
                          data-project-id={proj.id}
                          tabIndex={0}
                          className="flex min-h-[195px] flex-col justify-between gap-4 rounded-[20px] border border-white/12 bg-white/5 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:border-white/25 hover:bg-white/10"
                        >
                          <div>
                            <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                              {proj.idx}
                            </span>
                            <h3 className="mt-1.5 text-lg font-semibold text-white">
                              {proj.title}
                            </h3>
                            <p className="mt-1.5 max-w-[54ch] text-[13.5px] leading-relaxed text-white/70">
                              {proj.desc}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs font-medium text-amber-300">
                              {proj.tag}
                            </span>
                            <button
                              type="button"
                              onClick={() => openProjectDemo(proj)}
                              className="liquid-glass--pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
                            >
                              <span>Live Demo</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}

                {activeTab === "about" ? (
                  <div className="flex flex-col gap-5">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                        Background &amp; Dynamic Island Demo
                      </div>
                      <h2 className="mt-2 mb-2 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">
                        Built with craft.
                      </h2>
                      <p className="max-w-[48ch] text-[14.5px] leading-relaxed text-white/75">
                        Bridging product design and frontend engineering. Test every live
                        state of the top-center Dynamic Island below:
                      </p>
                    </div>

                    {/* Interactive Dynamic Island State Controls */}
                    <div className="rounded-[18px] border border-white/12 bg-white/5 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                      <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                        Live Dynamic Island State Triggers
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={collapse}
                          className="liquid-glass--pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/15 active:scale-95"
                        >
                          Idle Pill
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            trigger("loading", {
                              title: "Deploying build...",
                              subtitle: "Checking bundle & shaders",
                            })
                          }
                          className="liquid-glass--pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-white/15 active:scale-95"
                        >
                          Loading
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            trigger("success", {
                              title: "Deployed to edge",
                              subtitle: "Auto-collapses in 3.5s",
                              autoCollapseMs: 3500,
                            })
                          }
                          className="liquid-glass--pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-white/15 active:scale-95"
                        >
                          Success (Auto-collapse)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playMacStartupChime(reducedMotion);
                            trigger("media", {
                              title: "Mac Startup Chime",
                              subtitle: "F# Major · Synthesized",
                              autoCollapseMs: 4500,
                            });
                          }}
                          className="liquid-glass--pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-violet-200 hover:bg-white/15 active:scale-95"
                        >
                          Media + Chime
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            trigger("action", {
                              title: "Glass Preset Ready",
                              subtitle: "Tune diffusion & frost",
                              actionLabel: "Open",
                              onAction: () => {
                                setCcOpen(true);
                                collapse();
                              },
                            })
                          }
                          className="liquid-glass--pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-white/15 active:scale-95"
                        >
                          Action Prompt
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                      <div className="rounded-[18px] border border-white/12 bg-white/5 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                          FRONTEND &amp; MOTION
                        </span>
                        <h3 className="mt-1.5 text-[15px] font-semibold text-white">
                          Interface Engineering
                        </h3>
                        <p className="mt-1 text-[13px] leading-snug text-white/70">
                          TypeScript, React, Motion, Tailwind CSS, and Liquid Glass surfaces.
                        </p>
                      </div>
                      <div className="rounded-[18px] border border-white/12 bg-white/5 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                        <span className="text-[11px] font-semibold tracking-[0.12em] text-white/45">
                          GRAPHICS &amp; AUDIO
                        </span>
                        <h3 className="mt-1.5 text-[15px] font-semibold text-white">
                          Creative Coding
                        </h3>
                        <p className="mt-1 text-[13px] leading-snug text-white/70">
                          Three.js, GLSL shaders, Canvas 2D, and WebAudio synthesis.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeTab === "contact" ? (
                  <div className="flex flex-col gap-5">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                        Inquiries
                      </div>
                      <h2 className="mt-2 mb-2 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">
                        Let&rsquo;s build something memorable.
                      </h2>
                      <p className="max-w-[46ch] text-[14.5px] leading-relaxed text-white/75">
                        Open for select freelance projects, interactive launches, and
                        creative engineering collaborations.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/12 bg-white/5 px-4 py-3.5 text-sm text-white transition hover:-translate-y-0.5 hover:bg-white/12"
                      >
                        <span>Email (click to copy)</span>
                        <span className="text-[13px] text-white/60">blancocarlvincent@gmail.com</span>
                      </button>
                      <a
                        href="https://github.com/Vinjin2705"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/5 px-4 py-3.5 text-sm text-white transition hover:-translate-y-0.5 hover:bg-white/12"
                      >
                        <span>GitHub</span>
                        <span className="text-[13px] text-white/60">github.com/Vinjin2705 &#8599;</span>
                      </a>
                      <a
                        href="https://www.instagram.com/vin.cl/"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/5 px-4 py-3.5 text-sm text-white transition hover:-translate-y-0.5 hover:bg-white/12"
                      >
                        <span>Instagram</span>
                        <span className="text-[13px] text-white/60">@vin.cl &#8599;</span>
                      </a>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </main>

        {/* Bottom Floating Liquid Glass Dock */}
        <div
          className={`fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-35 transition-[opacity,transform] duration-500 ease-out ${
            phase === "desktop"
              ? "-translate-x-1/2 translate-y-0 opacity-100"
              : "-translate-x-1/2 translate-y-6 opacity-0"
          }`}
        >
          <nav
            aria-label="Application dock"
            className="dock flex items-center gap-1.5 rounded-[20px] px-2.5 pb-2.5 pt-2 md:gap-2 md:rounded-[24px] md:px-3 md:pb-3 md:pt-2.5"
          >
            {(
              [
                { id: "overview", label: "Overview", icon: "/icons/finder.png" },
                { id: "work", label: "Selected Work", icon: "/icons/apps.png" },
                { id: "about", label: "About & Stack", icon: "/icons/terminal.png" },
                { id: "contact", label: "Contact", icon: "/icons/mail.png" },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => selectTab(item.id)}
                  className="relative grid h-10 w-10 cursor-pointer place-items-center transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11"
                >
                  <img
                    src={item.icon}
                    alt=""
                    className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                  />
                  {active ? (
                    <span className="absolute -bottom-[7px] h-1 w-1 rounded-full bg-white/95" />
                  ) : null}
                </button>
              );
            })}

            <button
              type="button"
              id="dock-photobooth-btn"
              aria-label="Photo Booth"
              title="Photo Booth"
              onClick={() => {
                if (!photoBoothOpen) {
                  setPhotoBoothOpen(true);
                  setPhotoBoothMinimized(false);
                  setFocusedWindow("photobooth");
                } else if (photoBoothMinimized) {
                  setPhotoBoothMinimized(false);
                  setFocusedWindow("photobooth");
                } else if (focusedWindow !== "photobooth") {
                  setFocusedWindow("photobooth");
                } else {
                  setPhotoBoothMinimized(true);
                }
              }}
              className="relative grid h-10 w-10 cursor-pointer place-items-center transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11"
            >
              <img
                src="/icons/photobooth.png"
                alt=""
                className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
              />
              {photoBoothOpen ? (
                <span className="absolute -bottom-[7px] h-1 w-1 rounded-full bg-white/95" />
              ) : null}
            </button>

            <button
              type="button"
              id="dock-spotify-btn"
              aria-label="Spotify"
              title="Spotify"
              onClick={() => {
                setCapyMenuOpen(false);
                setCcOpen(false);
                if (!spotifyOpen) {
                  setSpotifyOpen(true);
                  setSpotifyMinimized(false);
                  setFocusedWindow("spotify");
                } else if (spotifyMinimized) {
                  setSpotifyMinimized(false);
                  setFocusedWindow("spotify");
                } else if (focusedWindow !== "spotify") {
                  setFocusedWindow("spotify");
                } else {
                  setSpotifyMinimized(true);
                }
              }}
              className="relative grid h-10 w-10 cursor-pointer place-items-center transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11"
            >
              <svg
                viewBox="0 0 64 64"
                aria-hidden="true"
                className="h-[88%] w-[88%] drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
              >
                <defs>
                  <linearGradient id="spotify-dock-bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2ee56e" />
                    <stop offset="100%" stopColor="#169c46" />
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#spotify-dock-bg)" />
                <path
                  d="M17.5 25.5c9.6-2.9 21.8-2.3 29.8 1.9"
                  fill="none"
                  stroke="#0b140d"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d="M20.2 34c7.9-2.2 17.5-1.7 24.1 1.7"
                  fill="none"
                  stroke="#0b140d"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
                <path
                  d="M22.8 41.8c6-1.5 13.1-1.1 18.2 1.4"
                  fill="none"
                  stroke="#0b140d"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                />
              </svg>
              {spotifyOpen ? (
                <span className="absolute -bottom-[7px] h-1 w-1 rounded-full bg-white/95" />
              ) : null}
            </button>

            <button
              type="button"
              id="dock-safari-btn"
              aria-label="Safari"
              title="Safari (Projects)"
              onClick={() => {
                setCapyMenuOpen(false);
                setCcOpen(false);
                if (!safariOpen) {
                  setSafariOpen(true);
                  setSafariMinimized(false);
                  setFocusedWindow("safari");
                } else if (safariMinimized) {
                  setSafariMinimized(false);
                  setFocusedWindow("safari");
                } else if (focusedWindow !== "safari") {
                  setFocusedWindow("safari");
                } else {
                  setSafariMinimized(true);
                }
              }}
              className="relative grid h-10 w-10 cursor-pointer place-items-center transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11"
            >
              <svg
                viewBox="0 0 64 64"
                aria-hidden="true"
                className="h-[88%] w-[88%] drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
              >
                <defs>
                  <linearGradient id="safari-dock-bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#safari-dock-bg)" />
                <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.4" />
                <polygon points="32,14 36,32 32,30 28,32" fill="#ef4444" transform="rotate(42 32 32)" />
                <polygon points="32,50 36,32 32,34 28,32" fill="#ffffff" transform="rotate(42 32 32)" />
              </svg>
              {safariOpen ? (
                <span className="absolute -bottom-[7px] h-1 w-1 rounded-full bg-white/95" />
              ) : null}
            </button>

            <div className="mx-0.5 h-7 w-px bg-white/20" aria-hidden="true" />

            <button
              type="button"
              id="dock-settings-btn"
              aria-label="System Settings"
              title="System Settings"
              onClick={() => {
                setCapyMenuOpen(false);
                setCcOpen(false);
                if (!settingsOpen) {
                  setSettingsOpen(true);
                  setSettingsMinimized(false);
                  setFocusedWindow("settings");
                } else if (settingsMinimized) {
                  setSettingsMinimized(false);
                  setFocusedWindow("settings");
                } else if (focusedWindow !== "settings") {
                  setFocusedWindow("settings");
                } else {
                  setSettingsMinimized(true);
                }
              }}
              className="relative grid h-10 w-10 cursor-pointer place-items-center transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11"
            >
              <img
                src="/icons/settings.png"
                alt=""
                className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
              />
              {settingsOpen ? (
                <span className="absolute -bottom-[7px] h-1 w-1 rounded-full bg-white/95" />
              ) : null}
            </button>

            <button
              type="button"
              aria-label="Replay Boot Chime"
              title="Restart & Play Chime"
              onClick={runBootSequence}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_14px_rgba(0,0,0,0.3)] transition duration-200 hover:-translate-y-1.5 hover:scale-110 active:scale-95 md:h-11 md:w-11 md:rounded-[13px]"
            >
              <img
                src="/capybara-logo.png"
                alt=""
                className="h-6 w-6 object-contain drop-shadow-[0_0_4px_rgba(255,255,255,0.4)]"
              />
            </button>
          </nav>
        </div>

        {/* Safari Browser Window with Project Shortcuts */}
        <SafariWindow
          open={safariOpen}
          minimized={safariMinimized}
          focused={focusedWindow === "safari"}
          initialUrl={safariUrl}
          onFocus={() => setFocusedWindow("safari")}
          onMinimize={() => setSafariMinimized(true)}
          onClose={() => {
            setSafariOpen(false);
            setSafariMinimized(false);
          }}
        />

        {/* MacBook Photo Booth Camera Window (Pics Only) */}
        <PhotoBoothWindow
          open={photoBoothOpen}
          minimized={photoBoothMinimized}
          focused={focusedWindow === "photobooth"}
          onFocus={() => setFocusedWindow("photobooth")}
          onMinimize={() => setPhotoBoothMinimized(true)}
          onClose={() => {
            setPhotoBoothOpen(false);
            setPhotoBoothMinimized(false);
          }}
          reducedMotion={reducedMotion}
        />

        {/* Spotify Embed & Dynamic Island Media Player */}
        <SpotifyWindow
          open={spotifyOpen}
          minimized={spotifyMinimized}
          focused={focusedWindow === "spotify"}
          onFocus={() => setFocusedWindow("spotify")}
          onMinimize={() => setSpotifyMinimized(true)}
          onClose={() => {
            setSpotifyOpen(false);
            setSpotifyMinimized(false);
            setBackgroundMedia(null);
          }}
          controllerRef={spotifyControllerRef}
          onPlaybackChange={(info: SpotifyPlaybackInfo) => {
            const nextPayload = {
              title: info.title,
              subtitle: info.isPlaying ? info.subtitle : `${info.subtitle} · Paused`,
              artworkUrl: info.artworkUrl,
              positionMs: info.positionMs,
              durationMs: info.durationMs,
              isPlaying: info.isPlaying,
              onTogglePlay:
                info.onTogglePlay ?? (() => spotifyControllerRef.current?.togglePlay()),
              onPrevTrack: info.onPrevTrack,
              onNextTrack: info.onNextTrack,
              onSeekTo: info.onSeekTo,
              onOpenMedia: () => {
                setSpotifyOpen(true);
                setSpotifyMinimized(false);
                setFocusedWindow("spotify");
              },
            };

            if (info.isPlaying) {
              setBackgroundMedia(nextPayload);
            } else {
              setBackgroundMedia(null);
            }
          }}
        />

        {/* macOS System Settings (Wallpaper, Appearance, Boot & Sound) */}
        <SystemSettingsWindow
          open={settingsOpen}
          minimized={settingsMinimized}
          focused={focusedWindow === "settings"}
          onFocus={() => setFocusedWindow("settings")}
          onMinimize={() => setSettingsMinimized(true)}
          onClose={() => {
            setSettingsOpen(false);
            setSettingsMinimized(false);
          }}
          wallpapers={wallpapers}
          activeWallpaperId={activeWallpaper.id}
          onSelectWallpaper={(wp) => setActiveWallpaperId(wp.id)}
          onUploadWallpaper={handleUploadWallpaper}
          themeMode={themeMode}
          onChangeThemeMode={setThemeMode}
          accentColor={accentColor}
          onChangeAccentColor={setAccentColor}
          glassBlur={glassBlur}
          onChangeGlassBlur={setGlassBlur}
          glassTint={glassTint}
          onChangeGlassTint={setGlassTint}
          onResetGlass={() => {
            setGlassBlur(28);
            setGlassTint(34);
            setThemeMode("dark");
            setAccentColor("#f59e42");
          }}
          onReplayBoot={runBootSequence}
        />

        {/* Live Demo Preview Sheet (launched from Dynamic Island or project card) */}
        {demoProject ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${demoProject.title} live preview`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setDemoProject(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass w-full max-w-lg rounded-[26px] p-6 text-white"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-amber-300">
                    {demoProject.idx}
                  </span>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight">
                    {demoProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoProject(null)}
                  aria-label="Close demo preview"
                  className="cursor-pointer rounded-full bg-white/10 p-2 text-white/75 hover:bg-white/20 hover:text-white transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                {demoProject.demoSummary}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-xs text-white/55">{demoProject.tag}</span>
                <button
                  type="button"
                  onClick={() => setDemoProject(null)}
                  className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black hover:bg-white/90 active:scale-95 transition"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
