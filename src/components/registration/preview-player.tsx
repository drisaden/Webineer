"use client";

import { useEffect, useRef, useState } from "react";
import { PlayCircle } from "lucide-react";
import { calculatePreviewLimitSeconds, formatPreviewDuration, type PreviewSource } from "@/lib/webinar-workflow/preview";

/* Minimal shapes of the two third-party player APIs we use (loaded from their own CDNs on demand). */
interface YouTubePlayer {
  getDuration(): number;
  getCurrentTime(): number;
  seekTo?(seconds: number, allowSeekAhead: boolean): void;
  pauseVideo(): void;
  destroy(): void;
}
interface YouTubeApi {
  Player: new (
    el: HTMLElement,
    options: { videoId: string; host?: string; playerVars?: Record<string, number | string>; events?: { onReady?: () => void; onStateChange?: (event: { data: number }) => void; onError?: () => void } },
  ) => YouTubePlayer;
}
interface VimeoPlayer {
  getDuration(): Promise<number>;
  setCurrentTime?(seconds: number): Promise<number>;
  pause(): Promise<void>;
  destroy(): Promise<void>;
  on(event: "timeupdate" | "seeked", handler: (data: { seconds: number }) => void): void;
}
interface VimeoApi {
  Player: new (el: HTMLElement, options: { id: number; byline?: boolean; title?: boolean; portrait?: boolean; dnt?: boolean }) => VimeoPlayer;
}
declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
    Vimeo?: VimeoApi;
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "1") resolve();
      else {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("load failed")));
      }
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.addEventListener("load", () => {
      script.dataset.loaded = "1";
      resolve();
    });
    script.addEventListener("error", () => reject(new Error("load failed")));
    document.head.appendChild(script);
  });
}

function loadYouTube(): Promise<YouTubeApi> {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    loadScript("https://www.youtube.com/iframe_api").catch(reject);
  });
}

/**
 * Plays a limited preview on the registration page: either a short clip the host supplied, or only
 * the first N% of the webinar video. When the limit is reached the player is removed and the
 * visitor is pointed at the registration form.
 */
