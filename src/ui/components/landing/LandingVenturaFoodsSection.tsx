import {
  LANDING_BRAND_LOGOS,
  LANDING_VENTURA_PRODUCTS,
} from "../../../application/constants/landingAssets";
import { CheckList } from "./IdealForGrid";
import { LandingProductShowcase } from "./LandingProductGrid";

const FEATURES = [
  "Aderezos y salsas listos para servir",
  "Consistencia en cada lote",
  "Presentaciones institucionales para alto volumen",
  "Sabores versátiles para toda tu carta",
];

export function LandingVenturaFoodsSection() {
  return (
    <section
      data-track-section="ventura"
      data-track-label="Proveedor Ventura Foods"
      className="bg-gradient-to-b from-slate-100/80 via-slate-50/40 to-white pb-0 pt-8 sm:pt-10"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-3xl">
          <img
            src={LANDING_BRAND_LOGOS.venturaFoodsMexico}
            alt="Ventura Foods México"
            className="mb-4 h-14 w-auto max-w-[260px] object-contain brightness-0 sm:h-16 sm:max-w-[300px]"
            loading="lazy"
          />
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Aderezos y salsas Ventura Foods
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Soluciones listas para usar que ahorran tiempo en cocina sin
            sacrificar sabor ni presentación en tu operación.
          </p>
          <div className="mt-4">
            <CheckList items={FEATURES} />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white/80 p-3 shadow-sm backdrop-blur-sm sm:mt-8 sm:p-5">
          <LandingProductShowcase products={LANDING_VENTURA_PRODUCTS} columns={3} />
        </div>
      </div>
    </section>
  );
}
