import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";

import { lazyWithRetry } from "./application/utils/lazyWithRetry";
import { useLandingAnalytics } from "./application/hooks/useLandingAnalytics";
import { usePageTracking } from "./application/hooks/usePageTracking";
import { useTrackingConsent } from "./application/hooks/useTrackingConsent";
import { isHorecaPath } from "./application/utils/isHorecaPath";
import type { TrackingPreferences } from "./domain/types/tracking";
import { QuoteCartProvider } from "./application/contexts/QuoteCartContext";
import { CookieConsentBanner } from "./ui/components/tracking/CookieConsentBanner";
import { FloatingQuoteButton } from "./ui/components/common/FloatingQuoteButton";
import { FloatingWhatsAppButton } from "./ui/components/common/FloatingWhatsAppButton";
import { RouteErrorBoundary } from "./ui/components/common/RouteErrorBoundary";
import { ScrollToTop } from "./ui/components/common/ScrollToTop";

const HomePage = lazyWithRetry(() =>
  import("./ui/pages/HomePage").then((m) => ({ default: m.HomePage })),
);
const AboutPage = lazyWithRetry(() =>
  import("./ui/pages/AboutPage").then((m) => ({ default: m.AboutPage })),
);
const BrandsPage = lazyWithRetry(() =>
  import("./ui/pages/BrandsPage").then((m) => ({ default: m.BrandsPage })),
);
const ProductsPage = lazyWithRetry(() =>
  import("./ui/pages/ProductsPage").then((m) => ({ default: m.ProductsPage })),
);
const CategoryPage = lazyWithRetry(() =>
  import("./ui/pages/CategoryPage").then((m) => ({ default: m.CategoryPage })),
);
const ProductPage = lazyWithRetry(() =>
  import("./ui/pages/ProductPage").then((m) => ({ default: m.ProductPage })),
);
const ContactPage = lazyWithRetry(() =>
  import("./ui/pages/ContactPage").then((m) => ({ default: m.ContactPage })),
);
const QuotePage = lazyWithRetry(() =>
  import("./ui/pages/QuotePage").then((m) => ({ default: m.QuotePage })),
);
const CoveragePage = lazyWithRetry(() =>
  import("./ui/pages/CoveragePage").then((m) => ({ default: m.CoveragePage })),
);
const BlogPage = lazyWithRetry(() =>
  import("./ui/pages/BlogPage").then((m) => ({ default: m.BlogPage })),
);
const BlogPostPage = lazyWithRetry(() =>
  import("./ui/pages/BlogPostPage").then((m) => ({ default: m.BlogPostPage })),
);
const CareersPage = lazyWithRetry(() =>
  import("./ui/pages/CareersPage").then((m) => ({ default: m.CareersPage })),
);
const HorecaLandingPage = lazyWithRetry(() =>
  import("./ui/pages/HorecaLandingPage").then((m) => ({
    default: m.HorecaLandingPage,
  })),
);
const HorecaThankYouPage = lazyWithRetry(() =>
  import("./ui/pages/HorecaThankYouPage").then((m) => ({
    default: m.HorecaThankYouPage,
  })),
);
const NotFoundPage = lazyWithRetry(() =>
  import("./ui/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
    </div>
  );
}

function AppContent() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quienes-somos" element={<AboutPage />} />
          <Route path="/productos" element={<ProductsPage />} />
          <Route path="/productos/categoria/:categorySlug" element={<CategoryPage />} />
          <Route path="/marcas" element={<BrandsPage />} />
          <Route path="/cobertura" element={<CoveragePage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/trabaja-con-nosotros" element={<CareersPage />} />
          <Route path="/products/:productId" element={<ProductPage />} />
          <Route path="/cotizacion" element={<QuotePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/horeca" element={<HorecaLandingPage />} />
          <Route path="/horeca/gracias" element={<HorecaThankYouPage />} />
          {/* Legacy URLs from previous website / Google Search */}
          <Route path="/clientes" element={<Navigate to="/" replace />} />
          <Route path="/cliente" element={<Navigate to="/" replace />} />
          <Route path="/contacto" element={<Navigate to="/contact" replace />} />
          <Route path="/contacto/" element={<Navigate to="/contact" replace />} />
          <Route path="/nosotros" element={<Navigate to="/quienes-somos" replace />} />
          <Route path="/catalogo" element={<Navigate to="/productos" replace />} />
          <Route path="/cotizar" element={<Navigate to="/cotizacion" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

function AppShell({
  canUseAnalytics,
  canUseMarketing,
}: {
  canUseAnalytics: boolean;
  canUseMarketing: boolean;
}) {
  usePageTracking();
  useLandingAnalytics(canUseAnalytics, canUseMarketing);

  return (
    <>
      <ScrollToTop />
      <AppContent />
    </>
  );
}

function AppChrome({
  hasConsent,
  acceptAll,
  rejectAll,
  customize,
}: {
  hasConsent: boolean;
  acceptAll: () => void;
  rejectAll: () => void;
  customize: (preferences: TrackingPreferences) => void;
}) {
  const { pathname } = useLocation();
  const isHorecaLanding = isHorecaPath(pathname);

  return (
    <>
      {!isHorecaLanding && <FloatingWhatsAppButton />}
      {!isHorecaLanding && <FloatingQuoteButton />}
      {!hasConsent && !isHorecaLanding && (
        <CookieConsentBanner
          onAcceptAll={acceptAll}
          onRejectAll={rejectAll}
          onCustomize={customize}
        />
      )}
    </>
  );
}

function AppProviders() {
  const {
    acceptAll,
    rejectAll,
    customize,
    hasConsent,
    canUseAnalytics,
    canUseMarketing,
  } = useTrackingConsent();

  return (
    <QuoteCartProvider>
      <AppShell
        canUseAnalytics={canUseAnalytics}
        canUseMarketing={canUseMarketing}
      />
      <AppChrome
        hasConsent={hasConsent}
        acceptAll={acceptAll}
        rejectAll={rejectAll}
        customize={customize}
      />
    </QuoteCartProvider>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppProviders />
    </BrowserRouter>
  );
}
