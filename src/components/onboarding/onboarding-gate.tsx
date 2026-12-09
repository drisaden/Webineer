"use client";

import { useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { Monitor, X } from "lucide-react";
import { useViewer } from "@/components/auth/viewer-context";
import { OnboardingTour } from "./onboarding-tour";
import { PlanChooser, type PlanChoice } from "./plan-chooser";

const MOBILE_QUERY = "(max-width: 1023px)";

const subscribeMobile = (notify: () => void) => {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

const readMobile = () => window.matchMedia(MOBILE_QUERY).matches;

/**
 * First-run experience for the dashboard: the plan chooser comes first (new owners who haven't
 * picked a plan), then the product tour. `?tour=1` replays the tour on demand (desktop only).
 * On mobile viewports, the welcome guide is hidden while preserving the user's onboarding state.
 */
export function OnboardingGate({ plans, paymentsReady, testMode }: { plans: PlanChoice[]; paymentsReady: boolean; testMode: boolean }) {
  const viewer = useViewer();
  const replay = useSearchParams().get("tour") === "1";
  const onboarding = viewer?.onboarding;
  const isMobile = useSyncExternalStore<boolean | null>(subscribeMobile, readMobile, () => null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const hasWelcomeGuide = Boolean(onboarding?.needsPlanChoice || replay || onboarding?.showTour);
  if (!hasWelcomeGuide || isMobile === null) return null;

  if (isMobile) {
    if (noticeDismissed) return null;
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3 rounded-2xl border border-border bg-white/95 p-4 text-sm text-primaryText shadow-lg backdrop-blur lg:hidden"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF5FF] text-[#17294B]">
            <Monitor className="h-4 w-4" aria-hidden />
          </span>
          <p className="font-medium">Switch to desktop mode to view the welcome guide.</p>
        </div>
        <button
          type="button"
          onClick={() => setNoticeDismissed(true)}
          aria-label="Dismiss welcome guide notice"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-secondaryText hover:bg-mutedSurface hover:text-primaryText"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  }

  if (onboarding?.needsPlanChoice) return <PlanChooser plans={plans} paymentsReady={paymentsReady} testMode={testMode} />;
  if (replay) return <OnboardingTour persist={false} />;
  if (onboarding?.showTour) return <OnboardingTour persist />;
  return null;
}
