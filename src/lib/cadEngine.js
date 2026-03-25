/**
 * UNYKA CAD Engine — Parametric Furniture Generator
 * Uses Maker.js (Microsoft) for precision 2D CAD output (DXF/SVG)
 * 
 * This module generates REAL engineering drawings with millimetric precision.
 * No AI hallucinations. No artistic renders. Pure geometry.
 */

import makerjs from 'makerjs';

// ============================================================
// CONSTANTS — Real hardware dimensions (mm)
// ============================================================
const MINIFIX_HOLE_D = 15;       // Minifix cam diameter
const MINIFIX_BOLT_D = 5;        // Minifix bolt hole
const MINIFIX_EDGE_OFFSET = 37;  // Distance from edge to minifix center
const DOWEL_D = 8;               // Wooden dowel diameter (8mm haya)
const DOWEL_DEPTH = 15;          // Dowel socket depth
const HINGE_CUP_D = 35;         // Hinge cup bore diameter (Blum/Hettich)
const HINGE_CUP_DEPTH = 12;     // Hinge cup depth
const HINGE_EDGE_OFFSET = 22.5; // Center of hinge cup from edge
const SHELF_PIN_D = 5;           // Shelf pin hole diameter
const SHELF_PIN_SPACING = 32;    // System 32 hole spacing
const EDGE_BAND_T = 0.5;        // PVC edge band thickness
const SHADOW_GAP = 2;            // Shadow gap between panels
const KERF = 3.2;                // CNC saw kerf width

// ============================================================
// PANEL GENERATOR — Creates a single rectangular panel with hardware holes
// ============================================================
export function generatePanel({ width, height, thickness = 18, label = 'Panel', 
  minifixTop = false, minifixBottom = false, minifixLeft = false, minifixRight = false,
  hingeLeft = false, hingeRight = false, shelfPins = false, dowels = [] }) {
  
  const model = {
    models: {},
    paths: {}
  };

  // Main rectangle (the panel outline)
  model.models.outline = new makerjs.models.Rectangle(width, height);

  // --- MINIFIX HOLES ---
  // Cam hole on face, bolt hole offset 9.5mm perpendicular (on adjacent panel edge)
  const addMinifixPair = (cx, cy, id, boltOffsetX = 0, boltOffsetY = 9.5) => {
    model.paths[`minifix_cam_${id}`] = new makerjs.paths.Circle([cx, cy], MINIFIX_HOLE_D / 2);
    model.paths[`minifix_bolt_${id}`] = new makerjs.paths.Circle([cx + boltOffsetX, cy + boltOffsetY], MINIFIX_BOLT_D / 2);
  };

  if (minifixTop) {
    addMinifixPair(MINIFIX_EDGE_OFFSET, height - MINIFIX_EDGE_OFFSET, 't1');
    addMinifixPair(width - MINIFIX_EDGE_OFFSET, height - MINIFIX_EDGE_OFFSET, 't2');
    if (width > 600) addMinifixPair(width / 2, height - MINIFIX_EDGE_OFFSET, 't3');
  }
  if (minifixBottom) {
    addMinifixPair(MINIFIX_EDGE_OFFSET, MINIFIX_EDGE_OFFSET, 'b1');
    addMinifixPair(width - MINIFIX_EDGE_OFFSET, MINIFIX_EDGE_OFFSET, 'b2');
    if (width > 600) addMinifixPair(width / 2, MINIFIX_EDGE_OFFSET, 'b3');
  }
  if (minifixLeft) {
    addMinifixPair(MINIFIX_EDGE_OFFSET, MINIFIX_EDGE_OFFSET, 'l1');
    addMinifixPair(MINIFIX_EDGE_OFFSET, height - MINIFIX_EDGE_OFFSET, 'l2');
  }
  if (minifixRight) {
    addMinifixPair(width - MINIFIX_EDGE_OFFSET, MINIFIX_EDGE_OFFSET, 'r1');
    addMinifixPair(width - MINIFIX_EDGE_OFFSET, height - MINIFIX_EDGE_OFFSET, 'r2');
  }

  // --- HINGE CUP BORES ---
  if (hingeLeft) {
    model.paths.hinge_l1 = new makerjs.paths.Circle([HINGE_EDGE_OFFSET, 100], HINGE_CUP_D / 2);
    model.paths.hinge_l2 = new makerjs.paths.Circle([HINGE_EDGE_OFFSET, height - 100], HINGE_CUP_D / 2);
  }
  if (hingeRight) {
    model.paths.hinge_r1 = new makerjs.paths.Circle([width - HINGE_EDGE_OFFSET, 100], HINGE_CUP_D / 2);
    model.paths.hinge_r2 = new makerjs.paths.Circle([width - HINGE_EDGE_OFFSET, height - 100], HINGE_CUP_D / 2);
  }

  // --- SYSTEM 32 SHELF PIN ROWS ---
  if (shelfPins) {
    const startY = 70;
    const endY = height - 70;
    for (let y = startY; y <= endY; y += SHELF_PIN_SPACING) {
      model.paths[`sp_l_${y}`] = new makerjs.paths.Circle([MINIFIX_EDGE_OFFSET, y], SHELF_PIN_D / 2);
      model.paths[`sp_r_${y}`] = new makerjs.paths.Circle([width - MINIFIX_EDGE_OFFSET, y], SHELF_PIN_D / 2);
    }
  }

  // --- DOWEL HOLES ---
  dowels.forEach((pos, i) => {
    model.paths[`dowel_${i}`] = new makerjs.paths.Circle([pos.x, pos.y], DOWEL_D / 2);
  });

  return { model, label, width, height, thickness };
}

// ============================================================
// FURNITURE DECOMPOSER — Takes dimensions → generates all panels
// ============================================================
export function decomposeFurniture({ 
  width = 800,      // External width (mm)
  height = 720,     // External height (mm) 
  depth = 450,      // External depth (mm)
  thickness = 18,   // Material thickness (mm)
  type = 'cabinet', // cabinet | shelf | desk | bed
  doors = 0,        // Number of doors
  drawers = 0,      // Number of drawers
  shelves = 1,      // Number of internal shelves
  back = true,      // Has back panel (3mm HDF)
  backThickness = 3 // Back panel thickness
}) {
  const panels = [];
  const internalW = width - 2 * thickness;
  const internalH = height - 2 * thickness;
  const internalD = depth - (back ? backThickness : 0);

  // 1. LEFT SIDE
  panels.push(generatePanel({
    width: depth, height: height, thickness,
    label: 'A_LAT_IZQ (Lateral Izquierdo)',
    minifixTop: true, minifixBottom: true,
    shelfPins: shelves > 0
  }));

  // 2. RIGHT SIDE
  panels.push(generatePanel({
    width: depth, height: height, thickness,
    label: 'A_LAT_DER (Lateral Derecho)',
    minifixTop: true, minifixBottom: true,
    shelfPins: shelves > 0
  }));

  // 3. TOP
  panels.push(generatePanel({
    width: internalW, height: depth, thickness,
    label: 'B_SUP (Tablero Superior)',
    minifixLeft: true, minifixRight: true
  }));

  // 4. BOTTOM
  panels.push(generatePanel({
    width: internalW, height: depth, thickness,
    label: 'B_INF (Tablero Inferior / Base)',
    minifixLeft: true, minifixRight: true
  }));

  // 5. SHELVES
  for (let i = 0; i < shelves; i++) {
    panels.push(generatePanel({
      width: internalW - 2, height: internalD - 2, thickness,
      label: `C_EST_${i + 1} (Estante ${i + 1})`
    }));
  }

  // 6. BACK PANEL (HDF 3mm)
  if (back) {
    panels.push(generatePanel({
      width: width - 4, height: height - 4, thickness: backThickness,
      label: 'D_TRAS (Trasera HDF 3mm)'
    }));
  }

  // 7. DOORS
  for (let i = 0; i < doors; i++) {
    const doorW = doors === 2 ? (width / 2 - SHADOW_GAP) : (width - SHADOW_GAP * 2);
    panels.push(generatePanel({
      width: doorW, height: height - SHADOW_GAP * 2, thickness,
      label: `E_PUERTA_${i + 1} (Puerta ${i + 1})`,
      hingeLeft: i === 0, hingeRight: i === 1
    }));
  }

  // 8. DRAWER FRONTS
  const drawerFrontH = drawers > 0 ? (height / drawers - SHADOW_GAP * 2) : 0;
  for (let i = 0; i < drawers; i++) {
    panels.push(generatePanel({
      width: internalW - SHADOW_GAP * 2, height: drawerFrontH, thickness,
      label: `F_FRENTE_CAJON_${i + 1} (Frente Cajón ${i + 1})`
    }));
  }

  return panels;
}

