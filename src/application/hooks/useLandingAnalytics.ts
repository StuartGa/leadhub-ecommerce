import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import {
  isConfiguredTrackingId,
  loadGA4,
  loadGTM,
  loadMetaPixel,
  trackPageView,
} from "../services/trackingService";
import { isHorecaPath } from "../utils/isHorecaPath";

/**
 * Loads GTM/GA4/Meta when the user consents, or automatically on /horeca
 * (cookie banner is hidden on that landing, so measurement must still run).
 */
export function useLandingAnalytics(
  canUseAnalytics: boolean,
  canUseMarketing: boolean,
): void {
  const { pathname, search } = useLocation();
  const forceLandingMeasurement = isHorecaPath(pathname);

  useEffect(() => {
    const gtmId = import.meta.env.VITE_GTM_ID as string | undefined;
    const ga4Id = import.meta.env.VITE_GA4_ID as string | undefined;
    const metaPixelId = import.meta.env.VITE_META_PIXEL_ID as string | undefined;

    const enableAnalytics = canUseAnalytics || forceLandingMeasurement;
    const enableMarketing = canUseMarketing || forceLandingMeasurement;

    if (enableAnalytics) {
      if (isConfiguredTrackingId(gtmId, "gtm") && gtmId) loadGTM(gtmId);
      if (isConfiguredTrackingId(ga4Id, "ga4") && ga4Id) loadGA4(ga4Id);
      // Re-emit after tags bootstrap so the first hit is not lost to a race.
      trackPageView(pathname + search);
    }

    if (enableMarketing) {
      if (isConfiguredTrackingId(metaPixelId, "meta") && metaPixelId) {
        loadMetaPixel(metaPixelId);
      }
    }
  }, [
    canUseAnalytics,
    canUseMarketing,
    forceLandingMeasurement,
    pathname,
    search,
  ]);
}
