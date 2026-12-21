type DataLayerObject = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

function isPlaceholderId(id: string): boolean {
  const normalized = id.trim().toUpperCase();
  return (
    normalized.length === 0 ||
    normalized.includes("XXXX") ||
    normalized === "123456789012345" ||
    normalized === "YOUR_GTM_ID" ||
    normalized === "YOUR_GA4_ID"
  );
}

export function isConfiguredTrackingId(
  id: string | undefined,
  kind: "gtm" | "ga4" | "meta",
): boolean {
  if (!id || isPlaceholderId(id)) return false;
  if (kind === "gtm") return /^GTM-[A-Z0-9]+$/i.test(id);
  if (kind === "ga4") return /^G-[A-Z0-9]+$/i.test(id);
  return /^\d{8,}$/.test(id);
}

export function ensureDataLayer(): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
}

export function pushDataLayer(payload: DataLayerObject): void {
  if (typeof window === "undefined") return;
  ensureDataLayer();
  window.dataLayer?.push(payload);
}

let gtmOwnsGa4Events = false;
let lastDataLayerPageView = "";
let lastGtagPageView = "";
let lastMetaPageView = "";

export function trackEvent(
  eventName: string,
  params: DataLayerObject = {},
): void {
  if (typeof window === "undefined") return;

  pushDataLayer({
    event: eventName,
    ...params,
  });

  // GTM already forwards these dataLayer events to GA4. A direct gtag call
  // would record the same lead, submit, or section view a second time.
  if (!gtmOwnsGa4Events && typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}

export function loadGTM(gtmId: string): void {
  if (!isConfiguredTrackingId(gtmId, "gtm") || typeof window === "undefined") {
    return;
  }

  const flagKey = `gtm_${gtmId}`;
  if ((window as unknown as Record<string, unknown>)[flagKey]) {
    gtmOwnsGa4Events = true;
    return;
  }
  (window as unknown as Record<string, unknown>)[flagKey] = true;
  gtmOwnsGa4Events = true;

  ensureDataLayer();
  window.dataLayer?.push({
    "gtm.start": new Date().getTime(),
    event: "gtm.js",
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${gtmId}`;
  document.head.appendChild(script);
}

export function loadGA4(measurementId: string): void {
  if (
    !isConfiguredTrackingId(measurementId, "ga4") ||
    typeof window === "undefined"
  ) {
    return;
  }

  const flagKey = `ga4_${measurementId}`;
  if ((window as unknown as Record<string, unknown>)[flagKey]) return;
  (window as unknown as Record<string, unknown>)[flagKey] = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  ensureDataLayer();
  function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  }
  window.gtag = gtag;

  gtag("js", new Date());
  // Page views are sent once from trackPageView after gtag exists.
  gtag("config", measurementId, {
    send_page_view: false,
    page_path: window.location.pathname + window.location.search,
  });
}

export function loadMetaPixel(pixelId: string): void {
  if (
    !isConfiguredTrackingId(pixelId, "meta") ||
    typeof window === "undefined"
  ) {
    return;
  }

  const flagKey = `fbq_${pixelId}`;
  if ((window as unknown as Record<string, unknown>)[flagKey]) return;
  (window as unknown as Record<string, unknown>)[flagKey] = true;

  const fbq = function (...args: unknown[]) {
    const fn = fbq as unknown as {
      callMethod?: (...a: unknown[]) => void;
      queue: unknown[];
    };
    if (fn.callMethod) {
      fn.callMethod(...args);
    } else {
      fn.queue.push(args);
    }
  } as unknown as ((...args: unknown[]) => void) & {
    push: (...args: unknown[]) => void;
    loaded: boolean;
    version: string;
    queue: unknown[];
    callMethod?: (...args: unknown[]) => void;
  };

  if (!window.fbq) {
    window.fbq = fbq;
  }

  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  window.fbq?.("init", pixelId);
}

export function trackPageView(path: string): void {
  if (typeof window === "undefined") return;

  const normalized = path.toLowerCase();
  const pageType = normalized.includes("/horeca/gracias")
    ? "thank_you"
    : normalized.includes("/horeca")
      ? "landing_horeca"
      : "site";

  if (lastDataLayerPageView !== path) {
    lastDataLayerPageView = path;
    pushDataLayer({
      event: "pageview",
      page: path,
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
      page_type: pageType,
    });
  }

  // GTM does not emit GA4 page_view in this container, so direct GA4 still owns it.
  // Send it once per path, including the re-emit after gtag finishes loading.
  if (typeof window.gtag === "function" && lastGtagPageView !== path) {
    lastGtagPageView = path;
    window.gtag("event", "page_view", {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
      page_type: pageType,
    });
  }

  if (typeof window.fbq === "function" && lastMetaPageView !== path) {
    lastMetaPageView = path;
    window.fbq("track", "PageView");
  }
}

export type LandingSectionId =
  | "hero"
  | "brands"
  | "form_mobile"
  | "stanislaus"
  | "simplot"
  | "ventura"
  | "testimonials"
  | "coverage"
  | "footer"
  | "thank_you";

/**
 * One-shot gate so `/horeca/gracias` only fires destination conversions after a
 * real form success in this tab. Prevents Ads/GA inflation from back/forward,
 * refresh, or direct URL visits (leads are still only created on API submit).
 */
const HORECA_THANK_YOU_CONVERSION_KEY = "horeca_thank_you_conversion_pending";
let horecaThankYouConversionPending = false;

export function armHorecaThankYouConversion(): void {
  if (typeof window === "undefined") return;
  horecaThankYouConversionPending = true;
  try {
    sessionStorage.setItem(
      HORECA_THANK_YOU_CONVERSION_KEY,
      String(Date.now()),
    );
  } catch {
    // sessionStorage may be unavailable; in-memory flag still covers SPA redirect
  }
}

function consumeHorecaThankYouConversion(): boolean {
  if (typeof window === "undefined") return false;

  let fromStorage = false;
  try {
    if (sessionStorage.getItem(HORECA_THANK_YOU_CONVERSION_KEY) != null) {
      sessionStorage.removeItem(HORECA_THANK_YOU_CONVERSION_KEY);
      fromStorage = true;
    }
  } catch {
    // Ignore storage errors; fall back to in-memory flag below.
  }

  const armed = fromStorage || horecaThankYouConversionPending;
  horecaThankYouConversionPending = false;
  return armed;
}

/**
 * Destination conversion for `/horeca/gracias` (Ads / GTM / Meta).
 * Returns true only when a pending form-success token was consumed.
 */
export function trackThankYouPage(): boolean {
  if (typeof window === "undefined") return false;
  if (!consumeHorecaThankYouConversion()) return false;

  const path = window.location.pathname + window.location.search;
  const params = {
    page_type: "thank_you",
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
    form_id: "lead_horeca",
    form_name: "Solicitud HORECA",
  };

  trackEvent("thank_you_page_view", params);
  trackEvent("conversion", {
    ...params,
    conversion_id: "horeca_lead",
  });

  if (typeof window.fbq === "function") {
    window.fbq("track", "CompleteRegistration", {
      content_name: "HORECA Lead Thank You",
      status: true,
    });
  }

  return true;
}

export function trackSectionView(
  sectionId: LandingSectionId | string,
  extra: DataLayerObject = {},
): void {
  trackEvent("section_view", {
    section_id: sectionId,
    section_name: sectionId,
    page_type: "landing_horeca",
    ...extra,
  });
}

export function trackCtaClick(
  ctaId: string,
  extra: DataLayerObject = {},
): void {
  trackEvent("cta_click", {
    cta_id: ctaId,
    page_type: "landing_horeca",
    ...extra,
  });
}

export interface LeadFormTrackingContext {
  formId?: string;
  formName?: string;
  businessType?: string;
  productInterest?: string;
  state?: string;
}

export function trackFormStart(ctx: LeadFormTrackingContext = {}): void {
  trackEvent("form_start", {
    form_id: ctx.formId ?? "lead_horeca",
    form_name: ctx.formName ?? "Solicitud HORECA",
    page_type: "landing_horeca",
  });
}

export function trackFormSubmitAttempt(
  ctx: LeadFormTrackingContext = {},
): void {
  trackEvent("form_submit", {
    form_id: ctx.formId ?? "lead_horeca",
    form_name: ctx.formName ?? "Solicitud HORECA",
    page_type: "landing_horeca",
    business_type: ctx.businessType,
    product_interest: ctx.productInterest,
    lead_state: ctx.state,
  });

  trackCtaClick("lead_form_submit", {
    form_id: ctx.formId ?? "lead_horeca",
  });
}

export function trackFormSuccess(ctx: LeadFormTrackingContext = {}): void {
  const params = {
    form_id: ctx.formId ?? "lead_horeca",
    form_name: ctx.formName ?? "Solicitud HORECA",
    page_type: "landing_horeca",
    business_type: ctx.businessType,
    product_interest: ctx.productInterest,
    lead_state: ctx.state,
  };

  // Arms a one-shot token consumed on `/horeca/gracias` for destination conversions.
  armHorecaThankYouConversion();

  trackEvent("generate_lead", params);
  trackEvent("form_submit_success", params);

  if (typeof window.fbq === "function") {
    window.fbq("track", "Lead", {
      content_name: params.form_name,
      status: true,
    });
  }
}

export function trackFormError(
  ctx: LeadFormTrackingContext & { errorMessage?: string } = {},
): void {
  trackEvent("form_submit_error", {
    form_id: ctx.formId ?? "lead_horeca",
    form_name: ctx.formName ?? "Solicitud HORECA",
    page_type: "landing_horeca",
    business_type: ctx.businessType,
    product_interest: ctx.productInterest,
    lead_state: ctx.state,
    error_message: ctx.errorMessage,
  });
}