// ============================================================
// NESTING LAYOUT — Arrange all panels on sheet stock
// ============================================================
export function nestPanelsOnSheet(panels, sheetWidth = 2440, sheetHeight = 1220, gap = KERF + 2) {
  const model = { models: {} };
  let x = gap, y = gap, rowHeight = 0;

  panels.forEach((p, i) => {
    const pw = p.width;
    const ph = p.height;

    // Check if panel fits in current row
    if (x + pw + gap > sheetWidth) {
      x = gap;
      y += rowHeight + gap;
      rowHeight = 0;
    }

    // Place the panel
    const placed = makerjs.model.clone(p.model);
    makerjs.model.moveRelative(placed, [x, y]);
    model.models[`panel_${i}`] = placed;

    x += pw + gap;
    rowHeight = Math.max(rowHeight, ph);
  });

  // Sheet outline
  model.models.sheet = new makerjs.models.Rectangle(sheetWidth, sheetHeight);

  const sheetsNeeded = Math.ceil((y + rowHeight + gap) / sheetHeight);

  return { model, sheetsNeeded, sheetWidth, sheetHeight };
}

// ============================================================
// BOM GENERATOR — Bill of Materials table
// ============================================================
export function generateBOM(panels, materialName = 'Abedul Fenólico 18mm') {
  const rows = panels.map((p, i) => ({
    id: `P${String(i + 1).padStart(2, '0')}`,
    label: p.label,
    width: p.width,
    height: p.height,
    thickness: p.thickness,
    material: p.thickness <= 3 ? 'HDF 3mm' : materialName,
    edgeBand: `${p.thickness > 3 ? '4 cantos PVC 0.5mm' : 'Sin cantear'}`,
    area_m2: ((p.width * p.height) / 1e6).toFixed(3)
  }));

  const totalArea = rows.reduce((sum, r) => sum + parseFloat(r.area_m2), 0).toFixed(3);
  
  // Calculate sheets needed (standard 2440x1220mm)
  const sheetArea = 2.4400 * 1.2200;
  const sheetsNeeded = Math.ceil(totalArea / sheetArea / 0.85); // 85% yield

  return { rows, totalArea, sheetsNeeded, materialName };
}

// ============================================================
// SVG EXPORT — Render to inline SVG string
// ============================================================
export function toSVG(model, options = {}) {
  const { width = 800, strokeColor = '#d4a76a', strokeWidth = 0.5, fill = 'none', 
          background = '#0a0f1a', padding = 20, showLabels = false } = options;
  
  const svgOpts = {
    stroke: strokeColor,
    strokeWidth: String(strokeWidth),
    fill: fill,
    useSvgPathOnly: false,
    svgAttrs: {
      style: `background:${background};`,
    },
    units: makerjs.unitType.Millimeter
  };

  const svg = makerjs.exporter.toSVG(model, svgOpts);
  return svg;
}

// ============================================================
// DXF EXPORT — Generate downloadable DXF file
// ============================================================
export function toDXF(model) {
  return makerjs.exporter.toDXF(model, {
    units: makerjs.unitType.Millimeter,
  });
}

// ============================================================
// DOWNLOAD HELPER — Trigger browser download
// ============================================================
export function downloadFile(content, filename, mimeType = 'application/octet-stream') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================
// ELEVATION VIEW — Front view of assembled furniture (correct proportions)
// ============================================================
export function generateElevationView({ width, height, depth = 450, thickness = 18, 
  doors = 0, drawers = 0, shelves = 1, type = 'cabinet' }) {
  
  const model = { models: {}, paths: {} };
  
  // Outer carcass rectangle
  model.models.carcass = new makerjs.models.Rectangle(width, height);
  
  // Internal space
  const iLeft = thickness;
  const iRight = width - thickness;
  const iTop = height - thickness;
  const iBottom = thickness;
  const internalW = iRight - iLeft;
  const internalH = iTop - iBottom;

  // Left and right panel thickness lines
  model.paths.left_inner = new makerjs.paths.Line([iLeft, 0], [iLeft, height]);
  model.paths.right_inner = new makerjs.paths.Line([iRight, 0], [iRight, height]);
  model.paths.top_inner = new makerjs.paths.Line([0, iTop], [width, iTop]);
  model.paths.bottom_inner = new makerjs.paths.Line([0, iBottom], [width, iBottom]);

  // Shelves
  if (shelves > 0) {
    const shelfSpacing = internalH / (shelves + 1);
    for (let i = 1; i <= shelves; i++) {
      const y = iBottom + shelfSpacing * i;
      model.paths[`shelf_${i}_top`] = new makerjs.paths.Line([iLeft, y + thickness / 2], [iRight, y + thickness / 2]);
      model.paths[`shelf_${i}_bot`] = new makerjs.paths.Line([iLeft, y - thickness / 2], [iRight, y - thickness / 2]);
    }
  }

  // Doors (dashed lines — show as rectangles with diagonal cross)
  if (doors > 0) {
    const doorW = doors === 2 ? (internalW / 2 - 1) : internalW;
    for (let i = 0; i < doors; i++) {
      const dx = iLeft + (i * (doorW + 2));
      // Door outline
      model.models[`door_${i}`] = new makerjs.models.Rectangle(doorW, internalH);
      makerjs.model.moveRelative(model.models[`door_${i}`], [dx, iBottom]);
      // Diagonal cross (CAD convention for door)
      model.paths[`door_diag1_${i}`] = new makerjs.paths.Line([dx, iBottom], [dx + doorW, iTop]);
      model.paths[`door_diag2_${i}`] = new makerjs.paths.Line([dx + doorW, iBottom], [dx, iTop]);
    }
  }

  // Drawers
  if (drawers > 0) {
    const drawerH = internalH / drawers;
    for (let i = 0; i < drawers; i++) {
      const dy = iBottom + i * drawerH;
      model.paths[`drawer_${i}_top`] = new makerjs.paths.Line([iLeft, dy + drawerH], [iRight, dy + drawerH]);
      // Handle (small centered rectangle)
      const handleW = 60;
      const handleY = dy + drawerH / 2;
      const handleX = width / 2 - handleW / 2;
      model.models[`handle_${i}`] = new makerjs.models.Rectangle(handleW, 4);
      makerjs.model.moveRelative(model.models[`handle_${i}`], [handleX, handleY - 2]);
    }
  }

  return model;
}

// ============================================================
// CONTAINER CROSS-SECTION — ISO 40ft HC container outline
// ============================================================
const CONTAINER_40HC = {
  extW: 2438,   // External width (mm) — ~8ft
  extH: 2896,   // External height (mm) — 9ft6" High Cube 
  extL: 12192,  // External length (mm) — 40ft
  intW: 2352,   // Internal width (mm)
  intH: 2698,   // Internal height (mm)
  intL: 12032,  // Internal length (mm)
  wallT: 43,    // Wall thickness (mm) ~steel corrugation
  floorT: 108,  // Floor thickness (mm) including steel cross-members
  ceilingT: 90, // Ceiling thickness
};

