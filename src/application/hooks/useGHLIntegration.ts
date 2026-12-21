import { useCallback, useState } from "react";

import type { GHLWebhookPayload } from "../../domain/types/ghl";
import { sanitizeGHLPayload } from "../utils/sanitizeText";

type Status = "idle" | "loading" | "success" | "error";

export type LeadSubmitSource = "contact" | "landing-horeca";

const LEAD_SUBMIT_TIMEOUT_MS = 30_000;
const LEAD_SUBMIT_TIMEOUT_MESSAGE =
  "El envío está tardando más de lo normal. Espera un momento antes de volver a intentarlo.";

export function useGHLIntegration() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (payload: GHLWebhookPayload, source: LeadSubmitSource = "contact", honeypot?: string) => {
      const apiUrl = import.meta.env.VITE_LEAD_API_URL;

      if (!apiUrl) {
        setStatus("error");
        setError("El servicio de contacto no está configurado. Intente más tarde.");
        return;
      }

      setStatus("loading");
      setError(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), LEAD_SUBMIT_TIMEOUT_MS);

      try {
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source,
            payload: sanitizeGHLPayload(payload),
            website: honeypot ?? "",
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("No se pudo completar la solicitud. Intente de nuevo en unos momentos.");
        }

        setStatus("success");
      } catch (err) {
        setStatus("error");
        if (err instanceof DOMException && err.name === "AbortError") {
          setError(LEAD_SUBMIT_TIMEOUT_MESSAGE);
        } else {
          setError(err instanceof Error ? err.message : "An unexpected error occurred");
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setError(null);
  }, []);

  return { submit, status, error, reset } as const;
}
