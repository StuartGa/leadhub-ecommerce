# cPanel hosting notes

## Site
Static build goes in `~/public_html/` (`npm run build` with `VITE_BASE=/`).

## Lead API (no Vercel required)
| Path | Role |
|---|---|
| `~/public_html/api/submit-lead.php` | Cotizaciones + landing HORECA |
| `~/private/submit-lead-config.php` | Recipients, From, CORS, optional GHL |

Frontend env:
```bash
VITE_LEAD_API_URL=https://www.alimentosconvenientes.com.mx/api/submit-lead.php
```

## Email delivery notes
MX for `alimentosconvenientes.com.mx` points at **Google Workspace**. Outbound mail goes through the host smarthost (`smtp.anti-spam-premium.com`), which **callout-verifies the From address against Google**.

Requirements:
1. cPanel → **Email Routing** = Remote (or Auto detecting remote) for the domain.
2. `email_from` must be a **real Google Workspace mailbox** (e.g. `oluna@…`). `noreply@` fails with `550 Invalid sender` until it exists as a user/alias in Google Admin.
3. Subjects are MIME-encoded (UTF-8); the smarthost rejects raw non-ASCII subjects.
4. HTML bodies use quoted-printable (lines must stay ≤998 chars for the smarthost).

`submit-lead.php` uses PHP `mail()` with envelope `-f` matching From.

## Legacy mail relay (optional)
`mail-relay.php` remains for older Vercel setups.