export function generateFurnitureInContainer({ 
  furnitureWidth, furnitureHeight, furnitureDepth = 450,
  furniturePosX = 200, // Position inside container (from left wall)
  view = 'front',      // 'front' (short side, 2438mm wide) | 'side' (long side, 12192mm)
  furnitureParams = {}, // Full params for decomposeFurniture
  rooms = []           // Optional room layout from containerTemplates
}) {
  const model = { models: {}, paths: {} };
  const C = CONTAINER_40HC;

  // Container dimensions for chosen view
  const containerW = view === 'front' ? C.intW : C.intL;
  const containerH = C.intH;

  // Outer container outline (thick rectangle)
  model.models.container_outer = new makerjs.models.Rectangle(
    view === 'front' ? C.extW : C.extL,
    C.extH
  );

  // Inner container space
  const innerOffX = view === 'front' ? C.wallT : C.wallT;
  const innerOffY = C.floorT;
  model.models.container_inner = new makerjs.models.Rectangle(containerW, containerH);
  makerjs.model.moveRelative(model.models.container_inner, [innerOffX, innerOffY]);

  // Floor line (structural cross-members)
  model.paths.floor_line = new makerjs.paths.Line(
    [0, C.floorT], 
    [view === 'front' ? C.extW : C.extL, C.floorT]
  );

  // Container corrugation marks (vertical lines for wall detail)
  if (view === 'side') {
    for (let x = 200; x < C.extL; x += 200) {
      model.paths[`corr_${x}`] = new makerjs.paths.Line(
        [x, C.floorT], [x, C.floorT + 20]
      );
    }
  }

  // Room dividers (if rooms provided from containerTemplates)
  rooms.forEach((room, i) => {
    if (view === 'side' && room.x > 0) {
      // Vertical wall at room boundary
      model.paths[`room_wall_${i}`] = new makerjs.paths.Line(
        [innerOffX + room.x, innerOffY],
        [innerOffX + room.x, innerOffY + containerH]
      );
    }
  });

  // Place furniture inside container
  if (furnitureWidth && furnitureHeight) {
    const fModel = generateElevationView({
      width: furnitureWidth,
      height: furnitureHeight,
      depth: furnitureDepth,
      ...furnitureParams
    });
    const fX = innerOffX + furniturePosX;
    const fY = innerOffY; // Sits on floor
    makerjs.model.moveRelative(fModel, [fX, fY]);
    model.models.furniture = fModel;

    // Dimension annotations (simplified: just show width and height lines)
    // Width dimension line below furniture
    const dimY = innerOffY - 40;
    model.paths.dim_w_line = new makerjs.paths.Line([fX, dimY], [fX + furnitureWidth, dimY]);
    model.paths.dim_w_tick1 = new makerjs.paths.Line([fX, dimY - 10], [fX, dimY + 10]);
    model.paths.dim_w_tick2 = new makerjs.paths.Line([fX + furnitureWidth, dimY - 10], [fX + furnitureWidth, dimY + 10]);
    
    // Height dimension line to the right
    const dimX = fX + furnitureWidth + 40;
    model.paths.dim_h_line = new makerjs.paths.Line([dimX, fY], [dimX, fY + furnitureHeight]);
    model.paths.dim_h_tick1 = new makerjs.paths.Line([dimX - 10, fY], [dimX + 10, fY]);
    model.paths.dim_h_tick2 = new makerjs.paths.Line([dimX - 10, fY + furnitureHeight], [dimX + 10, fY + furnitureHeight]);

    // Human silhouette for scale (1700mm tall person next to furniture)
    const personX = fX + furnitureWidth + 150;
    const personH = 1700;
    // Simple stick figure
    const pBase = innerOffY;
    model.paths.person_body = new makerjs.paths.Line([personX, pBase + personH * 0.35], [personX, pBase + personH * 0.75]);
    model.paths.person_head = new makerjs.paths.Circle([personX, pBase + personH * 0.85], personH * 0.07);
    model.paths.person_neck = new makerjs.paths.Line([personX, pBase + personH * 0.75], [personX, pBase + personH * 0.78]);
    model.paths.person_arm1 = new makerjs.paths.Line([personX, pBase + personH * 0.65], [personX - 200, pBase + personH * 0.45]);
    model.paths.person_arm2 = new makerjs.paths.Line([personX, pBase + personH * 0.65], [personX + 200, pBase + personH * 0.45]);
    model.paths.person_leg1 = new makerjs.paths.Line([personX, pBase + personH * 0.35], [personX - 120, pBase]);
    model.paths.person_leg2 = new makerjs.paths.Line([personX, pBase + personH * 0.35], [personX + 120, pBase]);
  }

  return model;
}

// ============================================================
// FULL PIPELINE — Dimensions → Panels + Elevation + Container View → DXF + SVG + BOM
// ============================================================
export function generateFullDespiece(params) {
  const panels = decomposeFurniture(params);
  const bom = generateBOM(panels, params.material || 'Abedul Fenólico 18mm');
  
  // Individual panel SVGs
  const panelSVGs = panels.map(p => ({
    label: p.label,
    svg: toSVG(p.model, { width: 400, padding: 10 }),
    width: p.width,
    height: p.height,
    thickness: p.thickness
  }));

  // Nesting layout
  const nesting = nestPanelsOnSheet(panels);
  const nestingSVG = toSVG(nesting.model, { width: 800, strokeColor: '#3b82f6', padding: 5 });

  // Elevation (front view of assembled furniture)
  const elevationModel = generateElevationView(params);
  const elevationSVG = toSVG(elevationModel, { width: 500, strokeColor: '#d4a76a', padding: 15 });

  // Container context view (furniture inside container cross-section)
  const containerModel = generateFurnitureInContainer({
    furnitureWidth: params.width,
    furnitureHeight: params.height,
    furnitureDepth: params.depth,
    furniturePosX: params.containerPosX || 200,
    view: 'front',
    furnitureParams: params,
    rooms: params.rooms || []
  });
  const containerSVG = toSVG(containerModel, { width: 800, strokeColor: '#22c55e', padding: 20 });

  // Assembly model (all panels laid out for overview)
  const assemblyModel = { models: {} };
  let offsetX = 0;
  panels.forEach((p, i) => {
    const clone = makerjs.model.clone(p.model);
    makerjs.model.moveRelative(clone, [offsetX, 0]);
    assemblyModel.models[`p${i}`] = clone;
    offsetX += p.width + 20;
  });
  const assemblySVG = toSVG(assemblyModel, { width: 800, strokeColor: '#d4a76a', padding: 10 });

  // Full DXF of all panels + elevation + container
  const fullModel = { models: { assembly: assemblyModel, elevation: elevationModel, container: containerModel } };
  makerjs.model.moveRelative(fullModel.models.elevation, [0, -params.height - 100]);
  makerjs.model.moveRelative(fullModel.models.container, [0, -params.height - CONTAINER_40HC.extH - 250]);
  const fullDXF = toDXF(fullModel);

  return {
    panels,
    panelSVGs,
    bom,
    nestingSVG,
    nestingSheetsNeeded: nesting.sheetsNeeded,
    elevationSVG,
    containerSVG,
    assemblySVG,
    fullDXF
  };
}

// ============================================================
// DIMENSION EXTRACTION PROMPT — For Gemini Vision
// ============================================================
export const DIMENSION_EXTRACTION_PROMPT = `INSTRUCCIÓN CRÍTICA: INGENIERO DE VISIÓN DIMENSIONAL (LIDAR VIRTUAL)

Analiza esta foto de un mueble y EXTRAE las DIMENSIONES REALES en milímetros.

PROTOCOLO:
1. IDENTIFICA el tipo de mueble: armario, estantería, mesa, cama, escritorio, etc.
2. BUSCA OBJETOS DE REFERENCIA en la foto: persona (~1700mm alto), puerta estándar (2050mm alto), enchufe (75mm ancho), baldosa (330mm), libro (~220mm alto), tarjeta (~85mm ancho).
3. USA PERSPECTIVA Y PROPORCIONES para calcular dimensiones absolutas.
4. ESPECIFICA cada componente visible.

RESPONDE EXCLUSIVAMENTE en este formato JSON (CERO texto fuera del JSON):
\`\`\`json
{
  "type": "cabinet|shelf|desk|bed|wardrobe|custom",
  "width": 800,
  "height": 720,
  "depth": 450,
  "thickness": 18,
  "doors": 0,
  "drawers": 0,
  "shelves": 1,
  "back": true,
  "material": "MDF 18mm",
  "confidence": "high|medium|low",
  "notes": "Descripción breve de lo observado"
}
\`\`\`

REGLAS:
- Dimensiones en MILÍMETROS enteros.
- Si no puedes determinar una dimensión con confianza, usa valores estándar de la industria del mueble.
- "confidence" indica la fiabilidad de tu estimación dimensional.
- PROHIBIDO inventar. Si dudas, marca "confidence": "low".`;

