import { useEffect } from "react";

import {
  trackSectionView,
  type LandingSectionId,
} from "../services/trackingService";

const DEFAULT_THRESHOLD = 0.35;

/**
 * Fires `section_view` once per `[data-track-section]` when it enters the viewport.
 */
export function useSectionViewTracking(
  rootSelector = "[data-track-section]",
  threshold = DEFAULT_THRESHOLD,
): void {
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const seen = new Set<string>();
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(rootSelector),
    );

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const sectionId = el.dataset.trackSection;
          if (!sectionId || seen.has(sectionId)) continue;
          seen.add(sectionId);
          trackSectionView(sectionId as LandingSectionId, {
            section_label: el.dataset.trackLabel ?? sectionId,
          });
          observer.unobserve(el);
        }
      },
      { threshold, rootMargin: "0px 0px -10% 0px" },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [rootSelector, threshold]);
}
