import { LOGO_WHITE } from "../../../application/constants/assets";

const LEGAL_LABELS = [
  "Aviso de Privacidad",
  "Términos y Condiciones",
  "Política de Cookies",
  "Aviso Legal",
] as const;

export function LandingFooter() {
  return (
    <footer
      data-track-section="footer"
      data-track-label="Footer"
      className="bg-brand-900 text-white"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 py-7 md:flex-row md:items-center md:gap-8 lg:gap-10">
        <div className="shrink-0">
          <img
            src={LOGO_WHITE}
            alt="Alimentos Convenientes san patric"
            className="h-12 w-auto sm:h-14"
          />
        </div>

        <div className="flex flex-col gap-2 text-left text-sm leading-relaxed text-white/95 sm:text-[0.9375rem]">
          <p>Proveedor confiable para la industria HORECA.</p>
          <p>Calidad • Rendimiento • Confianza</p>

          <div
            aria-label="Enlaces legales"
            className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/75 sm:text-sm"
          >
            {LEGAL_LABELS.map((label, index) => (
              <span key={label} className="inline-flex items-center gap-2">
                {index > 0 && (
                  <span className="text-white/40" aria-hidden="true">
                    |
                  </span>
                )}
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
