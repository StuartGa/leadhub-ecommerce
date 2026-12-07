#!/usr/bin/env python3
"""Genera la propuesta comercial SFO en PDF."""

from pathlib import Path

from fpdf import FPDF

OUT = Path(__file__).with_name("propuesta-comercial-sfo.pdf")
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

NAVY = (11, 31, 58)
CYAN = (0, 168, 232)
SLATE = (30, 41, 59)
MUTED = (71, 85, 105)
LIGHT = (241, 245, 249)
WHITE = (255, 255, 255)


class ProposalPDF(FPDF):
    def footer(self):
        self.set_y(-14)
        self.set_font("Arial", "", 8)
        self.set_text_color(*MUTED)
        self.cell(
            0,
            8,
            f"Propuesta comercial SFO v1.0  |  3 sep 2026  |  Pág. {self.page_no()}/{{nb}}",
            align="C",
        )

    def section_title(self, text: str):
        self.ln(4)
        self.set_font("Arial", "B", 13)
        self.set_text_color(*NAVY)
        self.cell(0, 8, text, new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(226, 232, 240)
        y = self.get_y()
        self.line(self.l_margin, y, self.w - self.r_margin, y)
        self.ln(4)

    def sub_title(self, text: str):
        self.ln(2)
        self.set_font("Arial", "B", 11)
        self.set_text_color(*SLATE)
        self.cell(0, 7, text, new_x="LMARGIN", new_y="NEXT")
        self.ln(1)

    def body(self, text: str):
        self.set_font("Arial", "", 10)
        self.set_text_color(*SLATE)
        self.multi_cell(0, 5.2, text)
        self.ln(1)

    def bullet(self, text: str):
        self.set_font("Arial", "", 10)
        self.set_text_color(*SLATE)
        x = self.l_margin
        self.set_x(x)
        self.cell(5, 5.2, "•")
        self.multi_cell(self.w - self.l_margin - self.r_margin - 5, 5.2, text)

    def note_box(self, title: str, body: str, fill=(240, 249, 255), accent=CYAN):
        self.ln(2)
        x = self.l_margin
        w = self.w - self.l_margin - self.r_margin
        start_y = self.get_y()
        self.set_font("Arial", "B", 9.5)
        lines_title = self.multi_cell(w - 8, 5, title, dry_run=True, output="LINES")
        self.set_font("Arial", "", 9.5)
        # Approximate combined height
        self.set_xy(x + 4, start_y + 3)
        self.set_font("Arial", "B", 9.5)
        self.set_text_color(*NAVY)
        # Use a temp measure
        probe = f"{title} {body}"
        lines = self.multi_cell(w - 8, 5, probe, dry_run=True, output="LINES")
        height = max(14, len(lines) * 5 + 8)
        self.set_fill_color(*fill)
        self.rect(x, start_y, w, height, style="F")
        self.set_fill_color(*accent)
        self.rect(x, start_y, 2.2, height, style="F")
        self.set_xy(x + 4, start_y + 3)
        self.set_font("Arial", "B", 9.5)
        self.set_text_color(*NAVY)
        self.write(5, f"{title} ")
        self.set_font("Arial", "", 9.5)
        self.set_text_color(*SLATE)
        self.write(5, body)
        self.set_y(start_y + height + 2)

    def price_box(self):
        x = self.l_margin
        w = self.w - self.l_margin - self.r_margin
        y = self.get_y()
        self.set_fill_color(*NAVY)
        self.rect(x, y, w, 28, style="F")
        self.set_xy(x + 6, y + 4)
        self.set_font("Arial", "B", 9)
        self.set_text_color(125, 211, 252)
        self.cell(0, 5, "PAQUETE RECOMENDADO  —  SITIO + COTIZACIÓN")
        self.set_xy(x + 6, y + 10)
        self.set_font("Arial", "B", 20)
        self.set_text_color(*WHITE)
        self.cell(0, 8, "$115,000 MXN")
        self.set_xy(x + 6, y + 19)
        self.set_font("Arial", "", 9)
        self.set_text_color(203, 213, 225)
        self.cell(
            0,
            5,
            "+ IVA si aplica  |  5 semanas de desarrollo  |  ~150 horas estimadas",
        )
        self.set_y(y + 32)

    def table(self, headers, rows, col_widths=None):
        usable = self.w - self.l_margin - self.r_margin
        if col_widths is None:
            col_widths = [usable / len(headers)] * len(headers)
        self.set_font("Arial", "B", 9)
        self.set_fill_color(*LIGHT)
        self.set_text_color(*NAVY)
        self.set_draw_color(203, 213, 225)
        for i, h in enumerate(headers):
            self.cell(col_widths[i], 7, h, border=1, fill=True)
        self.ln()
        self.set_font("Arial", "", 9)
        self.set_text_color(*SLATE)
        for row in rows:
            line_h = 4.8
            max_lines = 1
            for i, cell in enumerate(row):
                lines = self.multi_cell(
                    col_widths[i],
                    line_h,
                    str(cell),
                    dry_run=True,
                    output="LINES",
                )
                max_lines = max(max_lines, len(lines))
            row_h = max(7, max_lines * line_h + 2)
            if self.get_y() + row_h > self.h - 20:
                self.add_page()
                self.set_font("Arial", "B", 9)
                self.set_fill_color(*LIGHT)
                self.set_text_color(*NAVY)
                for i, h in enumerate(headers):
                    self.cell(col_widths[i], 7, h, border=1, fill=True)
                self.ln()
                self.set_font("Arial", "", 9)
                self.set_text_color(*SLATE)
            x0 = self.l_margin
            y0 = self.get_y()
            for i, cell in enumerate(row):
                self.set_xy(x0, y0)
                self.rect(x0, y0, col_widths[i], row_h)
                self.set_xy(x0 + 1.5, y0 + 1.2)
                self.multi_cell(col_widths[i] - 3, line_h, str(cell))
                x0 += col_widths[i]
            self.set_y(y0 + row_h)
        self.ln(3)


def build():
    pdf = ProposalPDF(format="A4", unit="mm")
    pdf.add_font("Arial", "", FONT)
    pdf.add_font("Arial", "B", FONT_BOLD)
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()
    pdf.set_margins(16, 16, 16)

    pdf.set_fill_color(*NAVY)
    pdf.rect(0, 0, 120, 4, style="F")
    pdf.set_fill_color(*CYAN)
    pdf.rect(120, 0, 90, 4, style="F")

    pdf.ln(6)
    pdf.set_font("Arial", "", 9)
    pdf.set_text_color(*MUTED)
    pdf.cell(0, 5, "PROPUESTA COMERCIAL DE DESARROLLO WEB", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Arial", "B", 20)
    pdf.set_text_color(*NAVY)
    pdf.cell(0, 9, "Sitio Web Corporativo B2B", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Arial", "", 12)
    pdf.set_text_color(*MUTED)
    pdf.cell(0, 7, "SFO — Sistemas de Filtración Orión", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(3)

    meta = [
        ("Cliente", "Sistemas de Filtración Orión (SFO)"),
        ("Fecha de emisión", "3 de septiembre de 2026"),
        ("Versión", "1.0"),
        ("Vigencia", "30 días naturales"),
        ("Tipo de proyecto", "Sitio corporativo con captación de cotizaciones"),
        ("Base de diseño", "Mockups de alta fidelidad proporcionados por el cliente"),
    ]
    for label, value in meta:
        pdf.set_text_color(*SLATE)
        pdf.set_font("Arial", "B", 9.5)
        pdf.cell(42, 5.5, label)
        pdf.set_font("Arial", "", 9.5)
        pdf.set_text_color(*MUTED)
        pdf.cell(0, 5.5, value, new_x="LMARGIN", new_y="NEXT")

    pdf.set_draw_color(*NAVY)
    pdf.set_line_width(0.6)
    pdf.line(pdf.l_margin, pdf.get_y() + 3, pdf.w - pdf.r_margin, pdf.get_y() + 3)
    pdf.ln(8)

    pdf.section_title("1. Objeto de la propuesta")
    pdf.body(
        "Desarrollar e implementar el sitio web corporativo de SFO conforme a los diseños "
        "entregados, con enfoque en generación de leads B2B mediante formularios de "
        "cotización, presentación de productos, industrias atendidas y prueba social "
        "(clientes y testimonios)."
    )
    pdf.body(
        "El alcance contempla implementación frontend fiel a los mockups, formularios "
        "funcionales con notificación por correo, integración de WhatsApp y mapa, "
        "optimización responsive y puesta en producción en el hosting del cliente."
    )

    pdf.section_title("2. Alcance incluido")
    pdf.sub_title("2.1 Páginas")
    w = pdf.w - pdf.l_margin - pdf.r_margin
    pdf.table(
        ["Página", "Contenido principal"],
        [
            ["Inicio", "Hero, propuesta de valor, qué hacemos, productos, industrias, proceso, clientes y CTA."],
            ["Nosotros", "Filosofía, valores, por qué elegir SFO, indicadores y CTA."],
            ["Productos", "Catálogo por categorías, producto destacado y detalle de línea."],
            ["Industrias", "Grid de industrias, diagrama de proceso y ficha tipo cervecera."],
            ["Clientes", "Estadísticas, logos, experiencia por industria, testimonios y CTA."],
            ["Cotización / Contacto", "Formulario, canales de contacto, ubicación, mapa y WhatsApp."],
            ["Legales", "Aviso de privacidad y términos (contenido base editable)."],
        ],
        col_widths=[42, w - 42],
    )

    pdf.sub_title("2.2 Funcionalidades")
    for item in [
        'Header sticky con navegación y CTA "Cotiza ahora".',
        "Diseño responsive (desktop, tablet y móvil).",
        "Formulario de cotización con validación: nombre, empresa, correo, teléfono, industria, aplicación, producto, descripción y adjuntos (PDF/JPG/PNG, hasta 10 MB).",
        "Envío de solicitud por correo al equipo comercial de SFO.",
        "Confirmación visual al usuario tras el envío.",
        "Enlaces a WhatsApp Business.",
        "Mapa embebido de ubicación.",
        "SEO on-page básico (títulos, meta descripciones, sitemap, Open Graph).",
        "Optimización de imágenes y rendimiento de carga.",
        "Deploy en hosting indicado por el cliente.",
        "Hasta 2 rondas de ajustes sobre el alcance acordado.",
    ]:
        pdf.bullet(item)

    pdf.sub_title("2.3 Entregables")
    for item in [
        "Sitio web en producción conforme a diseño.",
        "Código fuente del proyecto.",
        "Documentación breve de despliegue y formulario.",
        "Capacitación corta (hasta 1 hora) para uso del formulario y cambios menores.",
    ]:
        pdf.bullet(item)

    pdf.section_title("3. Fuera de alcance")
    pdf.body("Los siguientes conceptos no están incluidos en el monto base:")
    for item in [
        "Diseño gráfico adicional o rediseño de mockups.",
        "Producción o edición profesional de fotografía / video.",
        "Redacción de copy definitivo (se implementa con textos provistos o placeholders).",
        "CMS / panel de administración para editar productos, industrias o clientes.",
        "E-commerce, carrito, pasarela de pago o catálogo transaccional.",
        "Multiidioma.",
        "Integraciones CRM (HubSpot, Salesforce, Zoho, etc.), salvo cotización aparte.",
        "Dominio, hosting anual, certificados o cuentas de correo corporativo.",
        "Campañas de Google Ads, Meta Ads o SEO continuo mensual.",
        "Más de 2 rondas de cambios o cambios estructurales fuera del diseño aprobado.",
    ]:
        pdf.bullet(item)

    pdf.note_box(
        "Fase 2 opcional (CMS):",
        "panel para editar productos, industrias, logos y testimonios sin tocar código. "
        "Inversión estimada: $35,000 – $50,000 MXN · +2 semanas.",
    )

    pdf.section_title("4. Inversión y tiempos")
    pdf.price_box()
    pdf.table(
        ["Concepto", "Detalle", "Monto"],
        [
            ["Desarrollo frontend", "6 páginas + componentes, responsive", "$72,000"],
            ["Formulario + backend", "Validación, adjuntos, correo, anti-spam", "$22,000"],
            ["SEO, QA, deploy", "Metadatos, pruebas, producción, handoff", "$21,000"],
            ["TOTAL PAQUETE", "Alcance secciones 2.1 a 2.3", "$115,000 MXN"],
        ],
        col_widths=[42, w - 72, 30],
    )

    pdf.sub_title("4.1 Cronograma estimado")
    pdf.table(
        ["Semana", "Actividades"],
        [
            ["1", "Kickoff, setup, sistema de componentes e Inicio."],
            ["2", "Nosotros, Productos y plantillas de detalle."],
            ["3", "Industrias, Clientes y páginas legales."],
            ["4", "Formulario, correos, mapa, WhatsApp y responsive final."],
            ["5", "QA, 2 rondas de ajustes, SEO, deploy y entrega."],
        ],
        col_widths=[22, w - 22],
    )
    pdf.note_box(
        "Dependencia de contenido:",
        "textos finales, fotos, logos y datos de contacto deben entregarse a más tardar "
        "en la semana 2. Retrasos pueden extender el calendario 1–2 semanas.",
        fill=(255, 247, 237),
        accent=(234, 88, 12),
    )

    pdf.section_title("5. Condiciones comerciales")
    pdf.sub_title("5.1 Forma de pago")
    pdf.table(
        ["Hito", "Momento", "%", "Monto"],
        [
            ["Anticipo", "Al firmar / aceptar esta propuesta", "50%", "$57,500 MXN"],
            ["Entrega final", "Al publicar en producción y entregar código", "50%", "$57,500 MXN"],
        ],
        col_widths=[32, w - 72, 15, 25],
    )

    pdf.sub_title("5.2 Condiciones generales")
    for item in [
        "La propuesta es válida por 30 días naturales.",
        "El desarrollo inicia al confirmarse el anticipo y la recepción de los mockups finales.",
        "Se consideran 2 rondas de ajustes incluidas. Cambios adicionales: $850 – $1,200 MXN/hora.",
        "El cliente es responsable de derechos de uso de imágenes, logos de terceros y textos.",
        "Bugs atribuibles al desarrollo se atienden sin costo durante 15 días naturales post-entrega.",
        "El código y activos pasan a propiedad del cliente al liquidarse el 100%.",
        "Hosting, dominio y correos corporativos corren por cuenta del cliente.",
    ]:
        pdf.bullet(item)

    pdf.section_title("6. Requisitos del cliente")
    for item in [
        "Mockups finales aprobados (ya recibidos).",
        "Logo en vector (SVG o AI) y guía de marca si existe.",
        "Textos por página y datos de contacto (teléfono, WhatsApp, correo, dirección).",
        "Fotografías de producto e industrias en alta resolución.",
        "Logos de clientes autorizados para publicación.",
        "Accesos a hosting / dominio / DNS y correo para notificaciones.",
        "Un interlocutor único para feedback y aprobaciones.",
    ]:
        pdf.bullet(item)

    pdf.section_title("7. Resumen ejecutivo")
    pdf.table(
        ["Concepto", "Detalle"],
        [
            ["Proyecto", "Sitio web corporativo B2B SFO (6 páginas + legales)"],
            ["Inversión", "$115,000 MXN (+ IVA si aplica)"],
            ["Tiempo", "5 semanas de desarrollo (5–6 semanas calendario con revisiones)"],
            ["Pago", "50% anticipo · 50% contra entrega en producción"],
            ["Incluye", "Diseño implementado, form con adjuntos, SEO básico, deploy"],
            ["No incluye", "CMS, e-commerce, fotos, copy, hosting anual, ads"],
            ["Opcional Fase 2", "CMS de contenidos · $35,000 – $50,000 MXN · +2 semanas"],
        ],
        col_widths=[36, w - 36],
    )
    pdf.note_box(
        "Siguiente paso:",
        "confirmar aceptación de esta propuesta, realizar el anticipo del 50% y agendar kickoff.",
    )

    pdf.section_title("8. Aceptación")
    pdf.body(
        "Al firmar, el cliente acepta el alcance, montos, tiempos y condiciones descritos "
        "en este documento (versión 1.0)."
    )
    pdf.ln(10)
    col = (w - 10) / 2
    y = pdf.get_y()
    pdf.set_draw_color(148, 163, 184)
    pdf.line(pdf.l_margin, y, pdf.l_margin + col, y)
    pdf.line(pdf.l_margin + col + 10, y, pdf.l_margin + w, y)
    pdf.set_xy(pdf.l_margin, y + 3)
    pdf.set_font("Arial", "B", 9)
    pdf.set_text_color(*SLATE)
    pdf.cell(col, 5, "Por el prestador")
    pdf.set_xy(pdf.l_margin + col + 10, y + 3)
    pdf.cell(col, 5, "Por el cliente — SFO")
    pdf.set_font("Arial", "", 9)
    pdf.set_text_color(*MUTED)
    for label in ["Nombre:", "Firma:", "Fecha:"]:
        y += 10
        pdf.set_xy(pdf.l_margin, y)
        pdf.cell(col, 5, label)
        pdf.set_xy(pdf.l_margin + col + 10, y)
        pdf.cell(col, 5, label)

    pdf.ln(18)
    pdf.set_font("Arial", "", 8)
    pdf.set_text_color(*MUTED)
    pdf.multi_cell(
        0,
        4,
        "Documento confidencial. Montos en pesos mexicanos (MXN). IVA adicional si aplica "
        "según régimen fiscal. Vigencia: 30 días a partir de la fecha de emisión.",
    )

    pdf.output(OUT)
    print(f"PDF generado: {OUT}")


if __name__ == "__main__":
    build()
