import {
  LANDING_BRAND_LOGOS,
  LANDING_STANISLAUS_PRODUCTS,
} from "../../../application/constants/landingAssets";
import { CheckList, IdealForGrid } from "./IdealForGrid";
import { LandingProductShowcase } from "./LandingProductGrid";
import { STANISLAUS_IDEAL_FOR } from "./idealForData";

const FEATURES = [
  "Sabor natural y auténtico",
  "Textura ideal para salsas, guisos y horneados",
  "Presentaciones para cada necesidad de tu cocina",
  "Rendimiento superior y merma mínima",
];

export function LandingStanislausSection() {
  return (
    <section
      data-track-section="stanislaus"
      data-track-label="Proveedor Stanislaus"
      className="bg-gradient-to-b from-brand-50/80 via-white to-white pb-0 pt-8 sm:pt-10"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-3xl">
          <div className="mb-4 flex items-center gap-3 sm:gap-4">
            <img
              src={LANDING_BRAND_LOGOS.stanislaus}
              alt=""
              aria-hidden="true"
              className="h-24 w-auto shrink-0 object-contain sm:h-28 lg:h-32"
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="font-brand-serif text-[1.25rem] font-normal leading-none tracking-normal text-brand-600 sm:text-[1.375rem]">
                Stanislaus
              </p>
              <h2 className="mt-2 font-sans text-[1.5rem] font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-[1.625rem] lg:text-[1.75rem]">
                Tomates que elevan tus recetas
              </h2>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Tomates cultivados bajo los más altos estándares para ofrecer
            color, sabor y textura consistentes en cada preparación.
          </p>
          <div className="mt-4">
            <CheckList items={FEATURES} />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-brand-100/80 bg-white/70 p-3 shadow-sm backdrop-blur-sm sm:mt-8 sm:p-5">
          <LandingProductShowcase products={LANDING_STANISLAUS_PRODUCTS} />
        </div>
      </div>

      <IdealForGrid items={STANISLAUS_IDEAL_FOR} variant="grey" />
    </section>
  );
}