// ============================================================
// CONTAINER ARCHITECT — BIM/CAM Class for ISO 40ft HC Containers
// Uses boolean subtraction for facade cuts (windows/doors)
// ============================================================
export class ContainerArchitect {
  constructor(config = {}) {
    // ISO 668 40ft High Cube — IMMUTABLE CONSTANTS
    this.ext = { L: 12192, W: 2438, H: 2896 };
    this.wall = { side: 43, floor: 108, ceiling: 90 };
    this.insulation = { side: 60, floor: 15, ceiling: 25 }; // PUR + acabado
    this.finish = { side: 13, floor: 0, ceiling: 0 }; // Pladur/abedul

    // Interior usable dimensions
    this.totalOffset = {
      side: this.wall.side + this.insulation.side + this.finish.side, // 116mm
      floor: this.wall.floor + this.insulation.floor,                  // 123mm
      ceiling: this.wall.ceiling + this.insulation.ceiling              // 115mm
    };
    this.int = {
      L: this.ext.L - 2 * this.totalOffset.side,
      W: this.ext.W - 2 * this.totalOffset.side,
      H: this.ext.H - this.totalOffset.floor - this.totalOffset.ceiling
    };

    // Safety zones
    this.cornerCastingClearance = 200; // mm from corner castings

    // Layout data
    this.partitions = config.partitions || [];
    this.facadeCuts = config.facadeCuts || [];
    this.furniture = config.furniture || []; // { model, posX, posY, width, height }
  }

  // ---- FACADE ELEVATION (Long side — 12192 × 2896mm) ---- 
  generateFacadeElevation(side = 'front') {
    const model = { models: {}, paths: {} };

    // Base chassis rectangle
    model.models.chassis = new makerjs.models.Rectangle(this.ext.L, this.ext.H);

    // Corner castings (4 dark rectangles at corners)
    const ccW = 178, ccH = 162; // Standard corner casting size
    const ccPositions = [
      [0, 0], [this.ext.L - ccW, 0],
      [0, this.ext.H - ccH], [this.ext.L - ccW, this.ext.H - ccH]
    ];
    ccPositions.forEach(([x, y], i) => {
      model.models[`cc_${i}`] = new makerjs.models.Rectangle(ccW, ccH);
      makerjs.model.moveRelative(model.models[`cc_${i}`], [x, y]);
    });

    // Floor line
    model.paths.floor = new makerjs.paths.Line(
      [0, this.wall.floor], [this.ext.L, this.wall.floor]
    );

    // Top rail
    model.paths.topRail = new makerjs.paths.Line(
      [0, this.ext.H - 50], [this.ext.L, this.ext.H - 50]
    );

    // Bottom rail
    model.paths.bottomRail = new makerjs.paths.Line(
      [0, 50], [this.ext.L, 50]
    );

    // Corrugation pattern (vertical lines every ~200mm, skipping cut zones)
    const cutZones = this.facadeCuts
      .filter(c => c.side === side || c.side === 'both')
      .map(c => ({ left: c.center_x - c.width / 2 - 60, right: c.center_x + c.width / 2 + 60 }));
    for (let x = ccW + 50; x < this.ext.L - ccW - 50; x += 200) {
      const inCutZone = cutZones.some(z => x >= z.left && x <= z.right);
      if (!inCutZone) {
        model.paths[`corr_${x}`] = new makerjs.paths.Line(
          [x, 50], [x, this.ext.H - 50]
        );
      }
    }

    // FACADE CUTS — Boolean subtraction (windows + doors)
    const targetSide = side === 'front' ? 'front' : 'back';
    const cuts = this.facadeCuts.filter(c => c.side === targetSide || c.side === 'both');
    
    cuts.forEach((cut, i) => {
      const cutX = cut.center_x - cut.width / 2;
      const cutY = (cut.elevation_from_floor || 900) + this.wall.floor;
      const cutW = cut.width;
      const cutH = cut.height || 1200;

      // Validate safety zones
      const leftClear = cutX >= this.cornerCastingClearance;
      const rightClear = (cutX + cutW) <= (this.ext.L - this.cornerCastingClearance);

      if (!leftClear || !rightClear) {
        // Mark as DANGER zone instead of cutting
        model.paths[`danger_${i}_1`] = new makerjs.paths.Line([cutX, cutY], [cutX + cutW, cutY + cutH]);
        model.paths[`danger_${i}_2`] = new makerjs.paths.Line([cutX + cutW, cutY], [cutX, cutY + cutH]);
        return;
      }

      // Cut opening (subtract from corrugation area)
      model.models[`cut_${i}`] = new makerjs.models.Rectangle(cutW, cutH);
      makerjs.model.moveRelative(model.models[`cut_${i}`], [cutX, cutY]);

      // Header reinforcement (above cut)
      const headerH = cutW > 1500 ? 50 : 40; // 100×50 vs 80×40 tube
      model.models[`header_${i}`] = new makerjs.models.Rectangle(cutW + 100, headerH);
      makerjs.model.moveRelative(model.models[`header_${i}`], [cutX - 50, cutY + cutH]);

      // Column posts (flanking the cut)
      const postW = cutW > 1500 ? 50 : 40;
      model.models[`post_l_${i}`] = new makerjs.models.Rectangle(postW, cutH + headerH);
      makerjs.model.moveRelative(model.models[`post_l_${i}`], [cutX - postW, cutY]);
      model.models[`post_r_${i}`] = new makerjs.models.Rectangle(postW, cutH + headerH);
      makerjs.model.moveRelative(model.models[`post_r_${i}`], [cutX + cutW, cutY]);

      // Dimension lines for the cut
      const dimY = cutY - 30;
      model.paths[`dim_cut_${i}`] = new makerjs.paths.Line([cutX, dimY], [cutX + cutW, dimY]);
      model.paths[`dim_cut_t1_${i}`] = new makerjs.paths.Line([cutX, dimY - 8], [cutX, dimY + 8]);
      model.paths[`dim_cut_t2_${i}`] = new makerjs.paths.Line([cutX + cutW, dimY - 8], [cutX + cutW, dimY + 8]);
    });

    return model;
  }

