import type { Webinar } from "@/types";
import { resolveSessions } from "@/lib/webinar-workflow/time";

function parseMs(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Compute the effective start and completion timestamps (in epoch ms) for a webinar
 * using its live schedule, workflow sessions, and duration.
 */
export function getWebinarTimeBounds(webinar: Webinar): { startMs: number | null; endMs: number | null } {
  const defaultDurationMs = Math.max(1, webinar.workflow?.schedules?.durationMinutes ?? 60) * 60_000;
  const sessions = webinar.workflow?.schedules ? resolveSessions(webinar.workflow.schedules).filter((s) => s.status !== "cancelled") : [];

  if (sessions.length > 0) {
    let earliestStart: number | null = null;
    let latestEnd: number | null = null;
    for (const s of sessions) {
      const sStart = parseMs(s.startsAt);
      if (sStart === null) continue;
      const sEnd = parseMs(s.endsAt) ?? sStart + defaultDurationMs;
      if (earliestStart === null || sStart < earliestStart) earliestStart = sStart;
      if (latestEnd === null || sEnd > latestEnd) latestEnd = sEnd;
    }
    if (earliestStart !== null) {
      return { startMs: earliestStart, endMs: latestEnd };
    }
  }

  const startMs = parseMs(webinar.schedule?.startsAt);
  const explicitEndMs = parseMs(webinar.schedule?.endsAt);
  const endMs = explicitEndMs ?? (startMs !== null ? startMs + defaultDurationMs : null);
  return { startMs, endMs };
}

export function isPastWebinar(webinar: Webinar, now: Date = new Date()): boolean {
  if (webinar.status === "completed") return true;
  if (webinar.status === "draft" || webinar.status === "paused") return false;
  // Evergreen/on-demand webinars stay active while scheduled unless explicitly completed.
  if (webinar.type === "evergreen" || webinar.type === "on_demand") return false;
  const { endMs } = getWebinarTimeBounds(webinar);
  return endMs !== null && endMs <= now.getTime();
}

export function isUpcomingWebinar(webinar: Webinar, now: Date = new Date()): boolean {
  if (webinar.status !== "scheduled" && webinar.status !== "live") {
    return false;
  }
  return !isPastWebinar(webinar, now);
}

export function partitionWebinarsBySchedule(
  webinars: Webinar[],
  now: Date = new Date(),
): { upcoming: Webinar[]; past: Webinar[] } {
  const upcoming = webinars
    .filter((w) => isUpcomingWebinar(w, now))
    .sort((a, b) => (getWebinarTimeBounds(a).startMs ?? 0) - (getWebinarTimeBounds(b).startMs ?? 0));

  const past = webinars
    .filter((w) => isPastWebinar(w, now))
    .sort((a, b) => (getWebinarTimeBounds(b).endMs ?? 0) - (getWebinarTimeBounds(a).endMs ?? 0));

  return { upcoming, past };
}
