import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Disc3, Loader2, Music2, Pause, Play, Radio, Search } from "lucide-react";

export interface SpotifyPlaybackInfo {
  isPlaying: boolean;
  title: string;
  subtitle: string;
  artworkUrl?: string;
  uri: string;
  positionMs: number;
  durationMs: number;
  onTogglePlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onSeekTo?: (targetSec: number) => void;
}

interface SearchTrackResult {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string;
  previewUrl: string;
  artworkUrl: string;
}

interface SpotifyOEmbedMeta {
  title: string;
  thumbnailUrl?: string;
}

const oEmbedCache = new Map<string, SpotifyOEmbedMeta>();

const playlistTracksCache = new Map<string, string[]>([
  [
    "spotify:playlist:6Cu95CAAPplxVPihSQPm4Q",
    [
      "spotify:track:6mapJIPnQ23RTAevUoE0DL",
      "spotify:track:31tf1qEai5o5f4r66Kd0pU",
      "spotify:track:4wH4dJgrsxONID6KS2tDQM",
      "spotify:track:2gam98EZKrF9XuOkU13ApN",
      "spotify:track:7cNz65PfCatRXoX7QtqM2A",
      "spotify:track:7lQ8MOhq6IN2w8EYcFNSUk",
      "spotify:track:1t47MgaiRLMnwIbp2rdsGn",
      "spotify:track:1f3yAtsJtY87CTmM8RLnxf",
      "spotify:track:2vXKRlJBXyOcvZYTdNeckS",
      "spotify:track:2Rb6nYmuLEblpq4KIAjngL",
    ],
  ],
]);

async function fetchPlaylistTracks(uri: string): Promise<string[]> {
  const cached = playlistTracksCache.get(uri);
  if (cached && cached.length > 0) return cached;
  if (!/^spotify:(playlist|album):[a-zA-Z0-9]+$/.test(uri)) return [];
  try {
    const res = await fetch(`/api/playlist-tracks?uri=${encodeURIComponent(uri)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { tracks?: string[] };
    const tracks = Array.isArray(data.tracks) ? data.tracks : [];
    if (tracks.length > 0) playlistTracksCache.set(uri, tracks);
    return tracks;
  } catch {
    return [];
  }
}

function spotifyUriToOpenUrl(uri: string): string | null {
  const match = uri.match(/^spotify:(track|album|playlist|episode|show):([a-zA-Z0-9]+)$/);
  if (!match) return null;
  return `https://open.spotify.com/${match[1]}/${match[2]}`;
}

async function fetchSpotifyOEmbed(uri: string): Promise<SpotifyOEmbedMeta | null> {
  const cached = oEmbedCache.get(uri);
  if (cached) return cached;
  const openUrl = spotifyUriToOpenUrl(uri);
  if (!openUrl) return null;
  try {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(openUrl)}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; thumbnail_url?: string };
    if (!data.title) return null;
    const meta: SpotifyOEmbedMeta = {
      title: data.title,
      thumbnailUrl: data.thumbnail_url,
    };
    oEmbedCache.set(uri, meta);
    return meta;
  } catch {
    return null;
  }
}

interface SpotifyPreset {
  id: string;
  title: string;
  subtitle: string;
  uri: string;
}

const SPOTIFY_PRESETS: SpotifyPreset[] = [
  {
    id: "vins-mix",
    title: "Vin’s Mix",
    subtitle: "Spotify · Vin’s playlist",
    uri: "spotify:playlist:6Cu95CAAPplxVPihSQPm4Q",
  },
  {
    id: "lofi-beats",
    title: "lofi beats",
    subtitle: "Spotify · Chill study & coding",
    uri: "spotify:playlist:37i9dQZF1DWWQRwui0ExPn",
  },
  {
    id: "night-rain",
    title: "Late Night Coding",
    subtitle: "Spotify · Electronic & ambient",
    uri: "spotify:playlist:37i9dQZF1DX5trt9iNuWmX",
  },
  {
    id: "mint",
    title: "mint",
    subtitle: "Spotify · Fresh dance & house",
    uri: "spotify:playlist:37i9dQZF1DX4dyzvuaRJ0n",
  },
  {
    id: "todays-top",
    title: "Today’s Top Hits",
    subtitle: "Spotify · Popular right now",
    uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M",
  },
];

