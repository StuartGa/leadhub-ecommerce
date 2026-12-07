import { useEffect } from "react";
import { Link } from "react-router-dom";

import { LOGO_COLOR } from "../../application/constants/assets";
import { WHATSAPP_PHONE_E164 } from "../../application/constants/contact";
import { LANDING_ASSETS } from "../../application/constants/landingAssets";
import { useDocumentTitle } from "../../application/hooks/useDocumentTitle";
import { useHorecaTrackingBootstrap } from "../../application/hooks/useHorecaTrackingBootstrap";
import { useSectionViewTracking } from "../../application/hooks/useSectionViewTracking";
import {
  trackCtaClick,
  trackThankYouPage,
} from "../../application/services/trackingService";
import { LandingFooter } from "../components/landing/LandingFooter";

const THANK_YOU_WHATSAPP_URL = `https://wa.me/${WHATSAPP_PHONE_E164.replace("+", "")}?text=${encodeURIComponent(
  "Hola, acabo de enviar una solicitud en la landing HORECA y me gustaría dar seguimiento.",
)}`;

export function HorecaThankYouPage() {
  useDocumentTitle(
    "¡Gracias! | San Patric HORECA",
    "Recibimos tu solicitud. Un asesor de Alimentos Convenientes se pondrá en contacto contigo pronto.",
    "/horeca/gracias",
  );

  useHorecaTrackingBootstrap();
  useSectionViewTracking();

  useEffect(() => {
    trackThankYouPage();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <main
        data-track-section="thank_you"
        data-track-label="Thank You"
        className="relative flex flex-1 flex-col overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${LANDING_ASSETS.hero})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/70" />

        <div className="relative mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
          <Link to="/horeca" className="inline-block shrink-0 self-start">
            <img
              src={LOGO_COLOR}
              alt="Alimentos Convenientes san patric"
              className="h-10 w-auto sm:h-14"
            />
          </Link>

          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center sm:py-14">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 ring-1 ring-brand-100 sm:mb-6 sm:h-20 sm:w-20">
              <svg
                className="h-8 w-8 text-brand-700 sm:h-10 sm:w-10"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              ¡Gracias por tu solicitud!
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-base">
              Recibimos tu información. Un asesor de Alimentos Convenientes se
              pondrá en contacto contigo pronto para darte seguimiento.
            </p>

            <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:mt-10">
              <a
                href={THANK_YOU_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackCtaClick("whatsapp_thank_you", {
                    page_type: "thank_you",
                  })
                }
                className="inline-flex cursor-pointer items-center justify-center rounded bg-brand-700 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Hablar por WhatsApp
              </a>
              <Link
                to="/horeca"
                onClick={() =>
                  trackCtaClick("back_to_landing", { page_type: "thank_you" })
                }
                className="inline-flex cursor-pointer items-center justify-center rounded border border-slate-200 bg-white px-6 py-3 text-xs font-semibold uppercase tracking-widest text-slate-700 transition-colors hover:border-brand-200 hover:text-brand-800 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Volver a la página
              </Link>
            </div>
          </div>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
