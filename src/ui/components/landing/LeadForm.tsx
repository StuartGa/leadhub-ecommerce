import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { useGHLIntegration } from "../../../application/hooks/useGHLIntegration";
import { mapLeadToGHLPayload } from "../../../application/services/leadService";
import {
  trackFormError,
  trackFormStart,
  trackFormSubmitAttempt,
  trackFormSuccess,
} from "../../../application/services/trackingService";
import {
  type LeadFormValues,
  leadSchema,
  LANDING_PRODUCTS,
} from "../../../domain/schemas/leadSchema";
import {
  BUSINESS_TYPES,
  ESTADOS_MEXICO,
} from "../../../domain/schemas/contactSchema";

const inputClass =
  "w-full rounded border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none";

const labelClass = "mb-1 block text-xs font-medium text-slate-600";

export function LeadForm({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate();
  const { submit, status, error } = useGHLIntegration();
  const [honeypot, setHoneypot] = useState("");
  const formStartedRef = useRef(false);
  const lastSubmitRef = useRef<LeadFormValues | null>(null);
  const trackedStatusRef = useRef<string>("idle");
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      acceptPrivacy: undefined,
    },
  });

  const markFormStarted = () => {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackFormStart();
  };

  useEffect(() => {
    if (status === trackedStatusRef.current) return;
    trackedStatusRef.current = status;

    const ctx = {
      businessType: lastSubmitRef.current?.businessType,
      productInterest: lastSubmitRef.current?.productInterest,
      state: lastSubmitRef.current?.state,
    };

    if (status === "success") {
      trackFormSuccess(ctx);
      navigate("/horeca/gracias", { replace: true });
    } else if (status === "error") {
      trackFormError({ ...ctx, errorMessage: error ?? undefined });
      submitButtonRef.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }
  }, [status, error, navigate]);

  const onSubmit = async (data: LeadFormValues) => {
    lastSubmitRef.current = data;
    trackFormSubmitAttempt({
      businessType: data.businessType,
      productInterest: data.productInterest,
      state: data.state,
    });
    const payload = mapLeadToGHLPayload(data);
    await submit(payload, "landing-horeca", honeypot);
  };

  const formShellClass = compact
    ? "rounded-lg bg-white p-4 shadow-2xl ring-1 ring-black/5 sm:p-5"
    : "rounded-lg bg-white p-6 shadow-2xl ring-1 ring-black/5 sm:p-8";

  const formTitleClass = compact
    ? "mb-1 text-center text-sm font-semibold leading-snug text-brand-700 sm:text-base"
    : "mb-1 text-center text-base font-semibold leading-snug text-brand-700 sm:text-lg";

  const formGapClass = compact ? "mt-3 flex flex-col gap-2.5" : "mt-5 flex flex-col gap-3.5";

  const inputClassName = compact
    ? "w-full rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
    : inputClass;

  if (status === "success") {
    return (
      <div
        className={compact ? "rounded-lg bg-white p-4 shadow-xl sm:p-5" : "rounded-xl bg-white p-6 shadow-xl sm:p-8"}
        aria-live="polite"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          <p className="text-sm text-slate-600">Redirigiendo…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={formShellClass}>
      <h2 className={formTitleClass}>
        Solicita información y un asesor te contactará
      </h2>

      <form
        onSubmit={handleSubmit(onSubmit)}
        onFocusCapture={markFormStarted}
        noValidate
        className={formGapClass}
        data-track-form="lead_horeca"
      >
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <div className={compact ? "grid grid-cols-1 gap-2.5 md:grid-cols-2" : "contents"}>
        <div>
          <label htmlFor="lead-contactName" className={labelClass}>
            Nombre completo <span className="text-red-500">*</span>
          </label>
          <input
            {...register("contactName")}
            id="lead-contactName"
            type="text"
            autoComplete="name"
            placeholder="Ej: Juan Pérez"
            aria-invalid={errors.contactName ? "true" : "false"}
            className={inputClassName}
          />
          {errors.contactName && (
            <p className="mt-1 text-xs text-red-600">
              {errors.contactName.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-companyName" className={labelClass}>
            Nombre del negocio <span className="text-red-500">*</span>
          </label>
          <input
            {...register("companyName")}
            id="lead-companyName"
            type="text"
            autoComplete="organization"
            placeholder="Ej: Restaurante El Buen Sabor"
            aria-invalid={errors.companyName ? "true" : "false"}
            className={inputClassName}
          />
          {errors.companyName && (
            <p className="mt-1 text-xs text-red-600">
              {errors.companyName.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-email" className={labelClass}>
            Correo electrónico <span className="text-red-500">*</span>
          </label>
          <input
            {...register("email")}
            id="lead-email"
            type="email"
            autoComplete="email"
            placeholder="correo@empresa.com"
            aria-invalid={errors.email ? "true" : "false"}
            className={inputClassName}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="lead-phone" className={labelClass}>
            Teléfono / WhatsApp <span className="text-red-500">*</span>
          </label>
          <input
            {...register("phone")}
            id="lead-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+52 55 1234 5678"
            aria-invalid={errors.phone ? "true" : "false"}
            className={inputClassName}
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="lead-businessType" className={labelClass}>
            Tipo de negocio <span className="text-red-500">*</span>
          </label>
          <select
            {...register("businessType")}
            id="lead-businessType"
            defaultValue=""
            aria-invalid={errors.businessType ? "true" : "false"}
            className={inputClassName}
          >
            <option value="" disabled>
              Selecciona una opción
            </option>
            {BUSINESS_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errors.businessType && (
            <p className="mt-1 text-xs text-red-600">
              {errors.businessType.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-productInterest" className={labelClass}>
            Productos de interés <span className="text-red-500">*</span>
          </label>
          <select
            {...register("productInterest")}
            id="lead-productInterest"
            defaultValue=""
            aria-invalid={errors.productInterest ? "true" : "false"}
            className={inputClassName}
          >
            <option value="" disabled>
              Selecciona una opción
            </option>
            {LANDING_PRODUCTS.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
          {errors.productInterest && (
            <p className="mt-1 text-xs text-red-600">
              {errors.productInterest.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-state" className={labelClass}>
            Estado <span className="text-red-500">*</span>
          </label>
          <select
            {...register("state")}
            id="lead-state"
            defaultValue=""
            aria-invalid={errors.state ? "true" : "false"}
            className={inputClassName}
          >
            <option value="" disabled>
              Selecciona tu estado
            </option>
            {ESTADOS_MEXICO.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
          {errors.state && (
            <p className="mt-1 text-xs text-red-600">{errors.state.message}</p>
          )}
        </div>
        </div>

        <div className="flex items-start gap-2.5 pt-1">
          <input
            {...register("acceptPrivacy")}
            id="lead-acceptPrivacy"
            type="checkbox"
            aria-invalid={errors.acceptPrivacy ? "true" : "false"}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500"
          />
          <label htmlFor="lead-acceptPrivacy" className="text-xs text-slate-600">
            Acepto el aviso de privacidad y el tratamiento de mis datos personales.{" "}
            <span className="text-red-500">*</span>
          </label>
        </div>
        {errors.acceptPrivacy && (
          <p className="text-xs text-red-600">{errors.acceptPrivacy.message}</p>
        )}

        {status === "error" && error && (
          <p
            className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          ref={submitButtonRef}
          type="submit"
          disabled={status === "loading"}
          className={`sticky bottom-2 z-10 mt-1 w-full cursor-pointer rounded-md bg-brand-600 text-xs font-bold uppercase tracking-[0.18em] text-white shadow-md transition-colors hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${compact ? "py-2.5" : "py-3.5"}`}
        >
          {status === "loading" ? "Enviando…" : "Enviar solicitud"}
        </button>
      </form>
    </div>
  );
}