export function PreviewPlayer({ source, title, ctaHref = "#register", ctaLabel = "Register to watch the full session" }: { source: PreviewSource; title: string; ctaHref?: string; ctaLabel?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const limited = source.percent < 100;
  const kind = source.kind;
  const percent = source.percent;
  const videoId = source.kind === "file" ? "" : source.videoId;
  const limitSeconds = durationSeconds !== null ? calculatePreviewLimitSeconds(durationSeconds, percent) : null;

  useEffect(() => {
    if (finished || kind === "file") return;
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const holder = document.createElement("div");
    holder.className = "h-full w-full";
    mount.appendChild(holder);

    if (kind === "youtube") {
      loadYouTube()
        .then((YT) => {
          if (cancelled) return;
          let timer: number | undefined;
          const enforceLimit = (player: YouTubePlayer) => {
            const duration = player.getDuration();
            if (duration > 0 && Number.isFinite(duration)) {
              setDurationSeconds(duration);
              const limit = calculatePreviewLimitSeconds(duration, percent);
              if (limited && limit !== null && player.getCurrentTime() >= limit) {
                player.seekTo?.(limit, true);
                player.pauseVideo();
                setFinished(true);
              }
            }
          };
          const player = new YT.Player(holder, {
            videoId,
            host: "https://www.youtube-nocookie.com",
            playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
            events: {
              onReady: () => {
                if (cancelled) return;
                const d = player.getDuration();
                if (d > 0 && Number.isFinite(d)) setDurationSeconds(d);
              },
              onError: () => {
                if (!cancelled) setFailed(true);
              },
              onStateChange: (event) => {
                // 0 = ended, 1 = playing, 3 = buffering
                if (event.data === 0) setFinished(true);
                if ((event.data === 1 || event.data === 3) && limited) {
                  enforceLimit(player);
                  if (!timer) {
                    timer = window.setInterval(() => enforceLimit(player), 200);
                  }
                }
              },
            },
          });
          cleanup = () => {
            if (timer) window.clearInterval(timer);
            try {
              player.destroy();
            } catch {
              /* already gone */
            }
          };
        })
        .catch(() => !cancelled && setFailed(true));
    } else {
      loadScript("https://player.vimeo.com/api/player.js")
        .then(() => {
          if (cancelled || !window.Vimeo) return;
          const player = new window.Vimeo.Player(holder, { id: Number(videoId), byline: false, title: false, portrait: false, dnt: true });
          let duration = 0;
          void player
            .getDuration()
            .then((d) => {
              if (cancelled) return;
              if (!Number.isFinite(d) || d <= 0) {
                if (limited) setFailed(true);
                return;
              }
              duration = d;
              setDurationSeconds(d);
            })
            .catch(() => {
              if (!cancelled && limited) setFailed(true);
            });
          const checkLimit = (seconds: number) => {
            if (duration <= 0) return;
            const limit = calculatePreviewLimitSeconds(duration, percent);
            if ((limited && limit !== null && seconds >= limit) || seconds >= duration - 0.3) {
              if (limited && limit !== null) void player.setCurrentTime?.(limit).catch(() => undefined);
              void player.pause();
              setFinished(true);
            }
          };
          player.on("timeupdate", ({ seconds }) => checkLimit(seconds));
          player.on("seeked", ({ seconds }) => checkLimit(seconds));
          cleanup = () => void player.destroy().catch(() => undefined);
        })
        .catch(() => !cancelled && setFailed(true));
    }

    return () => {
      cancelled = true;
      cleanup?.();
      holder.remove();
    };
  }, [finished, limited, kind, percent, videoId]);

  // Direct video files: load metadata first, stop accurately at the limit, and prevent seeking past it.
  useEffect(() => {
    if (finished || source.kind !== "file" || !limited) return;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.paused || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const limit = calculatePreviewLimitSeconds(video.duration, source.percent);
      if (limit !== null && video.currentTime >= limit) {
        video.pause();
        video.currentTime = limit;
        setFinished(true);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [finished, limited, source.kind, source.percent]);

  const enforceFileLimit = () => {
    const video = videoRef.current;
    if (!video || !limited) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const limit = calculatePreviewLimitSeconds(video.duration, source.percent);
    if (limit !== null && video.currentTime >= limit) {
      video.pause();
      video.currentTime = limit;
      setFinished(true);
    }
  };

  const onLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      if (limited) setFailed(true);
      return;
    }
    setDurationSeconds(video.duration);
  };

  return (
    <div className="preview-player relative aspect-video w-full overflow-hidden bg-[#111C2E]" data-preview-kind={source.kind} data-preview-percent={source.percent}>
      {finished ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <PlayCircle className="h-10 w-10 text-[#16D6B2]" aria-hidden />
          <p className="max-w-sm text-base font-medium text-white">That&apos;s the end of the preview.</p>
          <a href={ctaHref} className="rounded-2xl bg-[#16D6B2] px-5 py-3 text-sm font-semibold text-[#101B35]">
            {ctaLabel}
          </a>
        </div>
      ) : failed ? (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/70">
          {limited
            ? "Preview duration could not be detected for this video. You can still register below."
            : "The preview couldn't be loaded. You can still register below."}
        </div>
      ) : source.kind === "file" ? (
        <video
          ref={videoRef}
          src={source.url}
          title={title}
          className="h-full w-full"
          controls={limited ? durationSeconds !== null : true}
          playsInline
          preload="metadata"
          controlsList="nodownload"
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={enforceFileLimit}
          onSeeking={enforceFileLimit}
          onSeeked={enforceFileLimit}
          onError={() => setFailed(true)}
          onEnded={() => setFinished(true)}
        />
      ) : (
        <div ref={mountRef} className="h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
      )}
      {limited && !finished && !failed && (
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white">
          Preview · first {source.percent}%{limitSeconds !== null ? ` (${formatPreviewDuration(limitSeconds)})` : ""}
        </span>
      )}
    </div>
  );
}
