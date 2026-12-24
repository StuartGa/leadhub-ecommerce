import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import {
  isConfiguredTrackingId,
  loadGA4,
  loadGTM,
  trackPageView,
} from "../services/trackingService";
import { isHorecaPath } from "../utils/isHorecaPath";

/**
 * Loads GTM/GA4 when the user consents, or automatically on /horeca
 * (cookie banner is hidden on that landing, so measurement must still run).
 * Meta Pixel is installed only through GTM.
 */
export function useLandingAnalytics(canUseAnalytics: boolean): void {
  const { pathname, search } = useLocation();
  const forceLandingMeasurement = isHorecaPath(pathname);

  useEffect(() => {
    const gtmId = import.meta.env.VITE_GTM_ID as string | undefined;
    const ga4Id = import.meta.env.VITE_GA4_ID as string | undefined;

    const enableAnalytics = canUseAnalytics || forceLandingMeasurement;

    if (enableAnalytics) {
      if (isConfiguredTrackingId(gtmId, "gtm") && gtmId) loadGTM(gtmId);
      if (isConfiguredTrackingId(ga4Id, "ga4") && ga4Id) loadGA4(ga4Id);
      // Re-emit after tags bootstrap so the first hit is not lost to a race.
      trackPageView(pathname + search);
    }
  }, [canUseAnalytics, forceLandingMeasurement, pathname, search]);
}
