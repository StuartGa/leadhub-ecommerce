import { LOGO_COLOR } from "../../../application/constants/assets";
import { LANDING_ASSETS } from "../../../application/constants/landingAssets";
import { LeadForm } from "./LeadForm";

export function LandingHeroSection() {
  return (
    <section
      data-track-section="hero"
      data-track-label="Hero"
      className="relative shrink-0 overflow-x-hidden pb-0 lg:flex lg:min-h-0 lg:flex-1"
    >
      <img
        src={LANDING_ASSETS.hero}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[80%_center] lg:object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/40 lg:from-white lg:via-white/75 lg:to-transparent" />

      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col px-4 py-2.5 sm:px-6 sm:py-3 lg:h-full lg:py-4">
        <div className="inline-block shrink-0">
          <img
            src={LOGO_COLOR}
            alt="Alimentos Convenientes san patric"
            className="h-9 w-auto sm:h-12 lg:h-14"
            decoding="async"
          />
        </div>

        <div className="mt-2 flex flex-col gap-3 sm:mt-2.5 lg:mt-3 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div className="max-w-xl shrink-0 lg:max-w-[520px]">
            <h1 className="text-[1.35rem] font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-[2.15rem] lg:text-[2.6rem]">
              Soluciones que impulsan tu cocina,{" "}
              <span className="text-brand-800">resultados que se saborean.</span>
            </h1>
            <p className="mt-2.5 text-sm font-medium leading-snug text-slate-600 sm:mt-3 sm:text-base lg:text-lg">
              Ingredientes confiables, rendimiento constante y sabor que tus
              clientes notan.
            </p>
          </div>

          <div className="hidden min-h-0 flex-1 lg:block lg:max-w-[420px] lg:flex-none lg:pr-1">
            <LeadForm compact />
          </div>
        </div>
      </div>
    </section>
  );
}
