import { useEffect } from "react";

import {
  isConfiguredTrackingId,
  loadGA4,
  loadGTM,
  loadMetaPixel,
  trackPageView,
} from "../services/trackingService";

/**
 * Always bootstraps GTM + GA4 + Meta on HORECA routes, independent of cookie consent.
 * The landing hides the consent banner, so measurement cannot wait for Accept.
 */
export function useHorecaTrackingBootstrap(): void {
  useEffect(() => {
    const gtmId = import.meta.env.VITE_GTM_ID as string | undefined;
    const ga4Id = import.meta.env.VITE_GA4_ID as string | undefined;
    const metaPixelId = import.meta.env.VITE_META_PIXEL_ID as string | undefined;

    if (isConfiguredTrackingId(gtmId, "gtm") && gtmId) loadGTM(gtmId);
    if (isConfiguredTrackingId(ga4Id, "ga4") && ga4Id) loadGA4(ga4Id);
    if (isConfiguredTrackingId(metaPixelId, "meta") && metaPixelId) {
      loadMetaPixel(metaPixelId);
    }

    trackPageView(
      `${window.location.pathname}${window.location.search}`,
    );
  }, []);
}
