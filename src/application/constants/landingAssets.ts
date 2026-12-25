const BASE = import.meta.env.BASE_URL;

/** Food template photos (Pexels) — replace with brand assets when available */
export const LANDING_ASSETS = {
  hero: `${BASE}landing/hero-pasta.webp`,
  testimonialsBg: `${BASE}landing/testimonials-tomatoes.webp`,
} as const;

export const LANDING_BRAND_LOGOS = {
  stanislaus: `${BASE}landing/brands/stanislaus.webp`,
  simplot: `${BASE}landing/brands/simplot.webp`,
  venturaFoods: `${BASE}landing/brands/ventura-foods.webp`,
  venturaFoodsMexico: `${BASE}landing/ventura/ventura-foods-mexico.webp`,
  richs: `${BASE}landing/brands/richs.webp`,
  ricos: `${BASE}landing/brands/ricos.webp`,
} as const;

export type LandingFeaturedProduct = {
  id: string;
  name: string;
  image: string;
};

export const LANDING_STANISLAUS_PRODUCTS: LandingFeaturedProduct[] = [
  {
    id: "saporito",
    name: "Saporito® Filetto di Pomodoro",
    image: `${BASE}landing/stanislaus/saporito.webp`,
  },
  {
    id: "full-red",
    name: "Full-Red® Salsa para Pizza",
    image: `${BASE}landing/stanislaus/full-red.webp`,
  },
  {
    id: "san-nicola",
    name: "San Nicola®",
    image: `${BASE}landing/stanislaus/san-nicola.webp`,
  },
  {
    id: "tomato-magic",
    name: "Tomato Magic® Ground Tomatoes",
    image: `${BASE}landing/stanislaus/tomato-magic.webp`,
  },
];

export const LANDING_SIMPLOT_PRODUCTS: LandingFeaturedProduct[] = [
  {
    id: "futbol-goalz",
    name: "Traditional Futbol Goalz",
    image: `${BASE}landing/simplot/futbol-goalz.webp`,
  },
  {
    id: "pulpa-aguacate",
    name: "Pulpa de Aguacate",
    image: `${BASE}landing/simplot/pulpa-aguacate.webp`,
  },
];

export const LANDING_VENTURA_PRODUCTS: LandingFeaturedProduct[] = [
  {
    id: "aderezo-italiano",
    name: "Aderezo Italiano",
    image: `${BASE}landing/ventura/aderezo-italiano.webp`,
  },
  {
    id: "aderezo-mil-islas",
    name: "Aderezo Mil Islas",
    image: `${BASE}landing/ventura/aderezo-mil-islas.webp`,
  },
  {
    id: "mayonesa-wilsey",
    name: "Mayonesa Wilsey Regular",
    image: `${BASE}landing/ventura/mayonesa-wilsey.webp`,
  },
  {
    id: "salsa-ajo-parmesano",
    name: "Salsa Garlic Parmesan",
    image: `${BASE}landing/ventura/salsa-ajo-parmesano.webp`,
  },
  {
    id: "cayenne-pepper",
    name: "Salsa Cayenne Pepper",
    image: `${BASE}landing/ventura/cayenne-pepper.webp`,
  },
  {
    id: "salsa-mango-habanero",
    name: "Salsa Mango Habanero",
    image: `${BASE}landing/ventura/salsa-mango-habanero.webp`,
  },
  {
    id: "salsa-bbq-base",
    name: "Salsa BBQ Base",
    image: `${BASE}landing/ventura/salsa-bbq-base.webp`,
  },
];

export type LandingStripBrand = {
  id: string;
  name: string;
  logo: string;
};

/** Marcas mostradas en la franja «Marcas líderes» de la landing HORECA. */
export const LANDING_STRIP_BRANDS: LandingStripBrand[] = [
  { id: "stanislaus", name: "Stanislaus", logo: LANDING_BRAND_LOGOS.stanislaus },
  { id: "simplot", name: "Simplot", logo: LANDING_BRAND_LOGOS.simplot },
  {
    id: "ventura-foods",
    name: "Ventura Foods",
    logo: LANDING_BRAND_LOGOS.venturaFoods,
  },
  {
    id: "richs",
    name: "Rich's",
    logo: LANDING_BRAND_LOGOS.richs,
  },
  {
    id: "ricos",
    name: "Ricos",
    logo: LANDING_BRAND_LOGOS.ricos,
  },
];
