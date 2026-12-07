import { CheckItem } from "./IdealForGrid";

const COVERAGE_STATES_LEFT = [
  "CDMX",
  "Estado de México",
  "Jalisco",
  "Guanajuato",
  "Pachuca",
];

const COVERAGE_STATES_RIGHT = [
  "Puebla",
  "Querétaro",
  "Morelos",
  "Veracruz",
  "Tlaxcala",
];

const CONTACT_BENEFITS = [
  "Asesoría personalizada",
  "Cotizaciones a la medida",
  "Soluciones para cada tipo de operación",
];

function StateColumn({ states }: { states: string[] }) {
  return (
    <ul className="space-y-2.5">
      {states.map((state) => (
        <CheckItem key={state} label={state} />
      ))}
    </ul>
  );
}

export function LandingCoverageSection() {
  return (
    <section
      data-track-section="coverage"
      data-track-label="Cobertura"
      className="bg-white py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <h2 className="text-2xl font-bold text-brand-800 sm:text-[1.75rem]">
              Cobertura en México
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
              Estamos cerca de tu negocio para ofrecerte el mejor servicio.
            </p>

            <div className="mt-6 flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600"
                aria-hidden="true"
              />
              <span className="text-sm font-bold text-slate-900">
                Estados con presencia
              </span>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-2 gap-x-10 gap-y-0">
              <StateColumn states={COVERAGE_STATES_LEFT} />
              <StateColumn states={COVERAGE_STATES_RIGHT} />
            </div>
          </div>

          <div className="lg:pl-6 xl:pl-10">
            <h2 className="text-2xl font-bold text-brand-800 sm:text-[1.75rem]">
              Hablemos de tu negocio
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
              Déjanos tus datos y un asesor especializado te contactará para
              ofrecerte la mejor solución para tu cocina.
            </p>

            <ul className="mt-8 space-y-3">
              {CONTACT_BENEFITS.map((benefit) => (
                <CheckItem key={benefit} label={benefit} />
              ))}
            </ul>

            <div className="mt-10 space-y-3 pt-2">
              <p className="text-2xl font-bold text-brand-800 sm:text-[1.75rem]">
                Alimentos Convenientes San Patric
              </p>
              <p className="max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                Ingredientes que inspiran, resultados que se notan.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
