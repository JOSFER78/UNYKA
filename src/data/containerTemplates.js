export const TEMPLATES = {
  'one-terra': {
    containers: 1,
    layout: 'single',
    rooms: [
      { name: 'Entrada', x: 0, y: 0, w: 1200, h: 2352 },
      { name: 'Baño', x: 1200, y: 0, w: 2000, h: 1800 },
      { name: 'Cocina', x: 1200, y: 1800, w: 2000, h: 552 },
      { name: 'Estar-Comedor', x: 3200, y: 0, w: 5832, h: 2352 },
      { name: 'Dormitorio (Altillo)', x: 9032, y: 0, w: 3000, h: 2352 }
    ],
    windows: [
      { wall: 'S', x: 4000, w: 1500, type: 'V3-corredera' },
      { wall: 'S', x: 9500, w: 1200, type: 'V2-oscilobatiente' },
      { wall: 'N', x: 6000, w: 1000, type: 'V2-oscilobatiente' }
    ],
    doors: [
      { wall: 'E', x: 500, type: 'P1-seguridad', external: true },
      { pos: 'baño', type: 'P4-rejilla', external: false }
    ],
    plumbing: { core: { x: 1200, y: 0 }, runs: 'unilateral-N' },
    electrical: { panel: { x: 800, y: 0 }, circuits: 5 }
  },
  'two-linea': {
    containers: 2,
    layout: 'lateral',
    notes: '2 contenedores unidos por el lado largo. Se requiere refuerzo E2 en muro central.',
    rooms: [
      { name: 'Estar-Comedor-Cocina', x: 0, y: 0, w: 6000, h: 4704 },
      { name: 'Baño 1', x: 6000, y: 0, w: 2000, h: 2000 },
      { name: 'Baño 2', x: 6000, y: 2704, w: 2000, h: 2000 },
      { name: 'Dormitorio Master', x: 8000, y: 0, w: 4032, h: 4704 }
    ],
    windows: [
      { wall: 'S', x: 2000, w: 3000, type: 'V4-panoramica' },
      { wall: 'S', x: 9000, w: 1500, type: 'V3-corredera' }
    ]
  },
  'two-altus': {
    containers: 2,
    layout: 'stacked',
    notes: '2 contenedores apilados. Refuerzo vertical C1 en esquinas.',
    rooms: [
      { level: 1, name: 'Estar-Cocina', x: 0, y: 0, w: 12032, h: 2352 },
      { level: 2, name: 'Suite', x: 0, y: 0, w: 9000, h: 2352 },
      { level: 2, name: 'Terraza', x: 9000, y: 0, w: 3032, h: 2352 }
    ]
  },
  'three-vertice': {
    containers: 3,
    layout: 'L-shape',
    notes: '2 contenedores en base + 1 cruzado arriba'
  },
  'four-quadra': {
    containers: 4,
    layout: '2x2',
    notes: '2 abajo + 2 arriba'
  },
  'six-grand': {
    containers: 6,
    layout: 'mansion',
    notes: '3 abajo + 3 arriba'
  }
};