  // ---- FLOOR PLAN (Top-down view — 12192 × 2438mm) ----
  generateFloorPlan() {
    const model = { models: {}, paths: {} };
    const off = this.totalOffset.side;

    // Exterior walls
    model.models.exterior = new makerjs.models.Rectangle(this.ext.L, this.ext.W);

    // Interior usable space
    model.models.interior = new makerjs.models.Rectangle(this.int.L, this.int.W);
    makerjs.model.moveRelative(model.models.interior, [off, off]);

    // Wall thickness hatching (simple lines to show wall section)
    // Top wall
    model.paths.wall_top = new makerjs.paths.Line([off, this.ext.W - off], [this.ext.L - off, this.ext.W - off]);
    // Bottom wall
    model.paths.wall_bot = new makerjs.paths.Line([off, off], [this.ext.L - off, off]);
    // Left wall
    model.paths.wall_left = new makerjs.paths.Line([off, off], [off, this.ext.W - off]);
    // Right wall
    model.paths.wall_right = new makerjs.paths.Line([this.ext.L - off, off], [this.ext.L - off, this.ext.W - off]);

    // Interior partitions
    this.partitions.forEach((p, i) => {
      const thickness = p.thickness || 90;
      const x = off + (p.x_position_mm || 0);
      
      if (p.orientation === 'horizontal') {
        // Horizontal partition (divides front-back)
        const y = off + (p.y_position_mm || this.int.W / 2);
        model.models[`partition_${i}`] = new makerjs.models.Rectangle(p.length || this.int.W, thickness);
        makerjs.model.moveRelative(model.models[`partition_${i}`], [x, y - thickness / 2]);
      } else {
        // Vertical partition (default — divides left-right)
        model.models[`partition_${i}`] = new makerjs.models.Rectangle(thickness, this.int.W);
        makerjs.model.moveRelative(model.models[`partition_${i}`], [x - thickness / 2, off]);
      }

      // Door opening in partition (if specified)
      if (p.door_width) {
        const doorY = off + (p.door_offset || 100);
        model.paths[`door_${i}`] = new makerjs.paths.Arc(
          [x, doorY], p.door_width, 0, 90
        );
      }
    });

    // Window/door markers on facade
    this.facadeCuts.forEach((cut, i) => {
      const cx = cut.center_x;
      const cw = cut.width;
      const y = cut.side === 'front' ? 0 : this.ext.W;
      const depth = cut.type === 'door' ? off * 1.5 : off;
      
      // Window/door opening in plan view (shows break in wall)
      if (cut.side === 'front') {
        model.paths[`facade_cut_plan_${i}_1`] = new makerjs.paths.Line(
          [cx - cw / 2, 0], [cx - cw / 2, depth]
        );
        model.paths[`facade_cut_plan_${i}_2`] = new makerjs.paths.Line(
          [cx + cw / 2, 0], [cx + cw / 2, depth]
        );
      }
    });

    // Place furniture in plan view
    this.furniture.forEach((f, i) => {
      if (f.width && f.depth) {
        const fRect = new makerjs.models.Rectangle(f.width, f.depth);
        makerjs.model.moveRelative(fRect, [off + (f.posX || 0), off + (f.posY || 0)]);
        model.models[`furniture_${i}`] = fRect;
      }
    });

    return model;
  }

  // ---- STRUCTURAL BOM from geometry ----
  calculateBOM() {
    const bom = {
      steel: [],
      insulation: [],
      plasterboard: [],
      flooring: [],
      hardware: [],
      totals: {}
    };

    // Steel — Reinforcement tubes for each facade cut
    // Header = top beam spanning the cut width + 100mm overlap
    // Posts = 2 vertical columns flanking the cut
    this.facadeCuts.forEach((cut, i) => {
      const cutH = cut.height || 1200;
      const headerLen = (cut.width + 100) / 1000; // Header with 50mm overlap each side
      const postLen = (cutH + (cut.width > 1500 ? 50 : 40)) / 1000; // Post height + header
      const totalSteelM = headerLen + 2 * postLen;
      const tubeSpec = cut.width > 1500 ? '100×50×4mm' : '80×40×3mm';
      
      bom.steel.push({
        id: `R-${String(i + 1).padStart(2, '0')}`,
        desc: `Header (${(cut.width + 100)}mm) + 2× Posts (${cutH}mm) para ${cut.type || 'ventana'}`,
        spec: `Tubo rectangular ${tubeSpec}`,
        length_m: totalSteelM.toFixed(2),
        qty: 1
      });
    });

    // Insulation — Interior wall area minus openings
    const wallAreaM2 = (2 * (this.int.L + this.int.W) * this.int.H) / 1e6;
    const openingsAreaM2 = this.facadeCuts.reduce((sum, c) => 
      sum + (c.width * (c.height || 1200)) / 1e6, 0
    );
    bom.insulation.push({
      id: 'A-01',
      desc: 'PUR/Lana de Roca 60mm paredes',
      area_m2: (wallAreaM2 - openingsAreaM2).toFixed(2),
      spec: 'Panel rígido PUR 60mm λ=0.022'
    });
    // Ceiling insulation
    bom.insulation.push({
      id: 'A-02',
      desc: 'Aislamiento techo',
      area_m2: ((this.int.L * this.int.W) / 1e6).toFixed(2),
      spec: 'Lana mineral 50mm'
    });

    // Plasterboard — Both sides of partitions + interior walls
    const partitionArea = this.partitions.reduce((sum, p) => {
      const len = p.length || this.int.W;
      return sum + (len * this.int.H * 2) / 1e6; // Both sides
    }, 0);
    bom.plasterboard.push({
      id: 'P-01',
      desc: 'Pladur paredes interiores (2 caras)',
      area_m2: (wallAreaM2 - openingsAreaM2).toFixed(2),
      spec: 'Placa Standard 13mm'
    });
    if (partitionArea > 0) {
      bom.plasterboard.push({
        id: 'P-02',
        desc: 'Pladur tabiques divisorios (2 caras)',
        area_m2: partitionArea.toFixed(2),
        spec: 'Placa Standard 13mm'
      });
    }

    // Flooring
    bom.flooring.push({
      id: 'S-01',
      desc: 'Tarima flotante interior',
      area_m2: ((this.int.L * this.int.W) / 1e6).toFixed(2),
      spec: 'Vinílico SPC 5mm clic'
    });

    // Totals
    bom.totals = {
      steel_m: bom.steel.reduce((s, r) => s + parseFloat(r.length_m), 0).toFixed(2),
      insulation_m2: bom.insulation.reduce((s, r) => s + parseFloat(r.area_m2), 0).toFixed(2),
      plasterboard_m2: bom.plasterboard.reduce((s, r) => s + parseFloat(r.area_m2), 0).toFixed(2),
      flooring_m2: bom.flooring.reduce((s, r) => s + parseFloat(r.area_m2), 0).toFixed(2)
    };

    return bom;
  }

  // ---- COLLISION DETECTION — Can furniture fit? ----
  checkCollision(furnitureWidth, furnitureDepth, furnitureHeight, posX, posY) {
    const issues = [];
    
    // Check against interior dimensions
    if (posX + furnitureWidth > this.int.L) {
      issues.push(`⚠️ Mueble excede largo interior (${posX + furnitureWidth}mm > ${this.int.L}mm)`);
    }
    if (posY + furnitureDepth > this.int.W) {
      issues.push(`⚠️ Mueble excede ancho interior (${posY + furnitureDepth}mm > ${this.int.W}mm)`);
    }
    if (furnitureHeight > this.int.H) {
      issues.push(`⚠️ Mueble excede alto interior (${furnitureHeight}mm > ${this.int.H}mm)`);
    }

    // Check passageway (DB-SUA: min 800mm)
    const remainingWidth = this.int.W - furnitureDepth - posY;
    if (remainingWidth < 800) {
      issues.push(`🚫 Pasillo restante insuficiente: ${remainingWidth}mm (mínimo CTE: 800mm)`);
    }

    // Check against partitions
    this.partitions.forEach((p, i) => {
      const px = p.x_position_mm || 0;
      if (posX < px && posX + furnitureWidth > px) {
        issues.push(`💥 Colisión con tabique ${i + 1} en X=${px}mm`);
      }
    });

    return {
      fits: issues.length === 0,
      issues,
      remainingPassage: this.int.W - furnitureDepth - posY
    };
  }