interface SpotifyEmbedController {
  loadUri: (uri: string) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek?: (seconds: number) => void;
  restart?: () => void;
  destroy?: () => void;
  addListener: (
    event: "ready" | "playback_update",
    cb: (e: {
      data?: {
        isPaused?: boolean;
        isBuffering?: boolean;
        position?: number;
        duration?: number;
        playingURI?: string;
      };
    }) => void,
  ) => void;
}

interface SpotifyIFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number; theme?: string },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    __spotifyIFrameApi?: SpotifyIFrameAPI;
  }
}

function parseSpotifyInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^spotify:(track|album|playlist|episode|show):[a-zA-Z0-9]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (!url.hostname.includes("spotify.com")) return null;
    const match = url.pathname.match(/\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/);
    if (!match) return null;
    return `spotify:${match[1]}:${match[2]}`;
  } catch {
    return null;
  }
}

function formatMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0:00";
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface SpotifyWindowProps {
  open: boolean;
  minimized: boolean;
  focused: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onPlaybackChange: (info: SpotifyPlaybackInfo) => void;
  controllerRef: React.MutableRefObject<SpotifyEmbedController | null>;
}

export type { SpotifyEmbedController };

export function SpotifyWindow({
  open,
  minimized,
  focused,
  onFocus,
  onMinimize,
  onClose,
  onPlaybackChange,
  controllerRef,
}: SpotifyWindowProps) {
  const [selectedPreset, setSelectedPreset] = useState<SpotifyPreset>(SPOTIFY_PRESETS[0]);
  const [customInput, setCustomInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [embedReady, setEmbedReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [viewMode, setViewMode] = useState<"embed" | "search">("embed");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchTrackResult[]>([]);
  const [activeSearchTrack, setActiveSearchTrack] = useState<SearchTrackResult | null>(null);
  const [privateEmbedUri, setPrivateEmbedUri] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeSearchTrackRef = useRef<SearchTrackResult | null>(null);
  activeSearchTrackRef.current = activeSearchTrack;
  const playingUriRef = useRef<string>("");
  const playlistTracksRef = useRef<string[]>(
    playlistTracksCache.get(SPOTIFY_PRESETS[0].uri) ?? [],
  );

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 780 : false,
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  const activeMetaRef = useRef({
    title: selectedPreset.title,
    subtitle: selectedPreset.subtitle,
    uri: selectedPreset.uri,
  });
  activeMetaRef.current = {
    title: selectedPreset.title,
    subtitle: selectedPreset.subtitle,
    uri: selectedPreset.uri,
  };

  const onPlaybackChangeRef = useRef(onPlaybackChange);
  onPlaybackChangeRef.current = onPlaybackChange;

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth <= 780);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Load Spotify IFrame API once when Spotify app is opened
  useEffect(() => {
    if (!open || !mountRef.current) return;
    if (controllerRef.current) return;

    let cancelled = false;

    const initController = (IFrameAPI: SpotifyIFrameAPI) => {
      if (cancelled || !mountRef.current || controllerRef.current) return;
      mountRef.current.innerHTML = "";
      IFrameAPI.createController(
        mountRef.current,
        {
          uri: activeMetaRef.current.uri,
          width: "100%",
          height: 352,
          theme: "dark",
        },
        (controller) => {
          if (cancelled) {
            controller.destroy?.();
            return;
          }
          controllerRef.current = controller;

          controller.addListener("ready", () => {
            if (!cancelled) setEmbedReady(true);
          });

          controller.addListener("playback_update", (e) => {
            if (cancelled || !e?.data) return;
            const playing = e.data.isPaused === false;
            const pos = e.data.position ?? 0;
            const dur = e.data.duration ?? 0;
            const uri = e.data.playingURI ?? activeMetaRef.current.uri;
            playingUriRef.current = uri;
            setIsPlaying(playing);
            setPositionMs(pos);
            setDurationMs(dur);

            const emitPlayback = (meta?: SpotifyOEmbedMeta | null) => {
              if (cancelled) return;
              const songTitle = meta?.title ?? activeMetaRef.current.title;
              const subtitle =
                meta?.title && meta.title !== activeMetaRef.current.title
                  ? `Spotify · ${activeMetaRef.current.title}`
                  : activeMetaRef.current.subtitle;
              onPlaybackChangeRef.current({
                isPlaying: playing,
                title: songTitle,
                subtitle,
                artworkUrl: meta?.thumbnailUrl,
                uri,
                positionMs: pos,
                durationMs: dur,
                onTogglePlay: () => controllerRef.current?.togglePlay(),
                onPrevTrack: () => stepPresetRef.current(-1),
                onNextTrack: () => stepPresetRef.current(1),
                onSeekTo: (targetSec: number) => {
                  const maxSec = dur > 0 ? Math.floor(dur / 1000) : targetSec;
                  controllerRef.current?.seek?.(Math.min(maxSec, Math.max(0, targetSec)));
                },
              });
            };

            const cached = oEmbedCache.get(uri);
            if (cached) {
              emitPlayback(cached);
            } else {
              emitPlayback(null);
              void fetchSpotifyOEmbed(uri).then((meta) => {
                if (meta && !cancelled) emitPlayback(meta);
              });
            }
          });
        },
      );
    };

    if (window.__spotifyIFrameApi) {
      initController(window.__spotifyIFrameApi);
    } else {
      window.onSpotifyIframeApiReady = (api) => {
        window.__spotifyIFrameApi = api;
        initController(api);
      };
      if (!document.querySelector('script[src="https://open.spotify.com/embed/iframe-api/v1"]')) {
        const script = document.createElement("script");
        script.src = "https://open.spotify.com/embed/iframe-api/v1";
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [open, controllerRef]);

  // Clean up controller & preview audio when closed (not when minimized, so playback continues!)
  useEffect(() => {
    if (!open) {
      if (controllerRef.current) {
        controllerRef.current.destroy?.();
        controllerRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      setEmbedReady(false);
      setIsPlaying(false);
      setPositionMs(0);
      setDurationMs(0);
      setActiveSearchTrack(null);
    }
  }, [open, controllerRef]);

  const emitSearchPlayback = (track: SearchTrackResult, playing: boolean, posMs: number, durMs: number) => {
    onPlaybackChangeRef.current({
      isPlaying: playing,
      title: track.trackName,
      subtitle: track.artistName,
      artworkUrl: track.artworkUrl,
      uri: `itunes:track:${track.trackId}`,
      positionMs: posMs,
      durationMs: durMs,
      onTogglePlay: () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
          void audio.play().catch(() => { });
        } else {
          audio.pause();
        }
      },
      onPrevTrack: () => stepSearchTrackRef.current(-1),
      onNextTrack: () => stepSearchTrackRef.current(1),
      onSeekTo: (targetSec: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        const dur = Number.isFinite(audio.duration) ? audio.duration : 30;
        audio.currentTime = Math.min(dur, Math.max(0, targetSec));
      },
    });
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    void fetchPlaylistTracks(selectedPreset.uri).then((tracks) => {
      if (active && tracks.length > 0) {
        playlistTracksRef.current = tracks;
      }
    });
    return () => {
      active = false;
    };
  }, [open, selectedPreset.uri]);

  const stepPresetRef = useRef<(delta: -1 | 1) => void>(() => {});
  stepPresetRef.current = (delta: -1 | 1) => {
    const tracks = playlistTracksRef.current;
    if (tracks.length > 0) {
      const idx = tracks.indexOf(playingUriRef.current);
      const base = idx >= 0 ? idx : 0;
      const nextTrack = tracks[(base + delta + tracks.length) % tracks.length];
      playingUriRef.current = nextTrack;
      controllerRef.current?.loadUri(nextTrack);
      window.setTimeout(() => controllerRef.current?.play(), 280);
      return;
    }
    if (delta < 0) {
      controllerRef.current?.seek?.(0);
    }
  };

  const stepSearchTrackRef = useRef<(delta: -1 | 1) => void>(() => {});
  stepSearchTrackRef.current = (delta: -1 | 1) => {
    if (searchResults.length === 0) return;
    const idx = searchResults.findIndex((t) => t.trackId === activeSearchTrack?.trackId);
    const base = idx >= 0 ? idx : 0;
    const next = searchResults[(base + delta + searchResults.length) % searchResults.length];
    playSearchTrack(next);
  };

  const playSearchTrack = (track: SearchTrackResult) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeSearchTrack?.trackId === track.trackId && audio.src) {
      if (audio.paused) {
        controllerRef.current?.pause();
        void audio.play().catch(() => { });
      } else {
        audio.pause();
      }
      return;
    }

    controllerRef.current?.pause();
    setActiveSearchTrack(track);
    audio.src = track.previewUrl;
    audio.currentTime = 0;
    void audio.play().catch(() => { });
  };

  const handleSelectPreset = (preset: SpotifyPreset) => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    setActiveSearchTrack(null);
    setViewMode("embed");
    setSelectedPreset(preset);
    setInputError(null);
    setPrivateEmbedUri(null);
    void fetchSpotifyOEmbed(preset.uri).then((meta) => {
      if (!meta) {
        setPrivateEmbedUri(preset.uri);
      } else {
        setPrivateEmbedUri(null);
        controllerRef.current?.loadUri(preset.uri);
      }
    });
  };

  const handleLoadCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;

    const parsed = parseSpotifyInput(trimmed);
    if (parsed) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setActiveSearchTrack(null);
      setViewMode("embed");
      setInputError(null);
      const kind = parsed.split(":")[1] ?? "track";
      const nextPreset: SpotifyPreset = {
        id: parsed,
        title: `Custom Spotify ${kind.charAt(0).toUpperCase() + kind.slice(1)}`,
        subtitle: "Spotify Embed · Loaded from link",
        uri: parsed,
      };
      setSelectedPreset(nextPreset);
      setPrivateEmbedUri(null);
      setCustomInput("");
      void fetchSpotifyOEmbed(parsed).then((meta) => {
        if (!meta) {
          setPrivateEmbedUri(parsed);
          return;
        }
        setPrivateEmbedUri(null);
        controllerRef.current?.loadUri(parsed);
        setSelectedPreset((prev) =>
          prev.id === parsed ? { ...prev, title: meta.title, subtitle: "Spotify" } : prev,
        );
      });
      return;
    }

    // Otherwise run zero-key music search via iTunes Search API
    setSearching(true);
    setInputError(null);
    setViewMode("search");
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(trimmed)}&media=music&entity=song&limit=12`,
      );
      if (!res.ok) throw new Error("Search failed");
      const json = (await res.json()) as {
        results?: Array<{
          trackId?: number;
          trackName?: string;
          artistName?: string;
          collectionName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
        }>;
      };
      const tracks: SearchTrackResult[] = (json.results ?? [])
        .filter((r) => r.trackId && r.trackName && r.artistName && r.previewUrl)
        .map((r) => ({
          trackId: r.trackId!,
          trackName: r.trackName!,
          artistName: r.artistName!,
          collectionName: r.collectionName ?? "",
          previewUrl: r.previewUrl!,
          artworkUrl: (r.artworkUrl100 ?? "").replace("100x100bb", "300x300bb"),
        }));
      setSearchResults(tracks);
      if (tracks.length === 0) {
        setInputError(`No playable songs found for "${trimmed}".`);
      }
    } catch {
      setInputError("Could not search music right now. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) {
      e.preventDefault();
    }
  };

  const handleStartDrag = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || isMaximized || isNarrow) return;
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
      aria-label="Spotify"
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
      className={`liquid-glass fixed flex origin-bottom flex-col overflow-hidden text-white shadow-[0_30px_80px_rgba(0,0,0,0.65)] ${isDragging
          ? "transition-none"
          : "transition-[transform,translate,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
        } ${focused ? "z-30" : "z-20"} ${isMaximized
          ? "inset-3 bottom-20 top-10 rounded-[20px]"
          : "left-1/2 top-1/2 max-h-[calc(100dvh-112px)] w-[min(700px,calc(100vw-24px))] rounded-[22px]"
        } ${minimized ? "pointer-events-none opacity-0" : "scale-100 opacity-100"
        }`}
    >
      {/* Draggable Spotify Title Bar */}
      <div
        onPointerDown={handleStartDrag}
        title="Drag window"
        className="relative flex h-10 shrink-0 cursor-grab select-none items-center justify-between border-b border-white/12 bg-black/35 px-4 active:cursor-grabbing"
      >
        <div className="group flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Spotify"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#ff5f57] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            &times;
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-label="Minimize Spotify"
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
            aria-label="Toggle full Spotify"
            className="grid h-3 w-3 cursor-pointer place-items-center rounded-full bg-[#28c840] text-[9px] font-bold text-transparent transition group-hover:text-black/70 focus-visible:text-black/70"
          >
            +
          </button>
        </div>

        <div className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 text-xs font-semibold tracking-wide text-white/90">
          <span className="inline-block h-2 w-2 rounded-full bg-[#1DB954]" />
          <span>Spotify</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/60">
          {isPlaying ? (
            <span className="inline-flex items-center gap-1 text-[#1ed760]">
              <Radio className="h-3 w-3 motion-safe:animate-pulse" aria-hidden="true" />
              <span>Playing</span>
            </span>
          ) : (
            <span>{embedReady ? "Ready" : "Loading…"}</span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="macos-scroll flex flex-1 flex-col gap-3.5 overflow-y-auto bg-[#0b0e12]/80 p-4">
        {/* Preset Stations + Quick Playback Status */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SPOTIFY_PRESETS.map((preset) => {
              const active = selectedPreset.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${active
                      ? "bg-[#1DB954] text-black font-semibold shadow-[0_4px_14px_rgba(29,185,84,0.35)]"
                      : "bg-white/10 text-white/80 hover:bg-white/18 hover:text-white"
                    }`}
                >
                  <Music2 className="h-3 w-3" aria-hidden="true" />
                  <span>{preset.title}</span>
                </button>
              );
            })}
          </div>

          {embedReady || activeSearchTrack ? (
            <button
              type="button"
              onClick={() => {
                if (activeSearchTrack) {
                  playSearchTrack(activeSearchTrack);
                } else {
                  controllerRef.current?.togglePlay();
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#1ed760]" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#1ed760]" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
              {durationMs > 0 ? (
                <span className="ml-1 text-[11px] font-normal text-white/55">
                  {formatMs(positionMs)} / {formatMs(durationMs)}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>

        {/* Search Songs or Paste Spotify Link */}
        <form onSubmit={handleLoadCustom} className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-white/14 bg-white/8 px-3 py-1.5 focus-within:border-white/35">
            <Search className="h-3.5 w-3.5 shrink-0 text-white/55" aria-hidden="true" />
            <label htmlFor="spotify-uri-input" className="sr-only">
              Search any song or paste Spotify URL
            </label>
            <input
              id="spotify-uri-input"
              type="text"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search any song/artist or paste Spotify link..."
              className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-white/90 active:scale-95 disabled:opacity-60"
          >
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            <span>{customInput.trim().includes("spotify") ? "Load" : "Search"}</span>
          </button>
        </form>
        {inputError ? (
          <p className="text-[11px] text-rose-300">{inputError}</p>
        ) : null}

        {/* Hidden HTML5 Audio Element for Search Preview Playback */}
        <audio
          ref={audioRef}
          preload="none"
          onPlay={() => {
            const tr = activeSearchTrackRef.current;
            const audio = audioRef.current;
            if (!tr || !audio) return;
            const durMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 30000;
            const posMs = audio.currentTime * 1000;
            setIsPlaying(true);
            setPositionMs(posMs);
            setDurationMs(durMs);
            emitSearchPlayback(tr, true, posMs, durMs);
          }}
          onPause={() => {
            const tr = activeSearchTrackRef.current;
            const audio = audioRef.current;
            setIsPlaying(false);
            if (tr && audio) {
              const durMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 30000;
              emitSearchPlayback(tr, false, audio.currentTime * 1000, durMs);
            }
          }}
          onTimeUpdate={() => {
            const tr = activeSearchTrackRef.current;
            const audio = audioRef.current;
            if (!tr || !audio || audio.paused) return;
            const durMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 30000;
            const posMs = audio.currentTime * 1000;
            setPositionMs(posMs);
            setDurationMs(durMs);
            emitSearchPlayback(tr, true, posMs, durMs);
          }}
          onEnded={() => {
            const tr = activeSearchTrackRef.current;
            setIsPlaying(false);
            setPositionMs(0);
            if (tr) emitSearchPlayback(tr, false, 0, 30000);
          }}
        />

        {/* Search Results Panel */}
        {viewMode === "search" ? (
          <div className="flex min-h-[352px] flex-col gap-2 rounded-2xl border border-white/10 bg-[#121212] p-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white/80">
                {searching ? "Searching catalog…" : `${searchResults.length} song results`}
              </span>
              <button
                type="button"
                onClick={() => setViewMode("embed")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80 hover:bg-white/20 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                <span>Back to Spotify</span>
              </button>
            </div>

            <div className="macos-scroll flex max-h-[296px] flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
              {searchResults.map((track) => {
                const isCurrent = activeSearchTrack?.trackId === track.trackId;
                return (
                  <button
                    key={track.trackId}
                    type="button"
                    onClick={() => playSearchTrack(track)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${isCurrent
                        ? "bg-[#1DB954]/20 ring-1 ring-[#1DB954]/50"
                        : "bg-white/[0.04] hover:bg-white/10"
                      }`}
                  >
                    <img
                      src={track.artworkUrl}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                    />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div
                        className={`truncate text-xs font-semibold ${isCurrent ? "text-[#1ed760]" : "text-white"
                          }`}
                      >
                        {track.trackName}
                      </div>
                      <div className="truncate text-[11px] text-white/60">
                        {track.artistName}
                        {track.collectionName ? ` · ${track.collectionName}` : ""}
                      </div>
                    </div>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/12 text-white">
                      {isCurrent && isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-current text-[#1ed760]" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Official Spotify IFrame Embed Container */}
        <div
          className={`relative min-h-[352px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121212] ${viewMode === "search" ? "hidden" : ""
            }`}
        >
          {privateEmbedUri ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#121212]/95 p-6 text-center">
              <Music2 className="h-8 w-8 text-[#1DB954]" aria-hidden="true" />
              <div className="max-w-sm space-y-1">
                <div className="text-sm font-semibold text-white">
                  This Spotify playlist is currently Private
                </div>
                <p className="text-xs leading-relaxed text-white/60">
                  Spotify embeds only load public playlists. Open it in Spotify &rarr;{" "}
                  <span className="text-white/85">&middot;&middot;&middot; &rarr; Make public</span>, or switch to another station.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectPreset(SPOTIFY_PRESETS[0])}
                  className="cursor-pointer rounded-full bg-[#1DB954] px-4 py-1.5 text-xs font-semibold text-black transition hover:brightness-110"
                >
                  Play {SPOTIFY_PRESETS[0].title}
                </button>
                {spotifyUriToOpenUrl(privateEmbedUri) ? (
                  <a
                    href={spotifyUriToOpenUrl(privateEmbedUri)!}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    Open in Spotify &#8599;
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
          {!embedReady && !privateEmbedUri ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-white/55">
              <Disc3 className="h-6 w-6 motion-safe:animate-spin text-[#1DB954]" />
              <span>Connecting to Spotify player…</span>
            </div>
          ) : null}
          <div className="h-[352px] w-full">
            <div ref={mountRef} className="h-[352px] w-full" />
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-white/50">
          Search any song or artist for instant 30s previews synced with the Dynamic Island, or play your Spotify playlists above.
        </p>
      </div>
    </div>
  );
}
