import { useCallback, useState } from "react";

import type { GHLWebhookPayload } from "../../domain/types/ghl";
import { sanitizeGHLPayload } from "../utils/sanitizeText";

type Status = "idle" | "loading" | "success" | "error";

export type LeadSubmitSource = "contact" | "landing-horeca";

const LEAD_SUBMIT_TIMEOUT_MS = 30_000;
const LEAD_SUBMIT_TIMEOUT_MESSAGE =
  "El envío está tardando más de lo normal. Espera un momento antes de volver a intentarlo.";
const LEAD_SUBMIT_NETWORK_MESSAGE =
  "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const LEAD_SUBMIT_GENERIC_MESSAGE =
  "No se pudo completar la solicitud. Intente de nuevo en unos momentos.";

type LeadApiResponse = {
  success?: boolean;
  message?: string;
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

class LeadSubmitError extends Error {
  retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "LeadSubmitError";
    this.retryable = retryable;
  }
}

async function postLead(
  apiUrl: string,
  body: string,
  signal: AbortSignal,
): Promise<LeadApiResponse> {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal,
  });

  const raw = await response.text();
  let data: LeadApiResponse | null;
  try {
    data = raw ? (JSON.parse(raw) as LeadApiResponse) : null;
  } catch {
    data = null;
  }

  // Host challenges and HTML error pages are not a successful lead.
  if (!data) {
    throw new LeadSubmitError(LEAD_SUBMIT_GENERIC_MESSAGE, true);
  }

  if (!response.ok || data.success !== true) {
    const retryable = response.status >= 500 || response.status === 429;
    throw new LeadSubmitError(LEAD_SUBMIT_GENERIC_MESSAGE, retryable);
  }

  return data;
}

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
      const body = JSON.stringify({
        source,
        payload: sanitizeGHLPayload(payload),
        website: honeypot ?? "",
      });

      try {
        try {
          await postLead(apiUrl, body, controller.signal);
        } catch (firstError) {
          const retryable =
            firstError instanceof TypeError ||
            (firstError instanceof LeadSubmitError && firstError.retryable);
          if (controller.signal.aborted || !retryable) throw firstError;
          // One retry covers a first-request network drop or an HTML challenge page.
          await wait(700);
          if (controller.signal.aborted) throw firstError;
          await postLead(apiUrl, body, controller.signal);
        }

        setStatus("success");
      } catch (err) {
        setStatus("error");
        if (err instanceof DOMException && err.name === "AbortError") {
          setError(LEAD_SUBMIT_TIMEOUT_MESSAGE);
        } else if (err instanceof TypeError) {
          setError(LEAD_SUBMIT_NETWORK_MESSAGE);
        } else {
          setError(
            err instanceof Error ? err.message : LEAD_SUBMIT_GENERIC_MESSAGE,
          );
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