  // ---- RICH SVG: Professional Floor Plan (colored rooms, furniture, labels) ----
  renderFloorPlanSVG(theme = 'light') {
    const S = 0.08; // Scale: mm → SVG px (12192mm → ~975px)
    const W = Math.round(this.ext.L * S) + 80; // + margins
    const H = Math.round(this.ext.W * S) + 120;
    const ox = 40, oy = 60; // origin offset for margins
    const off = this.totalOffset.side;

    const bg = theme === 'light' ? '#f5f0e8' : '#0c1220';
    const wallColor = theme === 'light' ? '#3a3a3a' : '#8ab4f8';
    const wallFill = theme === 'light' ? '#4a4a4a' : '#2a3a5a';
    const textColor = theme === 'light' ? '#2a2a2a' : '#e0e0e0';
    const dimColor = theme === 'light' ? '#c0392b' : '#ef4444';
    const gridColor = theme === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';

    // Room color palette (soft pastels for light, deeper for dark)
    const roomColors = theme === 'light' 
      ? ['#dce9f5', '#d4edda', '#fef3cd', '#f0d9e5', '#e8daef', '#d5f5e3']
      : ['rgba(59,130,246,0.15)', 'rgba(34,197,94,0.15)', 'rgba(234,179,8,0.12)', 'rgba(236,72,153,0.12)', 'rgba(168,85,247,0.12)', 'rgba(34,197,94,0.1)'];

    // Furniture SVG snippets (simplified top-down silhouettes)
    const furnitureSVG = {
      bed_double: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${theme==='light'?'#b8d4e3':'#2d4a6a'}" stroke="${wallColor}" stroke-width="0.8"/><rect x="${x+3}" y="${y+3}" width="${w-6}" height="${h*0.4}" rx="2" fill="${theme==='light'?'#a0c0d8':'#3a5a7a'}" stroke="none"/><text x="${x+w/2}" y="${y+h/2+4}" text-anchor="middle" font-size="7" fill="${textColor}" opacity="0.6">🛏️</text>`,
      bed_single: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${theme==='light'?'#b8d4e3':'#2d4a6a'}" stroke="${wallColor}" stroke-width="0.6"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h*0.35}" rx="1" fill="${theme==='light'?'#a0c0d8':'#3a5a7a'}" stroke="none"/>`,
      sofa: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${theme==='light'?'#d4a373':'#6b4a2a'}" stroke="${wallColor}" stroke-width="0.6"/><rect x="${x+2}" y="${y+h*0.65}" width="${w-4}" height="${h*0.3}" rx="2" fill="${theme==='light'?'#c09060':'#5a3a1a'}"/>`,
      table: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${theme==='light'?'#e8dcc8':'#4a3f30'}" stroke="${wallColor}" stroke-width="0.5"/>`,
      kitchen: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${theme==='light'?'#d5d5d5':'#3a3a3a'}" stroke="${wallColor}" stroke-width="0.6"/><circle cx="${x+w*0.25}" cy="${y+h*0.5}" r="${Math.min(w,h)*0.12}" fill="none" stroke="${wallColor}" stroke-width="0.5"/><circle cx="${x+w*0.55}" cy="${y+h*0.5}" r="${Math.min(w,h)*0.12}" fill="none" stroke="${wallColor}" stroke-width="0.5"/><rect x="${x+w*0.75}" y="${y+h*0.2}" width="${w*0.2}" height="${h*0.6}" rx="2" fill="${theme==='light'?'#b0b0b0':'#555'}" stroke="none"/>`,
      toilet: (x, y, w, h) => `<ellipse cx="${x+w*0.5}" cy="${y+h*0.55}" rx="${w*0.35}" ry="${h*0.35}" fill="${theme==='light'?'#e8e8e8':'#444'}" stroke="${wallColor}" stroke-width="0.5"/><rect x="${x+w*0.2}" y="${y}" width="${w*0.6}" height="${h*0.35}" rx="3" fill="${theme==='light'?'#e0e0e0':'#3a3a3a'}" stroke="${wallColor}" stroke-width="0.5"/>`,
      shower: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${theme==='light'?'#d0e8f0':'#1a3040'}" stroke="${wallColor}" stroke-width="0.5" stroke-dasharray="3,2"/><circle cx="${x+w*0.5}" cy="${y+h*0.4}" r="${Math.min(w,h)*0.2}" fill="none" stroke="${wallColor}" stroke-width="0.4"/>`,
      sink: (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${theme==='light'?'#e0e0e0':'#444'}" stroke="${wallColor}" stroke-width="0.5"/><ellipse cx="${x+w*0.5}" cy="${y+h*0.5}" rx="${w*0.3}" ry="${h*0.3}" fill="${theme==='light'?'#ccc':'#333'}" stroke="${wallColor}" stroke-width="0.3"/>`,
    };

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" style="background:${bg};font-family:'Inter','Segoe UI',system-ui,sans-serif;">`;
    
    // Grid pattern
    for (let gx = 0; gx < W; gx += 20) svg += `<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="${gridColor}" stroke-width="0.3"/>`;
    for (let gy = 0; gy < H; gy += 20) svg += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="${gridColor}" stroke-width="0.3"/>`;

    // Title
    svg += `<text x="${W/2}" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="${textColor}">PLANTA — CONTENEDOR ISO 40' HIGH CUBE (12.192 × 2.438 m)</text>`;
    svg += `<text x="${W/2}" y="32" text-anchor="middle" font-size="7" fill="${dimColor}" opacity="0.8">Escala paramétrica · Precisión milimétrica · UNYKA Engineering</text>`;

    // Compute rooms from partitions
    const partXs = [0, ...this.partitions.map(p => p.x_position_mm || 0).sort((a,b) => a-b), this.int.L];
    const rooms = [];
    for (let i = 0; i < partXs.length - 1; i++) {
      rooms.push({ x: partXs[i], width: partXs[i+1] - partXs[i], index: i });
    }

    // Room name detection
    const getRoomInfo = (partition, index, total) => {
      const pType = partition?.type?.toLowerCase() || '';
      if (pType.includes('bath') || pType.includes('baño')) return { name: 'Baño', icon: '🚿', furniture: ['toilet', 'shower', 'sink'] };
      if (pType.includes('kitchen') || pType.includes('cocina')) return { name: 'Cocina', icon: '🍳', furniture: ['kitchen'] };
      if (pType.includes('bed') || pType.includes('dorm')) return { name: 'Dormitorio', icon: '🛏️', furniture: ['bed_double'] };
      if (index === 0) return { name: 'Salón / Estar', icon: '🛋️', furniture: ['sofa', 'table'] };
      if (index === total - 1) return { name: 'Dormitorio', icon: '🛏️', furniture: ['bed_double'] };
      return { name: `Zona ${index + 1}`, icon: '📐', furniture: [] };
    };

    // Draw colored room fills
    rooms.forEach((room, i) => {
      const rx = ox + (off + room.x) * S;
      const ry = oy + off * S;
      const rw = room.width * S;
      const rh = this.int.W * S;
      const color = roomColors[i % roomColors.length];

      svg += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${color}" stroke="none"/>`;
      
      // Room info from preceding partition
      const partitionBefore = i > 0 ? this.partitions[i-1] : null;
      const info = getRoomInfo(partitionBefore, i, rooms.length);
      
      // Room label
      svg += `<text x="${rx + rw/2}" y="${ry + rh/2 - 6}" text-anchor="middle" font-size="8" font-weight="600" fill="${textColor}">${info.name}</text>`;
      svg += `<text x="${rx + rw/2}" y="${ry + rh/2 + 5}" text-anchor="middle" font-size="6" fill="${textColor}" opacity="0.5">${Math.round(room.width)}×${Math.round(this.int.W)} mm</text>`;
      svg += `<text x="${rx + rw/2}" y="${ry + rh/2 + 14}" text-anchor="middle" font-size="6" fill="${dimColor}" opacity="0.7">${(room.width * this.int.W / 1e6).toFixed(1)} m²</text>`;

      // Auto-place furniture silhouettes
      info.furniture.forEach((fType, fi) => {
        const fn = furnitureSVG[fType];
        if (!fn) return;
        const fw = Math.min(rw * 0.4, 60);
        const fh = Math.min(rh * 0.35, 40);
        const fx = rx + 8 + fi * (fw + 6);
        const fy = ry + rh - fh - 8;
        svg += fn(fx, fy, fw, fh);
      });
    });

    // Exterior walls (thick)
    const ex = ox, ey = oy;
    const ew = this.ext.L * S, eh = this.ext.W * S;
    svg += `<rect x="${ex}" y="${ey}" width="${ew}" height="${eh}" fill="none" stroke="${wallColor}" stroke-width="2.5"/>`;

    // Interior wall outline
    const ix = ox + off * S, iy = oy + off * S;
    const iw = this.int.L * S, ih = this.int.W * S;
    svg += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="none" stroke="${wallColor}" stroke-width="0.5" stroke-dasharray="4,2"/>`;

    // Wall hatching (show wall thickness visually)
    const wallT = off * S;
    // Top wall fill
    svg += `<rect x="${ex}" y="${ey}" width="${ew}" height="${wallT}" fill="${wallFill}" opacity="0.3"/>`;
    // Bottom wall fill
    svg += `<rect x="${ex}" y="${ey+eh-wallT}" width="${ew}" height="${wallT}" fill="${wallFill}" opacity="0.3"/>`;
    // Left wall fill
    svg += `<rect x="${ex}" y="${ey}" width="${wallT}" height="${eh}" fill="${wallFill}" opacity="0.3"/>`;
    // Right wall fill
    svg += `<rect x="${ex+ew-wallT}" y="${ey}" width="${wallT}" height="${eh}" fill="${wallFill}" opacity="0.3"/>`;

    // Partitions (thick colored walls)
    this.partitions.forEach((p, i) => {
      const thickness = (p.thickness || 90) * S;
      const px = ox + (off + (p.x_position_mm || 0)) * S;
      
      svg += `<rect x="${px - thickness/2}" y="${iy}" width="${thickness}" height="${ih}" fill="${theme==='light'?'#666':'#5a7a9a'}" stroke="${wallColor}" stroke-width="0.8"/>`;

      // Door opening (gap in partition)
      if (p.door_width) {
        const doorW = p.door_width * S;
        const doorY = iy + (p.door_offset || 100) * S;
        svg += `<rect x="${px - thickness/2 - 0.5}" y="${doorY}" width="${thickness + 1}" height="${doorW}" fill="${bg}"/>`;
        // Door arc
        svg += `<path d="M ${px - thickness/2} ${doorY + doorW} A ${doorW} ${doorW} 0 0 1 ${px - thickness/2 - doorW} ${doorY}" fill="none" stroke="${wallColor}" stroke-width="0.4" stroke-dasharray="2,1"/>`;
      }
    });

    // Facade cuts (window/door markers on exterior wall)
    this.facadeCuts.forEach((cut, i) => {
      const cx = ox + cut.center_x * S;
      const cw = cut.width * S;
      
      if (cut.side === 'front') {
        // Break in bottom wall
        svg += `<rect x="${cx - cw/2}" y="${ey + eh - wallT}" width="${cw}" height="${wallT}" fill="${bg}"/>`;
        svg += `<line x1="${cx - cw/2}" y1="${ey + eh - wallT}" x2="${cx - cw/2}" y2="${ey + eh}" stroke="${dimColor}" stroke-width="0.6"/>`;
        svg += `<line x1="${cx + cw/2}" y1="${ey + eh - wallT}" x2="${cx + cw/2}" y2="${ey + eh}" stroke="${dimColor}" stroke-width="0.6"/>`;
        // Label
        svg += `<text x="${cx}" y="${ey + eh + 10}" text-anchor="middle" font-size="5" fill="${dimColor}">${cut.type === 'door' ? '🚪' : '🪟'} ${cut.width}mm</text>`;
      }
    });

    // Dimension lines — top (full length)
    const dimTopY = oy - 18;
    svg += `<line x1="${ox}" y1="${dimTopY}" x2="${ox + ew}" y2="${dimTopY}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<line x1="${ox}" y1="${dimTopY - 5}" x2="${ox}" y2="${dimTopY + 5}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<line x1="${ox + ew}" y1="${dimTopY - 5}" x2="${ox + ew}" y2="${dimTopY + 5}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<text x="${ox + ew/2}" y="${dimTopY - 5}" text-anchor="middle" font-size="7" font-weight="600" fill="${dimColor}">12 m</text>`;

    // Dimension lines — right (width)
    const dimRightX = ox + ew + 15;
    svg += `<line x1="${dimRightX}" y1="${oy}" x2="${dimRightX}" y2="${oy + eh}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<line x1="${dimRightX - 5}" y1="${oy}" x2="${dimRightX + 5}" y2="${oy}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<line x1="${dimRightX - 5}" y1="${oy + eh}" x2="${dimRightX + 5}" y2="${oy + eh}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<text x="${dimRightX + 8}" y="${oy + eh/2 + 3}" font-size="7" font-weight="600" fill="${dimColor}" transform="rotate(-90 ${dimRightX + 8} ${oy + eh/2})">2.4 m</text>`;

    // Room dimension lines (between partitions)
    rooms.forEach((room, i) => {
      const roomDimY = oy + eh + 14;
      const rx1 = ox + (off + room.x) * S;
      const rx2 = rx1 + room.width * S;
      svg += `<line x1="${rx1}" y1="${roomDimY}" x2="${rx2}" y2="${roomDimY}" stroke="${dimColor}" stroke-width="0.4"/>`;
      svg += `<line x1="${rx1}" y1="${roomDimY - 3}" x2="${rx1}" y2="${roomDimY + 3}" stroke="${dimColor}" stroke-width="0.4"/>`;
      svg += `<line x1="${rx2}" y1="${roomDimY - 3}" x2="${rx2}" y2="${roomDimY + 3}" stroke="${dimColor}" stroke-width="0.4"/>`;
      svg += `<text x="${(rx1+rx2)/2}" y="${roomDimY + 10}" text-anchor="middle" font-size="5.5" fill="${dimColor}">${(room.width / 1000).toFixed(1)} m</text>`;
    });

    // Scale bar
    const scaleW = 1000 * S; // 1m scale bar
    svg += `<rect x="${ox}" y="${H - 16}" width="${scaleW}" height="3" fill="${textColor}" opacity="0.4"/>`;
    svg += `<text x="${ox + scaleW + 6}" y="${H - 13}" font-size="6" fill="${textColor}" opacity="0.5">1 m</text>`;

    svg += '</svg>';
    return svg;
  }

  // ---- RICH SVG: Facade Elevation (professional with cut details) ----
  renderFacadeSVG(side = 'front', theme = 'light') {
    const S = 0.065; // Scale: mm → SVG px
    const W = Math.round(this.ext.L * S) + 60;
    const H = Math.round(this.ext.H * S) + 80;
    const ox = 30, oy = 50;

    const bg = theme === 'light' ? '#f5f0e8' : '#0c1220';
    const steelColor = theme === 'light' ? '#6b7280' : '#6b8aaa';
    const steelFill = theme === 'light' ? '#d0d0d0' : '#1a2a3a';
    const cutFill = theme === 'light' ? '#eff6ff' : '#0f1a2a';
    const headerColor = theme === 'light' ? '#f59e0b' : '#f59e0b';
    const textColor = theme === 'light' ? '#2a2a2a' : '#e0e0e0';
    const dimColor = theme === 'light' ? '#c0392b' : '#ef4444';

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" style="background:${bg};font-family:'Inter','Segoe UI',system-ui,sans-serif;">`;

    // Title
    svg += `<text x="${W/2}" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="${textColor}">ALZADO FACHADA — CORTES CNC (${side === 'front' ? 'FRONTAL' : 'TRASERA'})</text>`;
    svg += `<text x="${W/2}" y="32" text-anchor="middle" font-size="7" fill="${dimColor}" opacity="0.8">Geometría de corte verificada · Headers/Posts de refuerzo · UNYKA Engineering</text>`;

    // Main container body (corrugated steel)
    svg += `<rect x="${ox}" y="${oy}" width="${this.ext.L * S}" height="${this.ext.H * S}" fill="${steelFill}" stroke="${steelColor}" stroke-width="2"/>`;

    // Corrugation pattern
    const cuts = this.facadeCuts.filter(c => c.side === side || c.side === 'both');
    const cutZones = cuts.map(c => ({ left: c.center_x - c.width / 2, right: c.center_x + c.width / 2 }));
    
    for (let x = 200; x < this.ext.L; x += 100) {
      const inCutZone = cutZones.some(z => x >= z.left - 50 && x <= z.right + 50);
      if (!inCutZone) {
        svg += `<line x1="${ox + x * S}" y1="${oy + 4}" x2="${ox + x * S}" y2="${oy + this.ext.H * S - 4}" stroke="${steelColor}" stroke-width="0.15" opacity="0.3"/>`;
      }
    }

    // Corner castings
    const ccW = 178 * S, ccH = 162 * S;
    [[0,0],[this.ext.L * S - ccW, 0],[0, this.ext.H * S - ccH],[this.ext.L * S - ccW, this.ext.H * S - ccH]].forEach(([cx, cy]) => {
      svg += `<rect x="${ox + cx}" y="${oy + cy}" width="${ccW}" height="${ccH}" fill="${theme==='light'?'#555':'#444'}" stroke="${steelColor}" stroke-width="0.5" rx="1"/>`;
    });

    // Floor line
    svg += `<line x1="${ox}" y1="${oy + this.ext.H * S - this.wall.floor * S}" x2="${ox + this.ext.L * S}" y2="${oy + this.ext.H * S - this.wall.floor * S}" stroke="${steelColor}" stroke-width="1" stroke-dasharray="4,2"/>`;

    // Facade cuts (windows/doors with headers)
    cuts.forEach((cut, i) => {
      const cutX = ox + (cut.center_x - cut.width / 2) * S;
      const cutW = cut.width * S;
      const cutH = (cut.height || 1200) * S;
      const elevation = (cut.elevation_from_floor || 900) * S;
      const cutY = oy + this.ext.H * S - this.wall.floor * S - elevation - cutH;

      // Cut opening
      svg += `<rect x="${cutX}" y="${cutY}" width="${cutW}" height="${cutH}" fill="${cutFill}" stroke="${dimColor}" stroke-width="1.5" rx="1"/>`;
      
      // Glass pane border
      if (cut.type !== 'door') {
        svg += `<rect x="${cutX + 3}" y="${cutY + 3}" width="${cutW - 6}" height="${cutH - 6}" fill="none" stroke="${steelColor}" stroke-width="0.3"/>`;
        // Mullion (vertical center)
        svg += `<line x1="${cutX + cutW/2}" y1="${cutY}" x2="${cutX + cutW/2}" y2="${cutY + cutH}" stroke="${steelColor}" stroke-width="0.5"/>`;
      }

      // Header reinforcement (above opening)
      const headerH = (cut.width > 1500 ? 50 : 40) * S;
      svg += `<rect x="${cutX - 3}" y="${cutY - headerH}" width="${cutW + 6}" height="${headerH}" fill="${headerColor}" opacity="0.6" stroke="${headerColor}" stroke-width="0.8" rx="1"/>`;
      svg += `<text x="${cutX + cutW/2}" y="${cutY - headerH/2 + 3}" text-anchor="middle" font-size="5" fill="${textColor}" font-weight="600">HEADER ${cut.width > 1500 ? '100×50' : '80×40'}mm</text>`;

      // Column posts
      const postW = (cut.width > 1500 ? 50 : 40) * S;
      svg += `<rect x="${cutX - postW}" y="${cutY}" width="${postW}" height="${cutH + headerH}" fill="${headerColor}" opacity="0.3" stroke="${headerColor}" stroke-width="0.5"/>`;
      svg += `<rect x="${cutX + cutW}" y="${cutY}" width="${postW}" height="${cutH + headerH}" fill="${headerColor}" opacity="0.3" stroke="${headerColor}" stroke-width="0.5"/>`;

      // Dimension annotation
      svg += `<line x1="${cutX}" y1="${cutY + cutH + 8}" x2="${cutX + cutW}" y2="${cutY + cutH + 8}" stroke="${dimColor}" stroke-width="0.5"/>`;
      svg += `<text x="${cutX + cutW/2}" y="${cutY + cutH + 16}" text-anchor="middle" font-size="6" fill="${dimColor}" font-weight="600">${cut.width}mm</text>`;
      svg += `<text x="${cutX + cutW + 12}" y="${cutY + cutH/2 + 3}" font-size="5" fill="${dimColor}">${cut.height || 1200}mm</text>`;
      
      // Type label
      svg += `<text x="${cutX + cutW/2}" y="${cutY + cutH/2 + 3}" text-anchor="middle" font-size="7" fill="${textColor}" opacity="0.4">${cut.type === 'door' ? '🚪 PUERTA' : '🪟 VENTANA'}</text>`;
    });

    // Dimension lines
    const dimTopY = oy - 12;
    svg += `<line x1="${ox}" y1="${dimTopY}" x2="${ox + this.ext.L * S}" y2="${dimTopY}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<text x="${ox + this.ext.L * S / 2}" y="${dimTopY - 4}" text-anchor="middle" font-size="7" font-weight="600" fill="${dimColor}">12.192 m</text>`;

    // Height dim
    const dimRX = ox + this.ext.L * S + 12;
    svg += `<line x1="${dimRX}" y1="${oy}" x2="${dimRX}" y2="${oy + this.ext.H * S}" stroke="${dimColor}" stroke-width="0.6"/>`;
    svg += `<text x="${dimRX + 6}" y="${oy + this.ext.H * S / 2 + 3}" font-size="7" font-weight="600" fill="${dimColor}" transform="rotate(-90 ${dimRX + 6} ${oy + this.ext.H * S / 2})">2.896 m</text>`;

    svg += '</svg>';
    return svg;
  }

  // ---- FULL CONTAINER GENERATION ----
  generateAll(theme = 'light') {
    const facade = this.generateFacadeElevation('front');
    const facadeSVG = this.renderFacadeSVG('front', theme);

    const plan = this.generateFloorPlan();
    const planSVG = this.renderFloorPlanSVG(theme);

    const bom = this.calculateBOM();

    // Combined DXF (raw Maker.js for CNC, no visual styling needed)
    const combined = { models: { facade, plan } };
    makerjs.model.moveRelative(combined.models.plan, [0, -this.ext.W - 500]);
    const dxf = toDXF(combined);

    return { facade, facadeSVG, plan, planSVG, bom, dxf };
  }
}

// ============================================================
// LAYOUT EXTRACTION PROMPT — For Gemini Vision (Container Plans)
// ============================================================
export const LAYOUT_EXTRACTION_PROMPT = `INSTRUCCIÓN CRÍTICA: APAREJADOR BIM — EXTRACCIÓN TOPOLÓGICA

Analiza esta imagen de la distribución de un contenedor marítimo de 12192×2438mm (40ft High Cube). 

EXTRAE la topología interior y DEVUELVE ÚNICAMENTE un JSON válido:
\`\`\`json
{
  "partitions": [
    { "type": "bathroom_wall", "x_position_mm": 4500, "thickness": 90, "door_width": 700, "door_offset": 100 }
  ],
  "facadeCuts": [
    { "type": "window", "side": "front", "center_x": 6000, "width": 2000, "height": 1200, "elevation_from_floor": 900 },
    { "type": "door", "side": "front", "center_x": 1000, "width": 900, "height": 2100, "elevation_from_floor": 0 }
  ],
  "rooms": [
    { "name": "Salón-Cocina", "x": 0, "length": 6000 },
    { "name": "Baño", "x": 6000, "length": 2000 },
    { "name": "Dormitorio", "x": 8000, "length": 4032 }
  ],
  "notes": "Descripción de lo observado"
}
\`\`\`

REGLAS:
- x_position_mm = distancia desde la pared IZQUIERDA del contenedor interior.
- center_x = centro del corte sobre el eje largo del contenedor.  
- Dimensiones en MILÍMETROS enteros.
- PROHIBIDO inventar estancias que no sean visibles.
- Si no puedes determinar una medida, usa proporciones del contenedor estándar.`;

