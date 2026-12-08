# 🛡️ COEP Regional — Centro de Operaciones de Emergencias

Dashboard regional de monitoreo de alertas multi-fuente para la **Región de Valparaíso, Chile**. Integra 8 fuentes oficiales y ciudadanas de alertas con notificaciones en tiempo real, mapa georreferenciado de catástrofes, fichas FIB y cumplimiento legal.

Desarrollado por **Veltrix Integral · Ecosistema Digital 360** · ✉️ veltrixintegra@gmail.com

---

## 📋 Fuentes monitoreadas

| Fuente | Tipo | Descripción |
|--------|------|-------------|
| **SENAPRED** | Oficial | Servicio Nacional de Prevención y Respuesta ante Desastres |
| **CONAF / COGRID** | Forestal | Detección satelital de incendios (MODIS/VIIRS) |
| **SHOA** | Marítimo | Mareas (alta/media/baja) y marejadas |
| **Directemar / Guardiamarina** | Marítimo | Autoridad marítima, operaciones costeras |
| **CBV2** | Bomberos | Cuerpo de Bomberos de Viña del Mar |
| **Carabineros** | Policial | Orden público y vialidad |
| **Radios comunitarias** | Ciudadano | Reportes de radioaficionados |
| **Muni — DES** | Municipal | Dirección de Emergencia y Seguridad (evacuaciones, refugios, operativos) |

Cobertura: **13 comunas** de la Región de Valparaíso (Viña del Mar, Valparaíso, Concón, Quilpué, Villa Alemana, Limache, Olmué, Casablanca, San Antonio, Cartagena, Quintero, Puchuncaví, Algarrobo).

---

## 🚀 Stack técnico

- **Framework**: Next.js 16 (App Router) + TypeScript 5
- **Estilo**: Tailwind CSS 4 + shadcn/ui (colores municipales teal + ámbar)
- **Base de datos**: Prisma ORM + SQLite
- **Tiempo real**: Server-Sent Events (SSE) con motor de alertas interno
- **Mapa**: Leaflet + OpenStreetMap
- **Notificaciones nativas**: Notifications API (funciona con pestaña inactiva)
- **Exportaciones**: Excel (exceljs), Word (docx), PPTX (pptxgenjs), PDF (pdfkit)
- **IA**: z-ai-web-dev-sdk (LLM para narrativa humanizada de informes)

---

## ⚙️ Instalación local

```bash
# 1. Instalar dependencias
bun install

# 2. Copiar variables de entorno
cp .env.example .env
# Editar .env con tu DATABASE_URL

# 3. Crear la base de datos
bun run db:push

# 4. Sembrar datos iniciales (fuentes + cumplimiento legal)
curl -X POST http://localhost:3000/api/seed

# 5. Iniciar el servidor
bun run dev
```

Abrir `http://localhost:3000` en el navegador.

---

## 📦 Exportaciones profesionales

Desde el botón **"Exportar"** del header se pueden descargar 4 formatos:

- **Excel** (.xlsx) — 8 hojas con datos tabulares y colores municipales
- **Word** (.docx) — Informe ejecutivo con narrativa humanizada
- **PowerPoint** (.pptx) — Presentación didáctica de 10 slides
- **PDF** (.pdf) — Informe imprimible con tablas y pie de página

El texto narrativo lo redacta un LLM con tono de experto en análisis de datos y ciencias jurídicas, bajo tecnicismo, fácil de entender.

---

## ⚖️ Marco legal

El sistema cumple con:

- **Ley 21.364** — Crea el SENAPRED y el SINAPRED
- **Decreto Supremo N°140** — Reglamento SENAPRED (fichas FIB obligatorias)
- **Ley 19.628** — Protección de datos personales (víctimas y damnificados)
- **Ley 21.663** — Marco Nacional de Ciberseguridad (servicios esenciales)
- **Ley 18.046** — Régimen jurídico de Cuerpos de Bomberos

---

## 🔒 Seguridad

- Las credenciales y el archivo `.env` **nunca** se suben a GitHub (están en `.gitignore`)
- La base de datos SQLite con datos de alertas tampoco se sube
- Las notificaciones nativas respetan el permiso del usuario
- Los datos personales en fichas FIB están sujetos a la Ley 19.628

---

## 📄 Licencia

© SENAPRED · COEP Regional
Desarrollo: **Veltrix Integral · Ecosistema Digital 360**
