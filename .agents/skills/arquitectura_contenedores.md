---
name: Arquitectura Contenedores ISO 40ft
description: Reglas estructurales inquebrantables para diseño BIM/CAM de viviendas modulares en contenedores marítimos ISO 668. Normas CTE España + Eurocode 3.
---

# Skill: Ingeniería Estructural BIM — Contenedores 40' HC

## Constantes Universales (HARD RULES — Norma ISO 668)

### Dimensiones Exactas del Chasis
| Medida | Exterior (mm) | Interior útil (mm) |
|---|---|---|
| **Largo** | 12,192 | 12,032 |
| **Ancho** | 2,438 | 2,352 |
| **Alto (High Cube)** | 2,896 | 2,698 |

### Offset de Envolvente (Aislamiento + Acabado)
- **Paredes laterales**: 43mm (chapa) + 60mm (PUR/Lana Roca) + 13mm (pladur/abedul) = **116mm** mínimo
- **Suelo**: Steel cross-members 108mm + tarima flotante 15mm = **123mm**
- **Techo**: Corrugación 90mm + aislamiento + falso techo 25mm = **115mm**

## Zonas de Peligro Estructural

> [!CAUTION]
> PROHIBIDO realizar cortes a menos de 200mm de:
> - Corner Castings (fundiciones de esquina)
> - Rieles superior e inferior (Top/Bottom Side Rail)
> - Cross Members del suelo (vigas transversales)

### Headers (Refuerzos) Obligatorios tras Corte
- Corte < 1500mm ancho: Header de tubo 80×40×3mm
- Corte 1500-3000mm: Header de tubo 100×50×4mm + column posts
- Corte > 3000mm: Requiere cálculo estructural específico (PROHIBIDO sin ingeniero)

## Capas DXF (Layer System)
| Capa | Color DXF | Contenido |
|---|---|---|
| `01_ACERO_BASE` | Blanco (7) | Chasis y estructura original |
| `02_CORTES_PLASMA` | Rojo (1) | Sustracciones booleanas (ventanas/puertas) |
| `03_REFUERZOS` | Amarillo (2) | Headers, column posts, premarcos |
| `04_TABIQUERIA` | Verde (3) | Divisiones interiores (PYL/madera) |
| `05_MEP` | Cian (4) | Fontanería, electricidad, climatización |
| `06_ACABADOS` | Magenta (6) | Revestimientos, tarima, pladur |

## Operaciones Booleanas para Cortes
```
modelo_final = modelo_chasis - polígono_ventana_1 - polígono_ventana_2 - polígono_puerta
```
- Cada sustracción genera automáticamente un premarco de refuerzo de 100×50mm perimetral.
- El DXF del corte debe incluir una cota dimensional automática (width × height).

## Tabiquería Interior
- **Espesor mínimo**: 70mm (montante 46mm + pladur 2×13mm)
- **Espesor estándar**: 90mm (montante 70mm + pladur 2×13mm, permite paso de instalaciones)
- **Sistema húmedo (baño)**: 90mm + placa hidrófuga
- Los tabiques NO son estructurales: no conectan con vigas del techo

## Normativa CTE España (Obligatoria)
- **DB-HE** (Eficiencia Energética): U-value paredes < 0.38 W/m²K (zona C)
- **DB-HS** (Salubridad): Ventilación mínima 6.3 l/s por persona dormitorio
- **DB-SI** (Incendios): Resistencia al fuego REI-60 en estructura
- **DB-SUA** (Accesibilidad): Pasillo mínimo 800mm, puerta mínima 725mm libre

## BOM Automático (Cálculo desde Geometría)
A partir de los vectores CAD generados, calcular:
1. **Acero**: Metros lineales de tubo estructural para refuerzos (perímetro de cada corte × 2 lados)
2. **Aislamiento**: Área total m² de paredes interiores menos huecos
3. **Pladur**: Área total m² (ambas caras de tabiques + techos)
4. **Tarima**: Área planta interior en m²
5. **Tornillería**: Estimación por metro lineal de perfil
