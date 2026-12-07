# GTM setup — Alimentos Convenientes (`GTM-P33VJMLR`)

Measurement ID: `G-PKZPN4LB4Y`

The site already pushes these `dataLayer` events on `/horeca` and `/horeca/gracias`:
- `pageview`
- `form_start`
- `form_submit`
- `generate_lead` (al enviar el formulario, antes del redirect)
- `form_submit_success`
- `form_submit_error`
- `section_view`
- `cta_click`
- **`thank_you_page_view`** (en `/horeca/gracias` — conversión de destino)
- **`conversion`** (alias para Ads; `conversion_id: horeca_lead`)

## 1) Variable — GA4 Measurement ID

1. GTM → **Variables** → **Nueva**
2. Tipo: **Constante**
3. Valor: `G-PKZPN4LB4Y`
4. Nombre: `Const - GA4 Measurement ID`
5. Guardar

## 2) Tag — GA4 Configuration

1. **Etiquetas** → **Nueva**
2. Tipo: **Google Analytics: configuración de GA4**
3. ID de medición: `{{Const - GA4 Measurement ID}}`
4. Activador: **All Pages** (`Initialization - All Pages` o `All Pages`)
5. Nombre: `GA4 - Config`
6. Guardar

## 3) Triggers — Custom Events

Create one trigger per event (tipo **Evento personalizado**):

| Trigger name | Event name (exact) |
|---|---|
| `CE - generate_lead` | `generate_lead` |
| `CE - thank_you_page_view` | `thank_you_page_view` |
| `CE - conversion` | `conversion` |
| `CE - form_start` | `form_start` |
| `CE - form_submit` | `form_submit` |
| `CE - form_submit_success` | `form_submit_success` |
| `CE - form_submit_error` | `form_submit_error` |
| `CE - section_view` | `section_view` |
| `CE - cta_click` | `cta_click` |

### Trigger opcional — página thank you por URL

1. Tipo: **Page View** (o **History Change** para SPA)
2. Condición: `Page Path` **contiene** `/horeca/gracias`
3. Nombre: `PV - horeca gracias`

Úsalo para tags de conversión de Google Ads / Meta que midan por URL de destino.

## 4) Tags — GA4 Event

For each trigger, create a tag:

1. Tipo: **Google Analytics: evento de GA4**
2. Tag de configuración: `GA4 - Config` (or Measurement ID `{{Const - GA4 Measurement ID}}`)
3. Nombre del evento: same as dataLayer (`generate_lead`, `thank_you_page_view`, …)
4. Parámetros de evento (optional but useful):

| Event | Parameters |
|---|---|
| `generate_lead` | `business_type` → `{{DLV - business_type}}`, `product_interest`, `lead_state`, `form_id` |
| `thank_you_page_view` | `page_path`, `form_id`, `page_type` |
| `conversion` | `conversion_id`, `page_path`, `form_id` |
| `section_view` | `section_id`, `section_label` |
| `cta_click` | `cta_id` |
| `form_*` | `form_id`, `form_name` |

### Data Layer Variables (create as needed)

Tipo **Variable de capa de datos**, nombres:

- `business_type`
- `product_interest`
- `lead_state`
- `form_id`
- `form_name`
- `section_id`
- `section_label`
- `cta_id`
- `error_message`
- `conversion_id`
- `page_type`
- `page_path`

Nombre GTM sugerido: `DLV - business_type`, etc.

Minimum viable (if short on time): only create event tags for:
1. `thank_you_page_view` ← conversión de campañas
2. `generate_lead`
3. `form_start`
4. `section_view`

## 5) Publish

1. **Enviar** (Submit) → version name e.g. `HORECA thank you conversion`
2. **Publicar**

## 6) Verify

1. GTM → **Vista previa** → enviar el form en `/horeca/`
2. Confirmar redirect a `/horeca/gracias/`
3. En thank you deben aparecer: `pageview`, `thank_you_page_view`, `conversion`, `section_view` (`thank_you`)
4. GA4 → **Tiempo real** → eventos `thank_you_page_view`
