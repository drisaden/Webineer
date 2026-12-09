"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Copy, ExternalLink, Link2, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyField } from "../form-controls";

interface PostPublishModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  status: string;
  webinarId: string | null;
  slug: string | null;
  registrationUrl: string;
  onGetEmbedCodes: () => void;
}

export function PostPublishModal({
  open,
  onClose,
  title,
  status,
  webinarId,
  slug,
  registrationUrl,
  onGetEmbedCodes,
}: PostPublishModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [shortUrl, setShortUrl] = useState<string>("");
<<<<<<< HEAD
  const [shortError, setShortError] = useState<string | null>(null);
  const shortLoading = Boolean(open && webinarId && !shortUrl && !shortError);
=======
  const [shortLoading, setShortLoading] = useState(false);
  const [shortError, setShortError] = useState<string | null>(null);
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedFallback, setCopiedFallback] = useState(false);

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Lock body scroll, manage focus, and handle Escape key.
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => dialogRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  // Fetch or create the short link when the modal opens.
  useEffect(() => {
    if (!open || !webinarId || shortUrl) return;
    let cancelled = false;
<<<<<<< HEAD
=======
    setShortLoading(true);
    setShortError(null);
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
    fetch(`/api/webinars/${webinarId}/short-link`, { method: "POST" })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { link?: { url?: string }; error?: string };
        if (cancelled) return;
        if (!res.ok || !body.link?.url) {
          setShortError(body.error ?? "Short link is unavailable right now.");
          return;
        }
<<<<<<< HEAD
        setShortError(null);
=======
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
        setShortUrl(body.link.url);
      })
      .catch(() => {
        if (!cancelled) setShortError("Short link is unavailable right now.");
<<<<<<< HEAD
=======
      })
      .finally(() => {
        if (!cancelled) setShortLoading(false);
>>>>>>> 64af568cd7d091ba386dde871e642b3ce89d7367
      });
    return () => {
      cancelled = true;
    };
  }, [open, webinarId, shortUrl]);

  if (!open) return null;

  const shareTarget = shortUrl || registrationUrl;

  const copyFallbackLink = async () => {
    if (!shareTarget) return;
    try {
      await navigator.clipboard.writeText(shareTarget);
      setCopiedFallback(true);
      setShareFeedback("Share link copied to clipboard.");
      window.setTimeout(() => {
        setCopiedFallback(false);
        setShareFeedback(null);
      }, 2200);
    } catch {
      setShareFeedback("Copy failed. Please copy the link from the field above.");
    }
  };

  const handleShare = async () => {
    if (!shareTarget) return;
    if (canNativeShare) {
      try {
        await navigator.share({
          title: title || "Join my webinar",
          text: `Register for ${title || "this webinar"}`,
          url: shareTarget,
        });
        setShareFeedback("Shared successfully.");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyFallbackLink();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091224]/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-publish-modal-title"
        tabIndex={-1}
        className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[1.75rem] border border-border bg-white p-6 shadow-2xl focus:outline-none md:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close publish confirmation modal"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl text-secondaryText hover:bg-mutedSurface hover:text-primaryText"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        <div className="flex items-start gap-3 pr-10">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAFBF5] text-[#0F7B52]">
            <CheckCircle2 className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="post-publish-modal-title" className="min-w-0 break-words text-xl font-semibold text-primaryText">
                {title || "Your webinar is published"}
              </h2>
              <Badge label={status} tone="success" />
            </div>
            <p className="mt-1 text-sm text-secondaryText">
              Registrations are open across your hosted page and embeddable widgets.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {registrationUrl && <CopyField label="Registration URL" value={registrationUrl} />}

          {shortUrl ? (
            <CopyField label="Short-link URL" value={shortUrl} />
          ) : (
            <div className="rounded-xl border border-border bg-[#F7F9FC] p-3 text-sm text-secondaryText">
              <span className="flex items-center gap-2 font-medium text-primaryText">
                <Link2 className="h-4 w-4 text-[#16D6B2]" aria-hidden />
                {shortLoading ? "Generating short-link URL…" : shortError ?? "Short-link URL"}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {shareTarget && (
              <Button type="button" variant="secondary" size="sm" onClick={() => void handleShare()}>
                {canNativeShare ? (
                  <>
                    <Share2 className="mr-2 h-4 w-4" aria-hidden /> Share
                  </>
                ) : copiedFallback ? (
                  <>
                    <Check className="mr-2 h-4 w-4 text-[#16A36A]" aria-hidden /> Copied share link
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" aria-hidden /> Copy share link
                  </>
                )}
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onGetEmbedCodes();
              }}
            >
              Get embed codes
            </Button>
            {webinarId && (
              <Button asChild variant="secondary" size="sm">
                <a href={`/dashboard/webinars/${webinarId}`}>Manage webinar</a>
              </Button>
            )}
            {slug && (
              <Button asChild size="sm">
                <a href={`/w/${slug}`} target="_blank" rel="noopener">
                  Open registration page <ExternalLink className="ml-2 h-4 w-4" aria-hidden />
                </a>
              </Button>
            )}
          </div>

          {shareFeedback && (
            <p role="status" className="text-xs font-medium text-[#0F7B52]">
              {shareFeedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
