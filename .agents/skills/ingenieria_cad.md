---
name: Ingeniería CAD Paramétrica
description: Reglas estrictas para generar modelos paramétricos 2D exactos y milimétricos con Maker.js para fabricación CNC. Cero alucinaciones, todo ingeniería matemática.
---

# Skill: Ingeniería CAD Paramétrica con Maker.js

## Objetivo
Escribir modelos paramétricos en 2D exactos y milimétricos usando `makerjs`. NADA de medidas inventadas. Todo es ingeniería matemática estricta para fabricación CNC.

## Reglas de Ingeniería (Rules of Engagement)

### 1. Unidades
- **Todo el sistema opera en milímetros (mm).** Sin excepciones.
- DXF y SVG se exportan en mm reales.

### 2. Lógica de Ensamblaje (Thickness-Aware)
- Tener SIEMPRE en cuenta el grosor del material (`thickness`).
- Si una base va encajada entre dos laterales:
  ```
  ancho_real_base = width - (thickness × 2)
  ```
- Si un estante va entre laterales con trasera:
  ```
  profundidad_estante = depth - backThickness - 2mm (holgura)
  ```

### 3. Herrajes Reales (Constantes Industriales)
| Herraje | Diámetro (mm) | Offset del borde |
|---|---|---|
| Minifix Cam | Ø15 | 37mm desde canto |
| Minifix Bolt | Ø5 | 9.5mm desde canto perpendicular |
| Bisagra Blum/Hettich | Ø35 (copa) | 22.5mm del canto |
| Espiga Haya | Ø8 | Variable |
| Pin de Estante (System 32) | Ø5 | cada 32mm |

### 4. Salida Determinista
- Exportar SIEMPRE a:
  - **SVG** → Visor web inline en React
  - **DXF** → Descarga directa para máquina CNC
- Cada pieza debe tener un `label` único siguiendo nomenclatura: `A_LAT_IZQ`, `B_SUP`, `C_EST_1`, `D_TRAS`, `E_PUERTA_1`, `F_CAJON_1`

### 5. Validaciones Obligatorias
- ❌ **PROHIBIDO**: Agujero a menos de 8mm del borde (riesgo de rotura)
- ❌ **PROHIBIDO**: Panel más estrecho que 50mm (no se puede cantear)
- ✅ **OBLIGATORIO**: Shadow gap de 2mm entre puerta y carcasa
- ✅ **OBLIGATORIO**: Holgura de 2mm en estantes para dilatación

### 6. Materiales Estándar UNYKA
| Material | Espesor | Uso |
|---|---|---|
| Abedul Fenólico | 18mm | Estructura principal |
| MDF Hidrófugo | 18mm | Baños y cocinas |
| HDF | 3mm | Traseras de armarios |
| Contrachapado Abedul | 15mm | Cajones |
| Tablero Melamina | 18mm | Estantes económicos |

### 7. Chapas de Tablero CNC
- Dimensión estándar: **2440 × 1220 mm**
- Rendimiento de corte: **85%** (15% merma incluido kerf de 3.2mm)
- Nesting: Siempre optimizar para mínimo número de chapas
