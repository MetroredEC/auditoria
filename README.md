# Auditoría Médica (SPA demo)

**Upload & Play** – proyecto listo para publicar en GitHub Pages. UI completa sin backend.

> ⚠️ **Privacidad:** Demo UI en GitHub Pages; **no** subas datos reales/PII.

## Stack
React + TypeScript + Vite, Zustand, Day.js, Papa Parse, SheetJS (XLSX), Dexie (IndexedDB), Chart.js (opcional en el dashboard), jsPDF/html2canvas (genera PDF - pendiente de ejemplo básico), FileSaver.

## Estructura
- `src/` componentes, páginas, store y utilidades
- `public/data/` datasets de ejemplo: `ARC_AUDITORIA_MEDICA.csv`, `BASE_PEDIDOS.csv`, `parametros_auditoria.csv`, `estratificacion.json`, `users.json`, `centros.json` (puedes reemplazarlos o cargar por UI)
- `scripts/postbuild.cjs` crea `404.html` para SPA routing en GitHub Pages

## Cómo correr localmente
```bash
npm i
npm run dev
```
Abrir http://localhost:5173

## Build & Deploy
```bash
npm run build
# publicar a gh-pages
npm run deploy
```
El `vite.config.ts` usa `base: './'` para funcionar bajo cualquier nombre de repo. El script `postbuild` crea `404.html` para el fallback de SPA en GitHub Pages.

## Usuarios demo
- **Admin**: `admin@demo.local` / `Admin123!`
- **Auditor**: `auditor@demo.local` / `Auditor123!`

*Puedes editar/añadir usuarios en* `public/data/users.json` *(campo `password` solo existe para la demo).*

## Flujo de uso
1. **Login** (simulado).
2. En **Administración**, carga los archivos base si quieres reemplazar los de ejemplo:
   - `ARC_AUDITORIA_MEDICA.csv`
   - `BASE PEDIDOS.xlsx` (sheet: *Export*)
   - `parametros_auditoria.csv` (Anexo 5)
   - `estratificacion.json` (Anexo 2)
   - `centros.json` (mapea centro→ciudad)
3. **Asignaciones** → *Auto-asignar* (round-robin por especialidad). Edita manualmente si deseas.
4. **Auditorías** → el auditor ve sus asignaciones, ejecuta el formulario 1/0/NA y guarda. Score por HC = #1 válidos / # aplicables.
5. **Base Pedidos (Alertas)** → carga semanal `BASE PEDIDOS.xlsx`, genera alertas:
   - Reconsulta a 7 días (misma especialidad).
   - Exceso de medicación (>5), laboratorio (≥5), imagen (≥2).
6. **Retroalimentación** → alta/edición/kanban de hallazgos.
7. **Dashboard** con KPIs y semáforos según metas.
8. **Configuración** → exportar/importar estado (JSON), toggle de PII.

## Columnas esperadas
- **ARC_AUDITORIA_MEDICA.csv**: `FECHA_ADMISION` (o `FECHA ADMISION`), `CENTRO_MEDICO`, `ESPECIALIDAD`, `NOMBRE_MEDICO`, `ADMISION`, `HISTORIA CLINICA`, `NOMBRES COMPLETOS`.
- **BASE PEDIDOS.xlsx** (*Export*): `FECHA ADMISION`, `CENTRO_MEDICO`, `ESPECIALIDAD`, `NOMBRE_MEDICO`, `ADMISION`, `DIAG PRINCIPAL`, `DIAG COD 2`, `DIAG COD 3`, `# PEDIDOS IMG`, `# PEDIDOS LAB`, `# RECETAS`, `# DIAGNOSTICOS`.

> El parser limpia BOM, espaciado y tabs, y normaliza fechas (`dd/mm/yyyy` o `yyyy-mm-dd`).

## KPIs implementados
- **# auditorías realizadas**
- **Cumplimiento de calidad en el registro clínico** = (# HC score ≥ 90%) / (Total auditadas) × 100
- **Índice de eficiencia en toma de signos vitales** = (# HC con `Signos vitales completos`) / (Total auditadas) × 100
- **Pertinencia de exámenes complementarios** = (# HC `Pertinente`) / (Total auditadas) × 100
- **Cumplimiento de guías de práctica clínica** = (# HC con adherencia) / (Total auditadas) × 100
- **Cumplimiento de auditorías por médico auditor** = (Realizadas) / (Planificadas) × 100
- **Cumplimiento en retroalimentación y seguimiento** = (Hallazgos marcados Enviado/Cerrado antes de fecha límite) / (Hallazgos que requieren retroalimentación) × 100
- **Índice de reconsulta mensual** = (# pacientes con ≥2 citas en misma especialidad en el mes) / (# pacientes únicos del mes) × 100
- **Índices de uso** (BASE PEDIDOS): totales y promedios de laboratorios e imágenes

Las fórmulas replican el **Procedimiento MTR-GM-PR-007** (ver Anexo de indicadores).

## Parámetros de auditoría (Anexo 5)
`public/data/parametros_auditoria.csv` define los campos 1/0/NA y mapea algunos a KPIs (`clave_kpi`). Puedes editar y recargar por UI.

## Estratificación (Anexo 2)
`public/data/estratificacion.json` define mínimos por especialidad. Si no existe, se usa distribución proporcional.

## Seguridad / PII
- Nombres e historia clínica se enmascaran por defecto (toggle en **Configuración**).
- Hash de paciente: `hash(HISTORIA CLINICA | nombre | admisión)` sólo en memoria/cliente.

## Exportaciones
- **Configuración** → JSON completo del estado (para backup).
- Otras exportaciones CSV/PDF pueden añadirse fácilmente con `jsPDF`/`FileSaver` (ver TODO).

## TODOs / Roadmap corto
- Exportar PDF por HC y por médico (plantilla con logo).
- Desgloses por ciudad/especialidad/médico con gráficos (Chart.js).
- Tabla AG Grid con filtros avanzados.
- ABM de usuarios con persistencia en IndexedDB.
- Estratificación proporcional configurable al 100% (actualmente round-robin simple).

---

© 2025 Demo. Licencia MIT.
