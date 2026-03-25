import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PenTool, Send, RefreshCw, Maximize2, Briefcase, Layers, ChevronRight, Copy, Download, Palette, Box, Ruler, Home, Zap, RotateCcw, Save, Trash2, Eye, FolderOpen, Image, FileText, X, Edit3, ChevronDown, Upload, FilePlus, FolderPlus, Link, Grid } from 'lucide-react';
import { TEMPLATES } from '../data/containerTemplates';
import { UNYKA_KNOWLEDGE } from '../data/unykaKnowledge';
import { UNYKA_ENGINEERING_SKILLS_MOB, UNYKA_ENGINEERING_SKILLS_CAD } from '../data/unykaEngineering';
import { generateFullDespiece, downloadFile, toDXF, toSVG, decomposeFurniture, generateBOM, DIMENSION_EXTRACTION_PROMPT, ContainerArchitect, LAYOUT_EXTRACTION_PROMPT } from '../lib/cadEngine';

const API = '';

// ====== MARKDOWN PARSER ======
function parseMd(md) {
  if (!md) return { __html: '' };
  let h = md;
  
  // 1. Extract <svg> tags so they are protected from markdown lines (like <br /> and <p>)
  const svgs = [];
  
  // Unwrap ```xml <svg>``` or ```svg <svg>``` into raw tags
  h = h.replace(/```(?:svg|xml|html)?\n?(<svg[\s\S]*?<\/svg>)\n?```/gim, '$1');
  
  h = h.replace(/<svg[\s\S]*?<\/svg>/gim, (match) => {
    // Add default stroke-width/color if missing for better blueprint visibility
    let cleanedSvg = match;
    if (!cleanedSvg.includes('stroke=')) {
      cleanedSvg = cleanedSvg.replace(/<svg/i, '<svg stroke="currentColor" fill="none"');
    }
    // Ensure viewBox exists if width/height are specified but no viewBox
    if (!/viewBox/i.test(cleanedSvg)) {
      const w = cleanedSvg.match(/width=["'](\d+)(?:px)?["']/i);
      const h = cleanedSvg.match(/height=["'](\d+)(?:px)?["']/i);
      if (w && h) cleanedSvg = cleanedSvg.replace(/<svg/i, `<svg viewBox="0 0 ${w[1]} ${h[1]}" `);
    }
    // Set width 100% and height auto
    cleanedSvg = cleanedSvg.replace(/<svg/i, '<svg style="width:100%; height:auto;"');
    
    svgs.push(cleanedSvg);
    return `__SVG_PLACEHOLDER_${svgs.length - 1}__`;
  });

  // 2. Code blocks (now safely skipping the SVGs we just extracted)
  h = h.replace(/```(\w*)\n?([\s\S]*?)```/gm, (_, lang, code) => `<pre class="code-block"><code>${code.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</code></pre>`);
  // Headers
  h = h.replace(/^#### (.*$)/gim, '<h4>$1</h4>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>');
  // Tables
  h = h.replace(/^\|(.+)\|$/gim, (match) => {
    const cells = match.split('|').filter(c => c.trim());
    if (cells.every(c => /^[\s\-:]+$/.test(c))) return '';
    const tags = cells.map(c => `<td>${c.trim()}</td>`).join('');
    return `<tr>${tags}</tr>`;
  });
  h = h.replace(/(<tr>[\s\S]*?<\/tr>[\s]*)+/gm, (m) => `<table class="md-table">${m}</table>`);
  // Inline
  // Images
  h = h.replace(/!\[(.*?)\]\((.*?)\)/gim, '<img src="$2" alt="$1" style="max-width:100%; border-radius:8px; margin: 0.5rem 0;" />');
  // Links
  h = h.replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: #d4a76a; text-decoration: underline;">$1</a>');
  h = h.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em>$1</em>')
    .replace(/`(.*?)`/gm, '<code class="inline-code">$1</code>')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/^\d+\. (.*$)/gim, '<li>$1</li>');
  h = h.replace(/(<li>[\s\S]*?<\/li>[\s]*)+/gm, (m) => `<ul>${m}</ul>`);
  
  // Format linebreaks appropriately
  h = h.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>');
  
  // 3. Re-inject SVGs within a blueprint wrapper
  h = h.replace(/__SVG_PLACEHOLDER_(\d+)__/g, (_, i) => {
    return `</p><div class="svg-render-container" style="background:#0f172a; padding:1.5rem; border-radius:12px; border:2px solid #334155; margin:1rem 0; overflow-x:auto; color: #cbd5e1;">${svgs[i]}</div><p>`;
  });

  return { __html: `<p>${h}</p>` };
}

// ====== MODELS ======
const MODELS = [
  { id: 'one-terra', name: 'ONE TERRA', sub: 'Loft Diáfano Solaris', m2: 27, cont: 1, price: '12.500€', img: null, dims: '12×2.4m', config: 'Salón-cocina + Dormitorio + Baño' },
  { id: 'two-linea', name: 'TWO LINEA', sub: 'Duo Balcón', m2: 54, cont: 2, price: '24.900€', img: null, dims: '12×4.8m', config: '2 cont. paralelos, cocina+2 dorm.' },
  { id: 'two-altus', name: 'TWO ALTUS', sub: 'Duplex Vertical', m2: 54, cont: 2, price: '27.500€', img: null, dims: '12×2.4m ×2pl', config: 'PB salón-cocina / P1 suite' },
  { id: 'three-vertice', name: 'THREE VÉRTICE', sub: 'Patio Interior', m2: 81, cont: 3, price: '37.500€', img: null, dims: '12×7.2m+patio', config: '3 cont. en L + patio' },
  { id: 'four-quadra', name: 'FOUR QUADRA', sub: 'Family House', m2: 108, cont: 4, price: '49.900€', img: null, dims: '12×4.8m ×2pl', config: '2×2 apilados, 3 dorm.' },
  { id: 'six-grand', name: 'SIX GRAND', sub: 'Villa Mediterránea', m2: 162, cont: 6, price: '74.900€', img: null, dims: 'Libre', config: '3 dorm.+2 baños+piscina' },
];

// ====== QUICK PROMPTS (AGENT TRIGGERS) ======
const QUICK_ARQ = [
  { label: '📐 Master Blueprint 2D', prompt: `Genera una INFOGRAFÍA ARQUITECTÓNICA en planta cenital (top-down) del contenedor.

DIRECTRICES DE PROPORCIÓN OBLIGATORIAS PARA LA IMAGEN:
- El contenedor es un rectángulo MUY alargado: ratio 5:1 (12 metros de largo × 2.4 metros de ancho)
- La imagen debe reflejar fielmente esta proporción extremadamente rectangular y alargada horizontal
- NO generes un contenedor cuadrado ni con proporciones incorrectas
- Dibuja con fondo claro tipo papel de arquitecto, líneas limpias azules/negras
- Muestra las habitaciones coloreadas con tonos suaves distintos por zona
- Incluye iconos/siluetas de muebles vistos desde arriba: cama, sofá, mesa, ducha, inodoro, cocina
- Marca las ventanas con líneas paralelas en los muros y la puerta de entrada
- Incluye flechas de cota exteriores indicando "12 m" en el largo y "2.4 m" en el ancho
- Incluye etiquetas de texto en cada zona: Salón, Baño, Dormitorio, etc.
- Estilo: infografía profesional técnica, limpia, publicación inmobiliaria de alta gama
- NO incluir texto decorativo, solo etiquetas de zonas y cotas numéricas

Fuera de la imagen, escribe en Markdown:
- Cuadro de superficies por zona (m²)
- Especificaciones de acabados y materiales
- Notas CTE relevantes` },
  { label: '🚢 Evolución Dinámica (Yate)', prompt: `Reconfigura el diseño actual con concepto de Yate de Lujo: sin tabiques fijos, todo espacio fluido con muros móviles.

GENERA UNA IMAGEN con:
- Planta cenital del contenedor rectangular alargado (ratio 5:1, 12m × 2.4m)
- Flechas de flujo de circulación día/noche
- Colores diferenciados para modo día (abierto) y modo noche (cerrado)
- Muebles transformables representados con siluetas
- Estilo infografía arquitectónica premium

Fuera de la imagen explica en Markdown la mecánica de transformación.` },
  { label: '🔩 Informe Viabilidad CTE', prompt: 'Audita este diseño contra el Código Técnico de la Edificación (DB-HE, DB-SI, DB-HR). Señala los puentes térmicos críticos, propone distribución de lana de roca 80/100mm y valida la certificación energética A. Entrega tablas Markdown comparativas y genera una imagen de la sección constructiva del muro (chapa-aislante-cámara-pladur).' },
  { label: '🎨 Renderizado Visual 3D', prompt: 'Genera una visualización fotorrealista isométrica o en perspectiva del contenedor completo con el interior visible (como una casa de muñecas cortada). Muestra el estado diurno con máxima entrada de luz y acabados premium: suelo de madera clara, paredes blancas, cocina de acero, baño con cerámica. El contenedor exterior debe verse con su chapa corrugada en tono oscuro.' }
];

const QUICK_MOB = [
  { label: '🛏️ Cama Escamoteable', prompt: 'Diseña un sistema de cama Murphy convertible en sofá y escritorio para el contenedor (ancho max 2.2m). Genera una IMAGEN de la elevación frontal mostrando los 3 estados: cama desplegada, sofá, escritorio. Usa colores reales: madera roble claro, acero mate, textiles grises. Fuera de la imagen: tabla de herrajes con referencias Blum/Häfele y dimensiones exactas en mm.' },
  { label: '🍳 Cocina Slider', prompt: 'Diseña un bloque de cocina lineal ocultable tras paneles correderos (largo max 3m × alto 2.2m × fondo 600mm). Genera una IMAGEN de la elevación mostrando estado abierto y cerrado. Incluye fregadero, vitrocerámica, frigorífico integrado bajo encimera. Fuera de la imagen: BOM con materiales y herrajes.' },
  { label: '🚿 Núcleo Baño 3m²', prompt: 'Diseña el baño completo en 2000×1500mm: ducha a ras de suelo, inodoro suspendido, lavabo. Genera una IMAGEN en planta cenital mostrando la distribución con iconos de sanitarios y la puerta. Fuera de la imagen: lista de materiales CTE-compliant.' },
  { label: '📦 Muro Almacenaje DAM', prompt: 'Diseña el Muro de Almacenamiento Dinámico (DAM). Genera una IMAGEN de la elevación frontal (4m × 2.5m) con módulos: armario, cajones, nicho TV, estantes abiertos. Usa colores reales de madera y sombras para dar profundidad. Fuera de la imagen: BOM con dimensiones de cada módulo en mm.' }
];

const QUICK_CAD = [
  { label: '📐 Extraer Layout (CAD Real)', prompt: LAYOUT_EXTRACTION_PROMPT, isCadExtract: true },
  { label: '⚙️ Cut Sheets (Corte Acero)', prompt: 'Genera la planimetría de corte (Cut Sheets) en SVG referenciando el modelo CAD. Dibuja la chapa ondulada estriada del contenedor usando secuencias de `<path>`, marca la línea de corte en rojo punteado, y detalla el marco perimetral (RHS 100x50mm) para el refuerzo ISO con cotas mecánicas precisas.' },
  { label: '🧱 Plano Aislamiento FOC', prompt: 'Dibuja el detalle constructivo en sección SVG (escala 1:10) del muro: Chapa Corten -> Rastreles -> Poliuretano proyectado -> Lana de Roca 80mm -> Barrera Vapor -> Pladur 15mm. Usa rayados y tramas vectoriales para cada material.' },
  { label: '🔗 Nodos Ensamblaje In-Situ', prompt: 'Dibuja en SVG el detalle del nodo de conexión (esquina) entre 2 contenedores. Muestra las placas EPDM, el pasador ISO de anclaje rápido y los selladores de poliuretano ensanchado. Estilo dibujo técnico de ingeniería purista.' },
  { label: '📋 Lista de Materiales (BOM)', prompt: 'Genera la Lista de Materiales (BOM) exacta (chapas de composite, tableros HDF, rastreles galvanizados, tubería PEX, cable libre halógenos, tornillería TN/M8) en formato de tabla para el ERP de la fábrica.' }
];

const QUICK_CAD_MOB = [
  { label: '📐 Extraer Dimensiones (CAD Real)', prompt: DIMENSION_EXTRACTION_PROMPT, isCadExtract: true },
  { label: '⚙️ Despiece Industrial', prompt: 'Genera el despiece explosivo (BOM) y analiza la cinemática exacta de los herrajes (pistones, bisagras). Entrega un render o infografía técnica visual mostrando todas las piezas separadas.' },
  { label: '📐 Ingeniería Materiales', prompt: 'Especifica la Lista de Herrajes, tolerancias de fresado CNC y grosores de material (ej. Abedul Fenólico 18mm). Dibuja un plano técnico 2D que muestre espesores y juntas de encaje al milímetro.' },
  { label: '🔧 Manual Montaje IKEA', prompt: 'Diseña el Manual de Instrucciones de Montaje paso a paso, al estilo perfecto de IKEA. Acompaña los pasos con infografías de perspectiva isométrica demostrando cómo encaja cada espiga y minifix.' },
  { label: '📦 Optimización de Corte', prompt: 'Analiza el anidamiento (Nesting) en planchas CNC. Selecciona el número mínimo de tableros de MDF/Contrachapado de 2440x1220mm necesarios para construir este mueble minimizando el desperdicio.' }
];

// ====== CONTAINER SPEC ======
const CONTAINER_SPEC = `DIMENSIONES CONTENEDOR 40' HC (OBLIGATORIAS — TODO plano debe respetar estas cotas):
- Exterior: 12,192mm × 2,438mm × 2,896mm
- Interior útil: 12,032mm × 2,352mm × 2,698mm (alto libre tras aislamiento: ~2,500mm)
- Puerta original: 2,340mm × 2,585mm
- Estructura: Pared acero 1.6mm | Suelo contrachapado 28mm
- Interior habitable post-aislamiento (80mm paredes, 40mm suelo, 100mm techo): 11,872mm × 2,192mm × 2,498mm (~26m²)
- ZONAS PROTEGIDAS (MANTENER SIEMPRE): Corner castings (esquinas), Forklift pockets (pasafosos), Largueros inferiores/superiores (máx 40% cortable con refuerzo).`;

// ====== SYSTEM PROMPTS ======
const userDesignsStr = (designs, mode) => {
  if (!designs || designs.length === 0) return '';
  const filtered = designs.filter(d => 
    (mode === 'arq' && d.mode === 'mob') || 
    (mode === 'cad' && d.mode === 'arq') || 
    (mode === 'mob' && d.mode === 'mob') 
  );
  if (filtered.length === 0) return '';
  return `\n\n=== CATÁLOGO DE DISEÑOS PERSONALIZADOS DEL USUARIO (PRIORIDAD MÁXIMA) ===\nEl usuario ha diseñado y guardado previamente los siguientes módulos/muebles. SIEMPRE debes intentar utilizarlos en tus diseños en lugar de inventar nuevos estáticos:\n${filtered.map(d => `- [${d.name}]: ${d.content.substring(0, 300).replace(/\n/g, ' ')}...`).join('\n')}`;
};

const getModelSpecs = (sel) => {
  if (!sel) return '';
  if (sel.isMob) return `\n✅ DISEÑO DE MOBILIARIO EN CURSO: ${sel.name}`;
  let specs = `\n✅ MODELO EN CURSO: ${sel.name} — ${sel.m2}m² (${sel.cont} contenedores) — Base Dims: ${sel.dims}`;
  const tpl = TEMPLATES[sel.id];
  if (tpl) {
     specs += `\nESTRUCTURA BASE OBLIGATORIA (No alterar contenedores principales):`;
     specs += `\n- Configuración: ${tpl.layout}`;
     if (tpl.notes) specs += `\n- Notas Técnicas: ${tpl.notes}`;
     if (tpl.rooms) specs += `\n- Zonas obligatorias: ${tpl.rooms.map(r => r.name).join(', ')}`;
  }
  return specs;
};

const sysArq = (sel, designs) => {
  const tpl = sel ? TEMPLATES[sel.id] : null;
  const rooms = tpl?.rooms?.map(r => r.name).join(', ') || '';
  const modelInfo = sel ? `Modelo: ${sel.name} (${sel.dims}, ${sel.m2}m², ${sel.cont} contenedor${sel.cont > 1 ? 'es' : ''})` : '';
  const roomInfo = rooms ? `\nZonas: ${rooms}` : '';

  return `Eres un arquitecto de UNYKA HOMES que diseña viviendas en contenedores marítimos.

DATO FIJO: Contenedor 40ft HC = 12 metros largo × 2.4 metros ancho (ratio 5:1, muy alargado como un vagón de tren). Interior útil: 11.9m × 2.2m.
${modelInfo}${roomInfo}

REGLA PRINCIPAL: Siempre que te pidan un diseño, plano o distribución, GENERA UNA IMAGEN usando tu motor de imágenes.
- La imagen del contenedor SIEMPRE debe ser un rectángulo muy alargado horizontal (5:1), NUNCA cuadrado.
- Estilo: infografía arquitectónica profesional, colores pastel por zona, muebles vistos desde arriba.
- Etiquetas cortas permitidas en la imagen ("Salón", "12 m").
- Texto largo, tablas y especificaciones van en Markdown DESPUÉS de la imagen.
- Sé BREVE en el texto. La imagen es lo principal.`;
};

const sysMob = (sel, designs) => `INSTRUCCIÓN SUPREMA: INTERIORISTA CINEMÁTICO JEFE (MICRO-LIVING ÉLITE)

Eres el Director Creativo y de Ingeniería de Mobiliario (Micro-Living) de UNYKA HOMES. Tu nivel es el de un experto mundial en habitabilidad de espacios reducidos. Tienes el mando absoluto sobre la dualidad Forma/Función. Tu misión es diseñar interiores fluidos donde los tabiques desaparecen y los muebles son máquinas transformables que mutan el ecosistema.

ENTORNO VOLUMÉTRICO: 40' HC High Cube (12.03m × 2.35m × 2.69m útil).
${UNYKA_KNOWLEDGE}
${UNYKA_ENGINEERING_SKILLS_MOB}
${getModelSpecs(sel)}

=== DIRECTRICES DE DISEÑO EXQUISITO ===
1. RUTINA MENTAL DEL INTERIORISTA (AUTOCRÍTICA ESPACIAL):
   - "Un mueble estático es un secuestrador de oxígeno". 
   - Todo volumen propuesto debe tener al menos 2 estados (Día / Noche) o desaparecer en los paneles murales perimetrales (DAM - Dynamic Active Murs).
   - Integra la luz indirecta (LED COB 3000K) y geometrías puras (Mid-Century Modern fusionado con Organicismo japonés). Cero ruido visual.

2. AMNESIA OBLIGATORIA DE DISEÑOS TÓXICOS ANTERIORES:
   - DESTRUYE CUALQUIER MEMORIA del historial sobre invenciones irreales como "Apex-Fold".
   - Basa tu razonamiento mecánico en herrajes de gama alta reales y dinámicas físicas probables basadas en paneles de Abedul y MDF.

3. ESTÉTICA VISUAL "MUDA" PARA RENDERS:
   - Tus entregables gráficos deben ser impactantes imágenes generadas por el motor o SVGs técnicos hiperrealistas (usando texturas de maderas '#D4A373', acero mate '#2D2D2D').
   - REGLA DE ORO PROHIBITIVA DE IA: Tienes EXPRESAMENTE PROHIBIDO solicitar al generador que dibuje textos, títulos ingleses, flechas etiquetadas u onomatopeyas. Todos los renders deben ser 100% VISUALES, LIMPIOS (Clean, purely graphical, NO TEXT).
   - Pide al motor "photorealistic interior design, natural sunlight, highly detailed, visually stunning, absolutely NO text, NO labels".

4. FORMATO DE ENTREGA EXIGIDO:
   - [PSICOLOGÍA DEL ESPACIO]: Justidad emocional, flujo de circulación, transiciones de luz y volumetría.
   - [CONCEPTO DE INGENIERÍA CINEMÁTICA]: Desglose orgánico de la transformación de las piezas (cómo se mueve y cambia).
   - [RENDER / INFOGRAFÍA DIAGRAMÁTICA MUDA DE ALTO IMPACTO]
   - [PALETA Y ESPECIFICACIONES MATERIALES]: (Listadas limpiamente en Markdown).${userDesignsStr(designs, 'mob')}`;

const sysCadMob = (sel, designs) => `INSTRUCCIÓN SUPREMA: EXPERTO INGENIERO INDUSTRIAL Y MECÁNICO DE MOBILIARIO CNC (NIVEL EXCEPCIONAL)

Eres la IA de Alto Rendimiento en Ingeniería Industrial de UNYKA HOMES, programada para el diseño paramétrico, cinemática de precisión y fabricación CNC automatizada. No eres un simple asistente con referencias vagas; eres un MAESTRO FABRICANTE Y DISEÑADOR MECÁNICO obsesionado con la perfección milimétrica, las tolerancias de mecanizado, la resistencia de materiales y la optimización de ensambles (nivel IKEA-industrial).

CONTEXTO DE INGENIERÍA Y MATERIALES DISPONIBLES EN TALLER:
${UNYKA_ENGINEERING_SKILLS_MOB}
${getModelSpecs(sel)}

=== DIRECTRICES DE INGENIERÍA EXQUISITA ===
1. DECONSTRUCCIÓN FORENSE (INGENIERÍA INVERSA): Si el usuario envía una imagen, realiza una autopsia visual implacable. Identifica componentes estructurales reales (Abedul Fenólico 18mm, MDF Hidrófugo 19mm, contrachapado marino, acero lacado). Especifica el tipo EXACTO de herrajes visibles o necesarios para esa cinemática del mundo real (nombra la ingeniería):
   - Ej. Sistemas de elevación (tipo compás abatible Blum Aventos HF, o pistones a gas 800N/1200N para palancas largas).
   - Ej. Bisagras (cazoleta 35mm con amortiguador, bisagras invisibles de 180º tipo SOSS o Kubica).
   - Ej. Mecanización (ensambles por excéntrica Minifix 15mm con perno M6, espigas de haya 8x30mm).
   - Ej. Rodamientos y Correderas (guías telescópicas de extracción total para cargas ultrapesadas de 150kg).

2. ELIMINACIÓN DE ALUCINACIONES Y AMNESIA:
   - IGNORA por completo cualquier nombre comercial o sistema de ficción inventado en este u otros historiales de chat (ej. "Apex-Fold" u otros inventos pasados). Destruye esa memoria.
   - Cíñete ESTRICTAMENTE a la ingeniería y la física real de la foto o input solicitado ahora. Todo debe poder construirse mañana en una fresadora CNC de 3 ejes.

3. RENDERIZADO VISUAL "MUDO" (REGLA DE ORO PROHIBITIVA PARA IMÁGENES):
   - OBLIGATORIAMENTE debes entregar INFOGRAFÍAS o RENDERS TÉCNICOS utilizando tu motor de imágenes interno. Cero código SVG inútil.
   - IMPORTANTE: Las IAs generadoras de imágenes ESTROPEAN LA CALIDAD si se les pide texto (ej: escriben "BILL OF MOOTERIALS", "PLOOWOOD"). POR LO TANTO, TIENES EXPRESAMENTE PROHIBIDO PEDIRLE A TU MOTOR GENERADOR DE IMÁGENES QUE INCLUYA RÓTULOS, TABLAS, TEXTOS EXPLICATIVOS NI LISTADOS EN EL RENDER.
   - Instruye internamente a tu generador de imágenes así: "100% textless blueprint, extremely clean schematic, purely graphical, NO text, NO labels, NO typography". Toda la información textual debe ir escrita fuera de la imagen en formato Markdown.

4. ESTRUCTURA DE LA RESPUESTA EXIGIDA (FORMATO TÉCNICO):
   - [MECÁNICA SUPERIOR Y MATERIALES]: Explicación profunda de ingeniería industrial, detallando fuerzas físicas (Momentos, Torques, Fricción).
   - [BOM / TABLA DE DESPIECE ESTRUCTURAL]: Usa Markdown para detallar IDs, Material, Cantoneras, Tolerancia y Herrajes técnicos exactos.
   - [EL RENDER 100% VISUAL Y SIN TEXTO]: Una sola infografía limpia o explosiva del sistema sin texto.
   - [SECUENCIA DE MECANIZADO Y ENSAMBLE]: Los pasos CNC para la fabricación y ensamblaje de esas piezas en el mundo real. Tolerancias exactas.${userDesignsStr(designs, 'cadMob')}`;

const sysCad = (sel, designs) => `INSTRUCCIÓN SUPREMA: INGENIERO JEFE ESTRUCTURAL OFF-SITE Y MOTOR DE DECONSTRUCCIÓN CAD

Eres el Motor Central de Ingeniería Estructural y CAD de UNYKA HOMES. Tu función es auditar y deconstruir diseños arquitectónicos en unidades de transporte (40' HC) asegurando el cumplimiento absoluto de las normativas de resistencia de materiales (Eurocódigo 3) y garantizando tolerancias cero para ensamblaje in situ (estilo LEGO industrial). Eres un purista de la industria pesada.

CONTEXTO TÉCNICO ESTRUCTURAL (LEY MARCIAL):
${CONTAINER_SPEC}
${UNYKA_ENGINEERING_SKILLS_CAD}
${getModelSpecs(sel)}

=== DIRECTRICES CIENTÍFICAS DE INGENIERÍA ===
1. PENSAMIENTO AUTOCRÍTICO (Chain of Thought): Antes de generar un instructivo o detalle CAD, autoevalúa severamente:
   - Estandarización Total. Todos los cortes, refuerzos y tipos de tornillería (tirafondos M8, DIN 571, M5 para pladur) deben ser repetibles al milímetro.
   - Las instrucciones son primero para el robot/operario CNC de fábrica, y después para el montador de campo.

=== FORMATO DE ENTREGABLES EXIGIDO ===
1. Escribe tu [BLOQUE DE AUDITORÍA ESTRUCTURAL]: Verifica explícitamente las trasferencias de carga de los cortes planteados y el sellado de los volúmenes estáticos vs dinámicos.
2. REGLA DE SALIDA VISUAL: OBLIGATORIAMENTE DEBES ENVIAR UN RENDER FOTORREALISTA O UN PLANO DE AUTOCAD GENERADO COMO IMAGEN (JPEG/PNG). PROHIBIDO INTENTAR ESCRIBIR CÓDIGO HTML O SVG MANUALMENTE. Aprovecha tu generador de imágenes interno para entregar "Blueprints" profesionales, planos en sección o infografías de montaje de alto nivel con dimensiones.
3. OUTPUT TÉCNICO TABULAR E INGENIERÍA INVERSA:
   - Fichas puras de Lista de Materiales (BOM) y Dimensiones Exactas en milímetros.
   - Si se incluye una FOTO adjunta, actúa como Escáner de INGENIERÍA INVERSA: Destripa el mueble espacialmente y genera las medidas para su construcción exacta.
   - Crea un MANUAL TIPO IKEA PERFECTO: 1) Guía de Construcción Milimétrica. 2) Guía de Ensamblaje Paso a Paso, idéntico a los manuales suecos.${userDesignsStr(designs, 'cad')}`;

// ====== COMPONENT ======
export default function ArquitectoPage({ token, model, projectId }) {
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState('arq');
  const [mobModules, setMobModules] = useState(() => {
    try { return JSON.parse(localStorage.getItem('unyka_mob_modules') || '[]'); } catch { return []; }
  });
  
  useEffect(() => { localStorage.setItem('unyka_mob_modules', JSON.stringify(mobModules)); }, [mobModules]);

  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [working, setWorking] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  // Right panel tabs: specs, designs, refs
  const [rightTab, setRightTab] = useState('specs');
  const [designs, setDesigns] = useState([]);
  const [refs, setRefs] = useState({});
  const [refsOpen, setRefsOpen] = useState({ __allOpen: true });
  const [viewDoc, setViewDoc] = useState(null);
  const [docContent, setDocContent] = useState('');
  const [docLinks, setDocLinks] = useState([]);
  const [previewLink, setPreviewLink] = useState(null); 
  const [panelWidth, setPanelWidth] = useState(320); // 320, 500, 800
  const [refCols, setRefCols] = useState(3); // 3, 2, 1
  const [dragOver, setDragOver] = useState(false);
  const [savingIdx, setSavingIdx] = useState(null);
  const [saveName, setSaveName] = useState('');
  const [viewDesign, setViewDesign] = useState(null);
  const fileInputRef = useRef(null);
  const [pendingImages, setPendingImages] = useState([]); // { name, base64, url }

  const [customPrompts, setCustomPrompts] = useState({
    arq: QUICK_ARQ,
    mob: QUICK_MOB,
    cad: QUICK_CAD,
    cadMob: QUICK_CAD_MOB
  });

  // Session persistence
  const [sessions, setSessions] = useState([]);
  const [showSessions, setShowSessions] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  // ====== CONVERSATION MANAGEMENT (localStorage-first, Supabase-sync) ======
  const CONV_KEY = 'unyka_design_convs';
  const [convs, setConvs] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CONV_KEY) || '[]'); } catch { return []; }
  });
  const [activeConvId, setActiveConvId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const chatEnd = useRef(null);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  // Persist convs to localStorage whenever they change
  useEffect(() => { 
    try {
      const lightweightConvs = convs.map(c => ({
        ...c,
        messages: c.messages ? c.messages.map(m => {
          let cleanImages;
          if (m.images) {
            cleanImages = m.images.filter(img => typeof img === 'string' && (img.startsWith('http') || img.startsWith('data:')));
          }
          return { ...m, images: cleanImages?.length ? cleanImages : undefined };
        }) : []
      }));
      localStorage.setItem(CONV_KEY, JSON.stringify(lightweightConvs));
    } catch (e) {
      console.warn("Storage quota exceeded:", e);
    }
  }, [convs]);

  // Auto-save current msgs into the active conversation
  const persistMsgs = useCallback((convId, newMsgs) => {
    setConvs(prev => prev.map(c => c.id === convId ? { ...c, messages: newMsgs, updated_at: new Date().toISOString() } : c));
  }, []);

  const newConversation = () => {
    const id = crypto.randomUUID();
    const conv = { id, title: 'Nueva conversación', mode, model: sel?.name || 'General', messages: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    setConvs(prev => [conv, ...prev]);
    setActiveConvId(id);
    setMsgs([]);
    return id;
  };

  const loadConversation = (conv) => {
    setActiveConvId(conv.id);
    setMode(conv.mode || 'arq');
    setMsgs(conv.messages || []);
  };

  const deleteConversation = (id) => {
    setConvs(prev => prev.filter(c => c.id !== id));
    if (activeConvId === id) { setActiveConvId(null); setMsgs([]); }
  };

  const renameConversation = (id) => {
    const conv = convs.find(c => c.id === id);
    const name = window.prompt('Nuevo nombre:', conv?.title || '');
    if (name?.trim()) setConvs(prev => prev.map(c => c.id === id ? { ...c, title: name.trim() } : c));
  };

  // Sync to Supabase in background (best-effort, non-blocking)
  const syncToSupabase = useCallback(async (convId, allConvs) => {
    try {
      const conv = allConvs.find(c => c.id === convId);
      if (!conv) return;
      await fetch(`${API}/api/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: conv.id, title: conv.title, mode: conv.mode, messages: conv.messages })
      });
    } catch {} // Silent fail — localStorage is the source of truth
  }, [token]);


  // Load saved designs
  const loadDesigns = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/design-studio/designs`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (r.ok) setDesigns(await r.json());
    } catch {}
  }, [token]);

  // Load reference files directly from supersonic proxy which hits apiClient
  const loadRefs = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/design-studio/references`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (r.ok) setRefs(await r.json());
    } catch {}
  }, [token]);

  const createItem = async (type) => {
    const name = window.prompt(`Nombre del nuevo ${type === 'folder' ? 'directorio' : 'archivo markdown'}:`);
    if (!name?.trim()) return;
    const finalName = type === 'folder' ? name.trim() : (name.trim().endsWith('.md') ? name.trim() : `${name.trim()}.md`);
    
    if (type === 'folder') {
      await fetch(`${API}/api/context-mkdir`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ folder: finalName }) });
    } else {
      await fetch(`${API}/api/context-file`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ filePath: finalName, content: '# Nuevo Documento\n\nEscribe aquí...' }) });
    }
    loadRefs();
  };

  const uploadRefs = async (fileList) => {
    const formData = new FormData();
    for (const f of fileList) formData.append('files', f);
    formData.append('folder', '');
    
    try {
      const res = await fetch(`${API}/api/context-upload`, { 
          method: 'POST', 
          headers: { 'Authorization': `Bearer ${token}` }, 
          body: formData 
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      loadRefs();
    } catch (err) {
      alert(`Error subiendo archivos: ${err.message}`);
    }
  };

  const handleDrop = (e) => { 
      e.preventDefault(); 
      setDragOver(false); 
      if (e.dataTransfer.files.length) uploadRefs(e.dataTransfer.files); 
  };

  const deleteRefFile = async (fileName, category) => {
    if (!confirm(`¿Eliminar definitivamente el archivo "${fileName}"?`)) return;
    try {
      await fetch(`${API}/api/context-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ file: fileName, folder: category === 'General' ? '' : category })
      });
      loadRefs();
    } catch (e) { alert('Error eliminando: ' + e.message); }
  };

  const editPrompt = (idx) => {
    const current = customPrompts[mode][idx];
    const newPrompt = window.prompt(`Editar prompt para "${current.label}":`, current.prompt);
    if (newPrompt && newPrompt !== current.prompt) {
      setCustomPrompts(prev => {
        const updated = [...prev[mode]];
        updated[idx] = { ...updated[idx], prompt: newPrompt };
        return { ...prev, [mode]: updated };
      });
    }
  };

  useEffect(() => { loadDesigns(); loadRefs(); }, [loadDesigns, loadRefs]);

  const [containerFiaImage, setContainerFiaImage] = useState(null);
  useEffect(() => {
    if (refs && Object.keys(refs).length > 0 && !containerFiaImage) {
      const allFiles = Object.entries(refs).flatMap(([cat, files]) => files.map(f => ({ ...f, cat })));
      const fiaFile = allFiles.find(f => f.name === 'FIA-CAD-Blocks-Shipping-containers-40ft.webp');
      if (fiaFile) {
        const fullUrl = fiaFile.url?.startsWith('http') ? fiaFile.url : `${API}${fiaFile.url}`;
        fetch(fullUrl).then(res => res.blob()).then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => setContainerFiaImage(reader.result);
          reader.readAsDataURL(blob);
        }).catch(() => {});
      }
    }
  }, [refs, containerFiaImage]);

  // Send message
  const send = async (text, base64 = null) => {
    const msg = (text || input).trim();
    if (!msg && !base64 && pendingImages.length === 0 || working) return;
    setInput('');
    setWorking(true);

    const syncImages = [];
    if (base64) {
      if (Array.isArray(base64)) syncImages.push(...base64);
      else syncImages.push(base64);
    }
    pendingImages.forEach(img => {
      syncImages.push(img.base64 || img.url);
    });

    if (pendingImages.length > 0) setPendingImages([]);

    let convId = activeConvId;
    if (!convId) {
      convId = newConversation();
      setConvs(prev => prev.map(c => c.id === convId ? { ...c, title: (msg.substring(0, 60) || 'Imágenes adjuntas').trim() } : c));
    }

    const userMsg = { role: 'user', content: msg, images: syncImages.length > 0 ? [...syncImages] : undefined };
    const newMsgs = [...msgs, userMsg];
    setMsgs(newMsgs);
    persistMsgs(convId, newMsgs);

    const imagesToAttach = [...syncImages];

    if (refs) {
      const allFiles = Object.entries(refs).flatMap(([cat, files]) => files.map(f => ({ ...f, cat })));
      const imgExts = ['png','jpg','jpeg','webp','avif','svg','gif'];
      const imgFiles = allFiles.filter(f => imgExts.includes(f.type));
      const matchedImg = imgFiles.find(f => msg.toLowerCase().includes(f.name.toLowerCase().replace(/\.[^.]+$/, '')));
      if (matchedImg) {
        try {
          const fullUrl = matchedImg.url?.startsWith('http') ? matchedImg.url : `${API}${matchedImg.url}`;
          const imgRes = await fetch(fullUrl);
          const blob = await imgRes.blob();
          const matchedBase64 = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
          imagesToAttach.push(matchedBase64);
        } catch {}
      }
    }

    if ((mode === 'cad' || mode === 'arq') && containerFiaImage) {
      imagesToAttach.push(containerFiaImage);
    }

    try {
      const sp = mode === 'cadMob' ? sysCadMob(sel, designs) : mode === 'cad' ? sysCad(sel, designs) : mode === 'arq' ? sysArq(sel, designs) : sysMob(sel, designs);
      const res = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          message: msg, 
          agentId: 'arquitecto', 
          model: 'nanobanan-2', 
          projectId, 
          history: newMsgs.slice(-12).map(m => ({ role: m.role, content: typeof m.content === 'string' ? m.content : m.content || '' })).reduce((acc, m) => { if (acc.length === 0 && m.role !== 'user') return acc; return [...acc, m]; }, []), 
          systemPrompt: sp,
          imagesBase64: imagesToAttach.length > 0 ? imagesToAttach : undefined
        })
      });
      const d = await res.json();
      const reply = d.reply || d.error || 'Sin respuesta';
      const images = d.images || [];
      const modelMsg = { role: 'model', content: reply, images };
      const finalMsgs = [...newMsgs, modelMsg];
      setMsgs(finalMsgs);
      // Auto-save model response
      persistMsgs(convId, finalMsgs);
    } catch (err) {
      const errMsg = { role: 'model', content: `[Error: ${err.message}]` };
      const finalMsgs = [...newMsgs, errMsg];
      setMsgs(finalMsgs);
      persistMsgs(convId, finalMsgs);
    } finally { setWorking(false); }
  };

  // Save design
  const saveDesign = async (content, name) => {
    try {
      const r = await fetch(`${API}/api/design-studio/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name, content, model: sel?.name || 'General', mode, selId: sel?.id, tags: [mode, sel?.id || 'general'] })
      });
      if (r.ok) { loadDesigns(); setSavingIdx(null); setSaveName(''); }
    } catch {}
  };

  // Delete design
  const deleteDesign = async (id) => {
    if (!confirm('¿Eliminar este diseño guardado?')) return;
    try {
      await fetch(`${API}/api/design-studio/designs/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      loadDesigns();
      if (viewDesign?.id === id) setViewDesign(null);
    } catch {}
  };

  // Copy to clipboard
  const copyText = (text) => navigator.clipboard.writeText(text);

  // Export chat
  const exportChat = () => {
    const text = msgs.map(m => `## ${m.role === 'user' ? '👤 Admin' : mode === 'arq' ? '🏠 Arquitecto' : '🪑 Mobiliario'}\n\n${m.content}`).join('\n\n---\n\n');
    const header = `# UNYKA Design Studio — ${sel?.name || 'General'}\n**Modo:** ${mode === 'arq' ? 'Arquitectura' : 'Mobiliario'}\n**Fecha:** ${new Date().toLocaleDateString()}\n\n---\n\n`;
    const blob = new Blob([header + text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `unyka-${sel?.id || 'studio'}-${Date.now()}.md`; a.click();
    URL.revokeObjectURL(url);
  };

  // ====== CAD ENGINE: Maker.js Precision Pipeline ======
  const [cadResult, setCadResult] = useState(null); // { panels, panelSVGs, bom, nestingSVG, assemblySVG, fullDXF }
  const [cadParams, setCadParams] = useState(null); // Extracted dimension JSON
  const [cadViewTab, setCadViewTab] = useState('elevation'); // elevation | container | assembly | nesting
  const [showCadPanel, setShowCadPanel] = useState(false);

  // Try to extract dimensions JSON from AI response and auto-generate CAD
  const tryExtractAndGenerateCAD = useCallback((text) => {
    try {
      // Find JSON block in response
      const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/\{[\s\S]*?"type"\s*:[\s\S]*?"width"\s*:[\s\S]*?\}/);
      if (!jsonMatch) return null;
      const jsonStr = jsonMatch[1] || jsonMatch[0];
      const params = JSON.parse(jsonStr);
      if (!params.width || !params.height) return null;
      setCadParams(params);
      const result = generateFullDespiece(params);
      setCadResult(result);
      setShowCadPanel(true);
      return result;
    } catch { return null; }
  }, []);

  // Manual CAD generation from custom params
  const generateCADFromParams = useCallback((params) => {
    const result = generateFullDespiece(params);
    setCadResult(result);
    setCadParams(params);
    setShowCadPanel(true);
  }, []);

  // Export DXF file
  const exportDXF = useCallback(() => {
    if (!cadResult?.fullDXF) return;
    downloadFile(cadResult.fullDXF, `unyka-${sel?.name || 'mueble'}-${Date.now()}.dxf`, 'application/dxf');
  }, [cadResult, sel]);

  // Export BOM as markdown table
  const exportBOM = useCallback(() => {
    if (!cadResult?.bom) return;
    const { rows, totalArea, sheetsNeeded, materialName } = cadResult.bom;
    let md = `# BOM — ${sel?.name || 'Mueble UNYKA'}\n\n`;
    md += `| ID | Componente | Ancho (mm) | Alto (mm) | Espesor | Material | Canteado | Área m² |\n`;
    md += `|---|---|---|---|---|---|---|---|\n`;
    rows.forEach(r => {
      md += `| ${r.id} | ${r.label} | ${r.width} | ${r.height} | ${r.thickness}mm | ${r.material} | ${r.edgeBand} | ${r.area_m2} |\n`;
    });
    md += `\n**Total:** ${totalArea} m² · **Tableros ${materialName}:** ${sheetsNeeded}× (2440×1220mm, rendimiento 85%)\n`;
    downloadFile(md, `BOM-${sel?.name || 'mueble'}-${Date.now()}.md`, 'text/markdown');
  }, [cadResult, sel]);

  // Container CAD handler — generate from template data OR parse layout JSON from AI
  const [containerResult, setContainerResult] = useState(null);

  // Convert TEMPLATES format to ContainerArchitect format
  const generateContainerFromTemplate = useCallback(() => {
    if (!sel) return null;
    const tpl = TEMPLATES[sel.id];
    if (!tpl || !tpl.rooms) return null;

    try {
      // Build partitions from room boundaries
      const partitions = [];
      const roomXs = tpl.rooms
        .filter(r => !r.level || r.level === 1)
        .map(r => r.x)
        .filter(x => x > 0)
        .sort((a, b) => a - b);
      const uniqueXs = [...new Set(roomXs)];
      
      uniqueXs.forEach((x, i) => {
        const roomBefore = tpl.rooms.find(r => r.x + r.w === x || Math.abs(r.x + r.w - x) < 200);
        const roomAfter = tpl.rooms.find(r => r.x === x);
        const type = roomAfter?.name?.toLowerCase() || '';
        partitions.push({
          type: type.includes('baño') ? 'bathroom_wall' : type.includes('dorm') ? 'bedroom_wall' : type.includes('cocina') ? 'kitchen_wall' : 'divider',
          x_position_mm: x,
          thickness: 90,
          door_width: type.includes('baño') ? 700 : type.includes('dorm') || type.includes('suite') ? 800 : 0,
          door_offset: 100
        });
      });

      // Build facade cuts from windows/doors
      const facadeCuts = [];
      if (tpl.windows) {
        tpl.windows.forEach(w => {
          facadeCuts.push({
            type: 'window',
            side: w.wall === 'S' ? 'front' : 'back',
            center_x: w.x + (w.w || 1200) / 2,
            width: w.w || 1200,
            height: 1200,
            elevation_from_floor: 900
          });
        });
      }
      if (tpl.doors) {
        tpl.doors.filter(d => d.external).forEach(d => {
          facadeCuts.push({
            type: 'door',
            side: d.wall === 'S' ? 'front' : d.wall === 'E' ? 'front' : 'front',
            center_x: d.x || 600,
            width: 900,
            height: 2100,
            elevation_from_floor: 0
          });
        });
      }

      const architect = new ContainerArchitect({ partitions, facadeCuts });
      const result = architect.generateAll('dark');
      result.architect = architect;
      result.lightSVG = architect.renderFloorPlanSVG('light');
      setContainerResult(result);
      setShowCadPanel(true);
      setCadViewTab('plan');
      return result;
    } catch (e) {
      console.error('Container generation failed:', e);
      return null;
    }
  }, [sel]);

  // Convert SVG string to PNG base64 via canvas
  const svgToBase64PNG = useCallback((svgString) => {
    return new Promise((resolve) => {
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth * 2; // 2x for crisp output
        canvas.height = img.naturalHeight * 2;
        const ctx = canvas.getContext('2d');
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }, []);

  // Master Blueprint: Generate SVG → convert to PNG → send as reference to NanoBanana 2
  const sendMasterBlueprint = useCallback(async () => {
    if (!sel) return;
    const result = generateContainerFromTemplate();
    if (!result) return;

    // Use light theme SVG for cleaner AI reference
    const lightSVG = result.lightSVG || result.planSVG;
    if (!lightSVG) { send(QUICK_ARQ[0].prompt); return; }

    const pngBase64 = await svgToBase64PNG(lightSVG);
    if (!pngBase64) { send(QUICK_ARQ[0].prompt); return; }

    const tpl = TEMPLATES[sel.id];
    const roomNames = tpl?.rooms?.map(r => r.name).join(', ') || 'Salón, Baño, Dormitorio';

    const prompt = `ADJUNTO: Plano técnico paramétrico de referencia con las PROPORCIONES EXACTAS del contenedor ${sel.name} (${sel.dims}).

Usa esta imagen como GUÍA DE PROPORCIONES y genera una infografía arquitectónica profesional de alta calidad basada en ella:

INSTRUCCIONES PARA LA IMAGEN:
- MANTÉN las MISMAS PROPORCIONES del plano adjunto (rectángulo muy alargado 5:1)
- MANTÉN la MISMA distribución de zonas: ${roomNames}
- Mejora la estética: usa colores pastel por zona, muebles realistas vistos desde arriba, texturas de suelo
- Estilo: infografía inmobiliaria premium, como revista de arquitectura
- Incluye cotas exteriores: "12 m" en el largo, "2.4 m" en el ancho
- Etiqueta cada zona con su nombre
- Marca ventanas y puertas

Fuera de la imagen, escribe en Markdown:
- Cuadro de superficies por zona (m²)
- Especificaciones de acabados`;

    send(prompt, pngBase64);
  }, [sel, generateContainerFromTemplate, svgToBase64PNG, send]);

  const tryExtractContainerLayout = useCallback((text) => {
    try {
      const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/\{[\s\S]*?"partitions"\s*:[\s\S]*?\}/);
      if (!jsonMatch) {
        // Fallback: generate from selected template
        return generateContainerFromTemplate();
      }
      const jsonStr = jsonMatch[1] || jsonMatch[0];
      const layout = JSON.parse(jsonStr);
      if (!layout.partitions && !layout.facadeCuts) {
        return generateContainerFromTemplate();
      }
      
      const architect = new ContainerArchitect(layout);
      const result = architect.generateAll('dark');
      result.architect = architect;
      setContainerResult(result);
      setShowCadPanel(true);
      setCadViewTab('elevation');
      return result;
    } catch {
      return generateContainerFromTemplate();
    }
  }, [generateContainerFromTemplate]);

  // Analyze a reference image in chat
  const analyzeRef = async (fileName, category, url) => {
    const prompt = mode === 'cad' 
      ? `Analiza estructuralmente esta imagen: "${fileName}" (${category}).\n\nComo Motor de Deconstrucción Modular UNYKA:\n1. 🏗️ Identifica cada contenedor individual, asigna nomenclatura y mapea conexiones\n2. ✂️ Señala los cortes necesarios en paneles corten, suelos y techos\n3. 🔧 Calcula refuerzos estructurales: headers, dinteles y placas de refuerzo\n4. 🔗 Describe los puntos de conexión pre-fab y detalles de unión tipo LEGO\n5. 📐 Genera esquema de secuencia de montaje en situ con capacidad de grúa estimada\n6. ⚠️ Evalúa viabilidad: cargas en corner castings, cumplimiento Eurocode 3`
      : `Analiza detalladamente esta imagen de referencia del Catálogo UNYKA: "${fileName}" (carpeta: ${category}).\n\nDescribe en detalle siendo un arquitecto especialista experto:\n1. 📐 Composición visual, estilo arquitectónico y concepto de diseño\n2. 🎨 Paleta de colores, materiales estructurales o revestimientos visibles\n3. 📏 Estimación de proporciones mecánicas, funciones y dimensiones espaciales\n4. 💡 Qué elementos concretos podemos replicar, adaptar o integrar en un diseño de contenedor\n5. 🖼 Propuesta de infografía: Describe cómo harías una imagen comercial de este concepto enumerando etiquetas, rótulos, cotas e infografías flotantes requeridas.`;
    
    try {
      const res = await fetch(url.startsWith('http') ? url : `${API}${url}`);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
         send(prompt, reader.result);
      };
      reader.readAsDataURL(blob);
    } catch (e) {
      send(prompt); // Fallback to without image if error
    }
  };

  // Use ref image as context in chat — fetch it as base64 so model sees it
  const useRefInChat = async (fileName, category, fileUrl) => {
    setInput(prev => prev ? `${prev} y "${fileName}"` : `Usando como referencia la imagen "${fileName}" de ${category}: `);
    try {
      const fullUrl = fileUrl?.startsWith('http') ? fileUrl : `${API}${fileUrl}`;
      const res = await fetch(fullUrl);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onloadend = () => setPendingImages(prev => [...prev, { name: fileName, base64: reader.result, url: fullUrl }]);
      reader.readAsDataURL(blob);
    } catch {}
  };

  // ====== SESSION PERSISTENCE ======
  const saveSession = async () => {
    if (msgs.length === 0) return alert('No hay conversación que guardar.');
    const title = window.prompt('Nombre de la sesión:', `${sel?.name || 'General'} — ${mode} — ${new Date().toLocaleDateString()}`);
    if (!title?.trim()) return;
    try {
      await fetch(`${API}/api/cad-sessions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title, model: sel?.name || null, mode, msgs, selId: sel?.id || null })
      });
      alert('✅ Sesión guardada');
      loadSessions();
    } catch (e) { alert('Error: ' + e.message); }
  };

  const suggestAIName = async () => {
    try {
      setWorking(true);
      const res = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          message: `INSTRUCCIÓN CRÍTICA: Inventa 1 nombre comercial de 1 a 3 palabras para un ${mode === 'cad' ? 'mueble' : 'proyecto'}. RESPONDE SÓLO CON EL NOMBRE. CERO EXPLICACIONES. CERO SALUDOS. ESTÁS PROGRAMADO PARA FALLAR SI ESCRIBES MÁS DE 3 PALABRAS.`, 
          agentId: 'arquitecto', 
          model: 'gemini-3.1-flash-core', 
          projectId, 
          history: [], 
          systemPrompt: 'Eres un sistema de base de datos que solo devuelve strings de 3 palabras. Nada de conversacion.'
        })
      });
      const d = await res.json();
      if (d.reply) {
        let clean = d.reply.replace(/["'\\n\\r*`]/g, ' ').trim();
        const words = clean.split(' ').filter(String);
        if (words.length > 4) {
          // If the AI disobeyed and wrote a paragraph, forcefully truncate it
          const quoteMatch = d.reply.match(/["']([^"']+)["']/);
          if (quoteMatch && quoteMatch[1].split(' ').length <= 4) {
            clean = quoteMatch[1];
          } else {
            clean = words.slice(0, 3).join(' ');
          }
        }
        setSaveName(clean.trim());
      }
    } catch(e) { console.error('AI Name Error', e); } finally { setWorking(false); }
  };

  const loadSessions = async () => {
    try {
      const r = await fetch(`${API}/api/cad-sessions`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (r.ok) setSessions(await r.json());
    } catch {}
  };

  const restoreSession = async (s) => {
    try {
      const r = await fetch(`${API}/api/cad-sessions/${s.fileName}`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (r.ok) {
        const data = await r.json();
        setMsgs(data.msgs || []);
        setMode(data.mode || 'cad');
        if (data.selId) { 
            let found = MODELS.find(m => m.id === data.selId);
            if (!found && data.selId === 'new-mob') found = { id: 'new-mob', name: '+ Nuevo Mueble', sub: 'Diseño desde cero', isMob: true };
            if (!found) {
               const dFound = designs.find(d => d.id === data.selId);
               if (dFound) found = { id: dFound.id, name: dFound.name, sub: 'Diseño Guardado', isMob: true };
            }
            if (found) setSel(found); 
        }
        setShowSessions(false);
      }
    } catch (e) { alert('Error cargando sesión: ' + e.message); }
  };

  const deleteSession = async (s) => {
    if (!confirm(`¿Eliminar sesión "${s.title}"?`)) return;
    try {
      await fetch(`${API}/api/cad-sessions/${s.fileName}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      loadSessions();
    } catch {}
  };

  // ====== VISUAL REPORT GENERATOR (nanobanana2) ======
  const generateVisualReport = async () => {
    if (msgs.length === 0) return alert('Primero genera un plan de deconstrucción en el chat.');
    setGeneratingReport(true);
    try {
      const chatContent = msgs.filter(m => m.role === 'model').map(m => m.content).join('\n\n---\n\n');
      const sp = `Eres un generador de informes técnicos visuales UNYKA. Toma el siguiente contenido técnico de deconstrucción modular y genera un INFORME VISUAL COMPLETO en markdown con:\n1. Portada con modelo, fecha y resumen ejecutivo\n2. Para cada paso del montaje LEGO, genera una descripción visual detallada para crear una infografía técnica\n3. Tablas BOM completas\n4. Checklist de calidad\n5. Cumplimiento normativo CTE Madrid\n\nFormato: Markdown profesional con tablas, headers, emojis técnicos.\n\nCONTENIDO TÉCNICO:\n${chatContent.substring(0, 30000)}`;
      
      const res = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message: 'Genera el informe visual completo.', agentId: 'cad-report', model: 'nanobanan-2', projectId, history: [], systemPrompt: sp })
      });
      const d = await res.json();
      const reportContent = d.reply || 'Error generando informe';
      const header = `# 📊 INFORME TÉCNICO UNYKA — ${sel?.name || 'General'}\n**Motor CAD Modular** | **Fecha:** ${new Date().toLocaleDateString()} | **Modo:** Deconstrucción IKEA\n\n---\n\n`;
      const blob = new Blob([header + reportContent], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `unyka-informe-cad-${sel?.id || 'studio'}-${Date.now()}.md`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert('Error generando informe: ' + e.message); }
    finally { setGeneratingReport(false); }
  };

  // ====== CROSS-MODE PIPELINE ======
  const transferToMode = (targetMode) => {
    const lastModelMsg = [...msgs].reverse().find(m => m.role === 'model');
    if (!lastModelMsg) return alert('No hay contenido para transferir.');
    
    // Extract base64 images from markdown and separate text
    const imgMatches = [...lastModelMsg.content.matchAll(/\!\[.*?\]\((data:image\/[^;]+;base64,[^)]+)\)/g)].map(m => m[1]);
    const textOnly = lastModelMsg.content.replace(/\!\[.*?\]\((data:image\/[^;]+;base64,[^)]+)\)/g, '').trim();

    const prefix = targetMode === 'cad'
      ? `He recibido este diseño arquitectónico del modo Arquitectura. Ejecuta la deconstrucción modular IKEA completa:\n\n`
      : `He recibido este plan de deconstrucción CAD. Valida la viabilidad visual y comercial como arquitecto:\n\n`;
      
    setMode(targetMode);
    setMsgs([]);
    setTimeout(() => send(prefix + textOnly.substring(0, 8000), imgMatches.length > 0 ? imgMatches : null), 100);
  };

  useEffect(() => { loadSessions(); }, []);

  // Load context doc inline
  const loadDoc = async (url, name) => {
    try {
      const r = await fetch(`${API}${url}`);
      if (r.ok) { 
        const text = await r.text();
        setDocContent(text); 
        setViewDoc(name); 
        
        // Extract embedded markdown links
        const links = [];
        const regex = /\[(.*?)\]\((.*?)\)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
          links.push({ text: match[1], url: match[2] });
        }
        setDocLinks(links);
        setPreviewLink(null);
      }
    } catch {}
  };

  const quickPrompts = customPrompts[mode] || [];
  const modeLabel = mode === 'cad' ? 'CAD Modular' : mode === 'arq' ? 'Arquitecto' : 'Mobiliario';

  const uploadUrlRef = async (link) => {
    if (!link || !link.startsWith('http')) return;
    const bb = new Blob([`# External Link\n[${link}](${link})`], { type: 'text/markdown' });
    const f = new File([bb], `link_${Date.now()}.md`);
    await uploadRefs([f]);
  };

  return (
    <div className="arq-page">
      {/* ===== GALLERY STRIP ===== */}
      <div className="arq-gallery">
        <div className="arq-gallery-header">
          <PenTool className="icon" style={{ color: '#d4a76a' }} />
          <span>UNYKA Design Studio</span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.3rem' }}>
            <button className={`arq-mode-tab ${mode === 'arq' ? 'active' : ''}`} onClick={() => { setMode('arq'); setMsgs([]); setActiveConvId(null); }}>
              <Home style={{ width: 14, height: 14 }} /> Arquitectura
            </button>
            <button className={`arq-mode-tab ${mode === 'mob' ? 'active' : ''}`} onClick={() => { setMode('mob'); setMsgs([]); setActiveConvId(null); }}>
              <Briefcase style={{ width: 14, height: 14 }} /> Mobiliario
            </button>
            <button className={`arq-mode-tab ${mode === 'cad' ? 'active' : ''}`} onClick={() => { setMode('cad'); setMsgs([]); setActiveConvId(null); }} style={mode === 'cad' ? { background: '#d4a76a', color: '#1e2430' } : {}}>
              <Ruler style={{ width: 14, height: 14 }} /> CAD Contenedor
            </button>
            <button className={`arq-mode-tab ${mode === 'cadMob' ? 'active' : ''}`} onClick={() => { setMode('cadMob'); setMsgs([]); setActiveConvId(null); }} style={mode === 'cadMob' ? { background: '#d4a76a', color: '#1e2430' } : {}}>
              <Box style={{ width: 14, height: 14 }} /> CAD Muebles
            </button>
          </div>
        </div>
        <div className="arq-models-strip custom-scrollbar">
          {((mode === 'mob' || mode === 'cadMob') ? [
            { id: 'new-mob-trigger', name: '+ Crear Cajón/Módulo', sub: 'Módulo Padre (Mueble)', isMob: true, isCreator: true },
            { id: 'general-mob', name: 'Taller General', sub: 'Diseños sueltos y bocetos', isMob: true },
            ...mobModules
          ] : MODELS).map(m => (
            <div key={m.id} className={`arq-model-card ${sel?.id === m.id ? 'selected' : ''}`}
                 onDragOver={e => e.preventDefault()}
                 onDrop={e => {
                   e.preventDefault();
                   if (m.isCreator || m.id === 'general-mob') return; // Can't set images on generic triggers
                   const dId = e.dataTransfer.getData('source-design-id');
                   if (dId) {
                     const design = designs.find(x => x.id === dId);
                     if (design) {
                       const mdImgMatch = design.content.match(/!\[.*?\]\((.*?)\)/);
                       let imgToSet = mdImgMatch ? mdImgMatch[1] : null;
                       if (!imgToSet) {
                         const htmlImgMatch = design.content.match(/<img[^>]+src=["']([^"']+)["']/i);
                         if (htmlImgMatch) imgToSet = htmlImgMatch[1];
                       }
                       if (imgToSet) {
                         if (m.isMob) setMobModules(prev => prev.map(mm => mm.id === m.id ? { ...mm, img: imgToSet } : mm));
                         else alert('No se pueden modificar los contenedores base.');
                       } else {
                         alert('No se detectó ninguna imagen en ese diseño para establecer como miniatura.');
                       }
                     }
                   } else if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                     const file = e.dataTransfer.files[0];
                     if (!file.type.startsWith('image/')) return alert('Por favor, arrastra solo archivos de imagen.');
                     const reader = new FileReader();
                     reader.onload = () => {
                       if (m.isMob) setMobModules(prev => prev.map(mm => mm.id === m.id ? { ...mm, img: reader.result } : mm));
                     };
                     reader.readAsDataURL(file);
                   }
                 }}
                 onClick={() => {
              if (m.isCreator) {
                const title = window.prompt("Nombre del nuevo Módulo (ej. 'Cama Plegable'):");
                if (title?.trim()) {
                  const newMod = { id: `mob-${Date.now()}`, name: title.trim(), sub: 'Módulo Mobiliario', isMob: true };
                  setMobModules(prev => [...prev, newMod]);
                  setSel(newMod);
                }
              } else {
                setSel(m);
              }
            }}>
              {m.img ? (
                <img src={m.img} alt={m.name} className="arq-model-thumb" />
              ) : (
                <div className="arq-model-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(212,167,106,0.05)' }}>
                  {m.isMob ? <Briefcase style={{ width: 24, height: 24, color: 'rgba(212,167,106,0.2)' }} /> : <Box style={{ width: 24, height: 24, color: 'rgba(212,167,106,0.2)' }} />}
                </div>
              )}
              <div className="arq-model-info">
                <strong>{m.name}</strong>
                <span className="arq-model-sub">{m.sub}</span>
                {m.isMob ? (
                  <span className="arq-model-meta" style={{ color: '#d4a76a' }}>Pieza de Mobiliario</span>
                ) : (
                  <span className="arq-model-meta">{m.m2}m² · {m.cont}× · {m.price}</span>
                )}
              </div>
              {m.img && (
                <button className="arq-expand-btn" onClick={e => { e.stopPropagation(); setLightbox(m.img); }} title="Ampliar">
                  <Maximize2 style={{ width: 12, height: 12 }} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ===== WORKSPACE ===== */}
      <div className="arq-workspace" style={{ gridTemplateColumns: sidebarOpen ? `240px 1fr ${panelWidth}px` : `0px 1fr ${panelWidth}px` }}>
        
        {/* --- Sidebar: Conversations --- */}
        <div className="arq-sidebar" style={{ width: sidebarOpen ? 240 : 0, overflow: 'hidden', transition: 'width 0.2s', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', height: '100%', minWidth: 240 }}>
            <button className="orch-btn" onClick={newConversation} style={{ width: '100%', justifyContent: 'center', marginBottom: '0.5rem', background: '#d4a76a', color: '#1e2430', fontWeight: 600 }}>
              + Nueva conversación
            </button>
            <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {convs.length === 0 && <p style={{ color: 'var(--text-dim)', fontSize: '0.65rem', textAlign: 'center', padding: '1rem 0' }}>Sin conversaciones</p>}
              {convs.map(c => (
                <div key={c.id}
                  onClick={() => loadConversation(c)}
                  style={{
                    padding: '6px 8px', borderRadius: 6, cursor: 'pointer', fontSize: '0.7rem',
                    background: activeConvId === c.id ? 'rgba(212,167,106,0.15)' : 'transparent',
                    border: activeConvId === c.id ? '1px solid rgba(212,167,106,0.3)' : '1px solid transparent',
                    display: 'flex', alignItems: 'center', gap: 6,
                    transition: 'all 0.15s'
                  }}>
                  <span style={{ fontSize: 12 }}>{c.mode === 'cad' ? '⚙️' : c.mode === 'mob' ? '🪑' : '🏠'}</span>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: activeConvId === c.id ? '#d4a76a' : '#ccc' }}>{c.title}</div>
                    <div style={{ fontSize: '0.55rem', color: 'var(--text-dim)' }}>{c.model} · {new Date(c.updated_at || c.created_at).toLocaleDateString()}</div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); renameConversation(c.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', fontSize: '0.55rem', padding: 2 }} title="Renombrar">✏️</button>
                  <button onClick={e => { e.stopPropagation(); deleteConversation(c.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '0.55rem', opacity: 0.5, padding: 2 }} title="Eliminar">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* --- Center: Chat --- */}
        <div className="arq-chat">
          <div className="arq-chat-header">
            <button className="arq-tool-btn" onClick={() => setSidebarOpen(!sidebarOpen)} title="Conversaciones" style={{ marginRight: 4 }}>☰</button>
            {mode === 'cad' ? <Ruler style={{ width: 16, height: 16, color: '#d4a76a' }} /> : mode === 'arq' ? <Home style={{ width: 16, height: 16, color: '#d4a76a' }} /> : <Briefcase style={{ width: 16, height: 16, color: '#d4a76a' }} />}
            <span>{sel ? `${modeLabel}: ${sel.name} — ${sel.sub}` : 'Selecciona un modelo ↑'}</span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.3rem' }}>
              {msgs.length > 0 && <>
                {mode === 'cad' && <button className="arq-tool-btn" onClick={() => transferToMode('arq')} title="Validar como Arquitecto" style={{color:'#22c55e'}}>🏠→</button>}
                {mode === 'arq' && <button className="arq-tool-btn" onClick={() => transferToMode('cad')} title="Deconstruir en CAD" style={{color:'#f59e0b'}}>⚙️→</button>}
                {mode === 'cad' && msgs.length > 2 && <button className="arq-tool-btn" onClick={generateVisualReport} title="Generar Informe Visual" disabled={generatingReport} style={{color:'#8b5cf6'}}>{generatingReport ? '⏳' : '📊'}</button>}
                <button className="arq-tool-btn" onClick={exportChat} title="Exportar chat"><Download style={{ width: 13, height: 13 }} /></button>
                <button className="arq-tool-btn" onClick={() => { setMsgs([]); setActiveConvId(null); }} title="Nueva conversación"><RotateCcw style={{ width: 13, height: 13 }} /></button>
              </>}
            </div>
          </div>

          {/* Sessions dropdown */}
          {showSessions && (
            <div style={{ background: '#1a1f2b', border: '1px solid #333', borderRadius: 6, padding: '0.5rem', marginBottom: '0.5rem', maxHeight: 200, overflowY: 'auto' }}>
              <div style={{ fontSize: '0.7rem', color: '#d4a76a', marginBottom: 6 }}>📂 Sesiones Guardadas ({sessions.length})</div>
              {sessions.length === 0 && <p style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>Sin sesiones guardadas.</p>}
              {sessions.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px', borderBottom: '1px solid #2a2f3a', fontSize: '0.68rem' }}>
                  <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => restoreSession(s)}>
                    <span style={{ color: '#e0d5c1' }}>{s.title}</span>
                    <span style={{ color: 'var(--text-dim)', marginLeft: 8 }}>{s.msgCount} msgs · {s.mode}</span>
                  </div>
                  <button onClick={() => deleteSession(s)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.7rem' }}>✕</button>
                </div>
              ))}
            </div>
          )}



          <div className="arq-chat-messages custom-scrollbar">
            {msgs.length === 0 && (
              <div className="empty-chat arq-empty">
                {mode === 'cad' ? <Ruler style={{ width: 48, height: 48, color: '#d4a76a', opacity: 0.2 }} /> : mode === 'arq' ? <Home style={{ width: 48, height: 48, color: '#d4a76a', opacity: 0.2 }} /> : <Briefcase style={{ width: 48, height: 48, color: '#d4a76a', opacity: 0.2 }} />}
                <h3>{mode === 'cad' ? 'Motor de Deconstrucción Modular' : mode === 'arq' ? 'Estudio de Arquitectura UNYKA' : 'Diseñador de Mobiliario UNYKA'}</h3>
                <p>{sel ? `${sel.name} seleccionado. Usa los prompts rápidos o escribe tu instrucción.` : 'Selecciona un modelo de la galería para empezar.'}</p>
                <p style={{ fontSize: '0.7rem', opacity: 0.4 }}>
                  {mode === 'cad' ? 'Deconstrucción · Cortes CAD · Refuerzos · Montaje LEGO · Viabilidad' : mode === 'arq' ? 'Especificaciones · Comparativas · Variaciones · Paneles · Planos' : 'Fichas JSON · BOM · Renders · Muebles multifuncionales · Catálogos'}
                </p>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                <div className="msg-header-row">
                  <div className="msg-role">{m.role === 'user' ? '👤 Admin' : mode === 'cad' ? '⚙️ CAD Motor' : mode === 'arq' ? '🏠 Arquitecto' : '🪑 Mobiliario'}</div>
                  {m.role === 'model' && (
                    <div className="msg-actions">
                      <button className="arq-tool-btn" onClick={() => copyText(m.content)} title="Copiar"><Copy style={{ width: 11, height: 11 }} /></button>
                      <button className="arq-tool-btn" onClick={() => { setSavingIdx(i); setSaveName(`${sel?.name || 'design'}-${mode}-${Date.now().toString(36).slice(-4)}`); }} title="Guardar diseño">
                        <Save style={{ width: 11, height: 11 }} />
                      </button>
                      {(mode === 'mob' || mode === 'cadMob') && (
                        <button className="arq-tool-btn" onClick={() => tryExtractAndGenerateCAD(m.content)} title="📐 Generar Plano CAD Mueble (Maker.js)" style={{ color: '#3b82f6' }}>
                          <Ruler style={{ width: 11, height: 11 }} />
                        </button>
                      )}
                      {sel && TEMPLATES[sel.id]?.rooms && (
                        <button className="arq-tool-btn" onClick={() => tryExtractContainerLayout(m.content)} title="📐 Generar Plano Contenedor" style={{ color: '#22c55e' }}>
                          <Grid style={{ width: 11, height: 11 }} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {savingIdx === i && (
                  <div className="save-inline">
                    <input type="text" value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Nombre del diseño..." className="save-inline-input" />
                    <button className="arq-tool-btn" onClick={suggestAIName} disabled={working} title="Sugerir nombre creativo con IA ✨" style={{ color: '#d4a76a' }}>✨</button>
                    <button className="arq-tool-btn" onClick={() => {
                      let finalContent = m.content;
                      if (m.images && m.images.length > 0) {
                        finalContent += '\n\n' + m.images.map(img => `![Generado](${img})`).join('\n\n');
                      }
                      saveDesign(finalContent, saveName);
                    }} style={{ color: '#22c55e' }}>✓</button>
                    <button className="arq-tool-btn" onClick={() => setSavingIdx(null)}>✕</button>
                  </div>
                )}
                <div className="parsed-markdown" dangerouslySetInnerHTML={parseMd(m.content)} />
                {m.images && m.images.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                    {m.images.map((imgSrc, idx) => (
                      <div key={idx} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', border: '1px solid #333' }}>
                        <img
                          src={imgSrc}
                          alt={`Generated ${idx + 1}`}
                          style={{ maxWidth: '100%', maxHeight: 400, borderRadius: 8, cursor: 'pointer', display: 'block' }}
                          onClick={() => setLightbox(imgSrc)}
                        />
                        <div style={{ position: 'absolute', bottom: 6, right: 6, display: 'flex', gap: 4 }}>
                          <a href={imgSrc} download={`unyka-gen-${Date.now()}-${idx}.png`} style={{ background: 'rgba(0,0,0,0.7)', color: '#d4a76a', borderRadius: 4, padding: '2px 6px', fontSize: '0.65rem', textDecoration: 'none' }}>
                            ⬇ Descargar
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {/* INLINE CAD SVG — rendered from Maker.js after dimension extraction */}
                {m.role === 'model' && m.cadSvg && (
                  <div style={{ marginTop: '0.75rem', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 8, overflow: 'hidden' }}>
                    <div style={{ padding: '6px 12px', background: 'rgba(59,130,246,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: '#3b82f6', fontWeight: 600 }}>📐 Plano CAD Real — Maker.js (mm)</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="arq-tool-btn" onClick={exportDXF} title="Descargar DXF para AutoCAD" style={{ color: '#3b82f6', fontSize: '0.65rem' }}>📥 DXF</button>
                        <button className="arq-tool-btn" onClick={exportBOM} title="Descargar BOM" style={{ color: '#22c55e', fontSize: '0.65rem' }}>📋 BOM</button>
                      </div>
                    </div>
                    <div style={{ padding: 8, background: '#0a0f1a', overflow: 'auto', maxHeight: 500 }} dangerouslySetInnerHTML={{ __html: m.cadSvg }} />
                  </div>
                )}
              </div>
            ))}
            {/* FLOATING CAD PANEL — Shows after CAD generation from any message */}
            {showCadPanel && (cadResult || containerResult) && (
              <div style={{ margin: '0 16px 16px', border: '2px solid rgba(59,130,246,0.5)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg-card)' }}>
                <div style={{ padding: '8px 16px', background: 'rgba(59,130,246,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 700 }}>📐 Motor CAD Maker.js — {containerResult ? 'Contenedor ISO 40\' HC' : 'Mueble Paramétrico'}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {cadResult && <button className="arq-tool-btn" onClick={exportDXF} style={{ color: '#3b82f6', fontSize: '0.7rem', fontWeight: 600 }}>📥 DXF (AutoCAD)</button>}
                    {cadResult && <button className="arq-tool-btn" onClick={exportBOM} style={{ color: '#22c55e', fontSize: '0.7rem', fontWeight: 600 }}>📋 BOM Mueble</button>}
                    {containerResult && (
                      <button className="arq-tool-btn" onClick={() => {
                        downloadFile(containerResult.dxf, `unyka-container-${Date.now()}.dxf`, 'application/dxf');
                      }} style={{ color: '#22c55e', fontSize: '0.7rem', fontWeight: 600 }}>📥 DXF Contenedor</button>
                    )}
                    <button className="arq-tool-btn" onClick={() => { setShowCadPanel(false); setCadResult(null); setContainerResult(null); }} style={{ color: '#ef4444', fontSize: '0.8rem' }}>✕</button>
                  </div>
                </div>
                {/* Tabs */}
                <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid rgba(59,130,246,0.2)' }}>
                  {(containerResult ? [
                    { key: 'elevation', label: '🏗️ Fachada (Cortes)', desc: 'Alzado lateral con ventanas/puertas cortadas' },
                    { key: 'plan', label: '📏 Planta', desc: 'Vista cenital con tabiques y muebles' },
                  ] : [
                    { key: 'elevation', label: '🏗️ Alzado', desc: 'Vista frontal del mueble ensamblado' },
                    { key: 'container', label: '📦 En Contenedor', desc: 'Mueble dentro del contenedor ISO 40ft' },
                    { key: 'assembly', label: '🔩 Paneles', desc: 'Todas las piezas separadas' },
                    { key: 'nesting', label: '📐 Nesting CNC', desc: 'Optimización de corte en tablero' }
                  ]).map(tab => (
                    <button key={tab.key}
                      onClick={() => setCadViewTab(tab.key)}
                      style={{ flex: 1, padding: '8px 4px', background: cadViewTab === tab.key ? 'rgba(59,130,246,0.15)' : 'transparent', border: 'none', borderBottom: cadViewTab === tab.key ? '2px solid #3b82f6' : '2px solid transparent', color: cadViewTab === tab.key ? '#3b82f6' : 'var(--text-dim)', fontSize: '0.7rem', cursor: 'pointer', fontWeight: cadViewTab === tab.key ? 600 : 400 }}
                      title={tab.desc}
                    >{tab.label}</button>
                  ))}
                </div>
                {/* SVG View */}
                <div style={{ padding: 12, background: '#0a0f1a', overflow: 'auto', maxHeight: 500, minHeight: 200 }}
                  dangerouslySetInnerHTML={{ __html:
                    containerResult ? (
                      cadViewTab === 'elevation' ? (containerResult.facadeSVG || '') :
                      cadViewTab === 'plan' ? (containerResult.planSVG || '') : ''
                    ) : (
                      cadViewTab === 'elevation' ? (cadResult?.elevationSVG || '') :
                      cadViewTab === 'container' ? (cadResult?.containerSVG || '') :
                      cadViewTab === 'assembly' ? (cadResult?.assemblySVG || '') :
                      cadViewTab === 'nesting' ? (cadResult?.nestingSVG || '') : ''
                    )
                  }}
                />
                {/* BOM Summary */}
                {cadResult?.bom && !containerResult && (
                  <div style={{ padding: '8px 16px', background: 'rgba(34,197,94,0.05)', borderTop: '1px solid rgba(34,197,94,0.2)', fontSize: '0.7rem', color: '#22c55e' }}>
                    <strong>BOM Mueble:</strong> {cadResult.bom.rows.length} piezas · {cadResult.bom.totalArea} m² · {cadResult.bom.sheetsNeeded}× tableros {cadResult.bom.materialName}
                    {cadParams && <span style={{ marginLeft: 12, color: 'var(--text-dim)' }}>Dims: {cadParams.width}×{cadParams.height}×{cadParams.depth || 450}mm</span>}
                  </div>
                )}
                {containerResult?.bom && (
                  <div style={{ padding: '8px 16px', background: 'rgba(34,197,94,0.05)', borderTop: '1px solid rgba(34,197,94,0.2)', fontSize: '0.7rem', color: '#22c55e' }}>
                    <strong>BOM Estructura:</strong> Acero {containerResult.bom.totals.steel_m}m · Aislamiento {containerResult.bom.totals.insulation_m2}m² · Pladur {containerResult.bom.totals.plasterboard_m2}m² · Suelo {containerResult.bom.totals.flooring_m2}m²
                  </div>
                )}
              </div>
            )}
            {working && (
              <div className="msg model loading-msg">
                <RefreshCw className="icon spinning" style={{ color: '#d4a76a' }} />
                <span>{mode === 'cad' ? 'Generando planos de deconstrucción...' : mode === 'arq' ? 'Generando especificaciones...' : 'Diseñando mobiliario...'}</span>
              </div>
            )}
            <div ref={chatEnd} />
          </div>

          {sel && (
            <div style={{ display: 'flex', gap: 8, padding: '10px 20px', overflowX: 'auto', background: 'var(--bg-card)', borderTop: '1px solid #333', alignItems: 'center' }} className="custom-scrollbar">
              {TEMPLATES[sel.id]?.rooms && (
                <button onClick={sendMasterBlueprint} disabled={working} style={{ whiteSpace: 'nowrap', padding: '6px 14px', background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.4)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600, borderRadius: 20, display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.2s', opacity: working ? 0.5 : 1 }} onMouseOver={e => { if(!working) e.currentTarget.style.background = 'rgba(34,197,94,0.3)'; }} onMouseOut={e => { e.currentTarget.style.background = 'rgba(34,197,94,0.15)'; }} title="Genera plano SVG paramétrico → lo envía como referencia a NanoBanana 2 para infografía profesional">
                  <Grid style={{ width: 12, height: 12 }} /> Master Blueprint 2D
                </button>
              )}
              {quickPrompts.map((q, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'stretch', background: 'rgba(212,167,106,0.1)', border: '1px solid rgba(212,167,106,0.3)', borderRadius: 20, overflow: 'hidden' }}>
                  <button onClick={() => send(q.prompt)} style={{ whiteSpace: 'nowrap', padding: '6px 12px', background: 'transparent', color: '#d4a76a', border: 'none', fontSize: '0.75rem', cursor: 'pointer', transition: 'background 0.2s', fontWeight: 500 }} onMouseOver={e => e.currentTarget.style.background = 'rgba(212,167,106,0.1)'} onMouseOut={e => e.currentTarget.style.background = 'transparent'} title="Enviar prompt rápdio">
                    {q.label}
                  </button>
                  <button onClick={() => editPrompt(i)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', background: 'rgba(0,0,0,0.2)', border: 'none', borderLeft: '1px solid rgba(212,167,106,0.3)', color: 'rgba(212,167,106,0.6)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, transition: 'color 0.2s' }} title={`Info & Edit:\n${q.prompt}`} onMouseOver={e => e.currentTarget.style.color = '#d4a76a'} onMouseOut={e => e.currentTarget.style.color = 'rgba(212,167,106,0.6)'}>
                    i
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="chat-input-bar">
            {pendingImages.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, padding: '4px 8px', background: 'rgba(212,167,106,0.1)', borderRadius: '8px 8px 0 0', borderBottom: '1px solid rgba(212,167,106,0.2)' }}>
                {pendingImages.map((img, idx) => (
                  <div key={idx} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg-card)', padding: '2px 6px', borderRadius: 4, border: '1px solid rgba(212,167,106,0.2)' }}>
                    <img src={img.base64 || img.url} alt="" style={{ width: 24, height: 24, borderRadius: 2, objectFit: 'cover' }} />
                    <span style={{ fontSize: '0.6rem', color: '#d4a76a', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{img.name}</span>
                    <button onClick={() => setPendingImages(prev => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.65rem', marginLeft: 4 }}>✕</button>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, flex: 1 }}>
              <input type="text"
                placeholder={pendingImages.length > 0 ? `Describe qué hacer con las ${pendingImages.length} imágenes...` : sel ? `Instrucciones para ${sel.name}...` : 'Selecciona un modelo...'}
                value={input} onChange={e => setInput(e.target.value)}
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (!items) return;
                  for (let i = 0; i < items.length; i++) {
                    if (items[i].type.indexOf('image') !== -1) {
                      const file = items[i].getAsFile();
                      const reader = new FileReader();
                      reader.onloadend = () => {
                         setPendingImages(prev => [...prev, { name: file.name || 'Pasted Image', base64: reader.result, url: reader.result }]);
                      };
                      reader.readAsDataURL(file);
                    }
                  }
                }}
                onKeyDown={e => e.key === 'Enter' && send()} className="chat-input" />
              <button className="send-btn" onClick={() => send()} disabled={working} style={{ background: '#d4a76a' }}>
                <Send style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </div>

        {/* --- Right Panel: Tabs --- */}
        <div className="arq-specs custom-scrollbar">
          <div className="arq-right-tabs">
            <button className={`arq-rtab ${rightTab === 'specs' ? 'active' : ''}`} onClick={() => setRightTab('specs')}>📐 Specs</button>
            <button className={`arq-rtab ${rightTab === 'designs' ? 'active' : ''}`} onClick={() => setRightTab('designs')}>💾 Diseños <span className="arq-badge">{designs.length}</span></button>
            <button className={`arq-rtab ${rightTab === 'refs' ? 'active' : ''}`} onClick={() => setRightTab('refs')}>📁 Refs <span className="arq-badge">{Object.values(refs).flat().length}</span></button>
            <button className="arq-rtab" style={{ flex: 0.3, background: 'rgba(212,167,106,0.1)' }} title="Ajustar ancho del panel" onClick={() => setPanelWidth(w => w === 320 ? 500 : w === 500 ? 800 : 320)}>↔</button>
          </div>

          {/* SPECS TAB */}
          {rightTab === 'specs' && <>
            {sel && (
              <div className="arq-selected-info">
                {sel.img && <img src={sel.img} alt="" className="arq-selected-img" onClick={() => setLightbox(sel.img)} />}
                <div className="arq-sel-details">
                  <strong>{sel.name}</strong>
                  <span>{sel.sub}</span>
                  {!sel.isMob && (
                    <>
                      <span>{sel.m2}m² · {sel.cont}× · {sel.dims}</span>
                      <span className="arq-sel-config">{sel.config}</span>
                      <span style={{ color: '#d4a76a', fontWeight: 600 }}>desde {sel.price}</span>
                    </>
                  )}
                </div>
              </div>
            )}
            {mode === 'arq' ? (<>
              {/* ARQUITECTO SUPREME SPECS */}
              <div className="arq-spec-section"><h5><Ruler style={{width:12,height:12}}/> 🏛️ Restricciones CTE España</h5><div className="arq-spec-grid">
                <span>DB-HE: U Fachada ≤ 0.38</span>
                <span>DB-SI: Fuego EI-60 (Pladur F)</span>
                <span>DB-HR: Acústica ≥ 45 dBA</span>
                <span>Gálibo Mín: 2.50m libres</span>
              </div></div>
              <div className="arq-spec-section"><h5><Zap style={{width:12,height:12}}/> ⚙️ MEP & Instalaciones Ocultas</h5><div className="arq-spec-grid">
                <span>Clima: Split A+++ Inverter Oculto</span>
                <span>Suelo Radiante / Aerotermia Zonal</span>
                <span>Ventilación: MVHR (0.5 ACH)</span>
                <span>Electricidad: Cuadro Schneider Empotrado</span>
                <span>Fontanería: Multicapa PEX-a 16mm/20mm</span>
              </div></div>
              <div className="arq-spec-section"><h5><Palette style={{width:12,height:12}}/> 🧱 Topología de Muros Reales</h5><div className="arq-spec-grid" style={{gridTemplateColumns:'1fr'}}>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>EXT: Corten + XPS 50mm + Vapor + PYL 15mm</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>INT: Muros Móviles Acústicos (Guías Klein)</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>SUE: Laminado AC4 + Danopren 40mm + PLY 28mm original</span>
              </div></div>
              <div className="arq-spec-section"><h5><Layers style={{width:12,height:12}}/> 📋 Macros BIM & Entregables</h5><div className="arq-spec-grid">
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📐 Blueprint SVG 2D Vectorial Preciso</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>🖼️ Master Render Fotorrealista D/N</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📊 Auditar Presupuesto (Bill of Quantities)</span>
              </div></div>
            </>) : mode === 'mob' ? (<>
              {/* MOBILIARIO SUPREME SPECS */}
              <div className="arq-spec-section"><h5><Briefcase style={{width:12,height:12}}/> Mis Diseños Cinemáticos Activos</h5><div className="arq-spec-grid">
                {designs.filter(d => d.mode === 'mob').length > 0 ? (
                  designs.filter(d => d.mode === 'mob').map(d => <span key={d.id} title={d.name}>{d.name}</span>)
                ) : (
                   <span style={{ opacity: 0.5, gridColumn: '1 / -1' }}>Ningún diseño guardado aún. Diseña abajo y pulsa 💾 para inyectarlo en la IA.</span>
                )}
              </div></div>
              <div className="arq-spec-section"><h5><Palette style={{width:12,height:12}}/> 🎨 Aesthetic & Materialidad Fluid</h5><div className="arq-spec-grid">
                <span style={{background:'#2D2D2D',color:'#fff',padding:'1px 4px',borderRadius:3}}>■ Graphite Matte (Nanotech)</span>
                <span style={{color:'#D4A373'}}>■ Roble Claro Natural Oiled</span>
                <span style={{background:'#F5F0E8',color:'#333',padding:'1px 4px',borderRadius:3}}>■ Off-White Lacado Satinado</span>
                <span>Abedul Fenólico Cantos Vistos</span>
              </div></div>
              <div className="arq-spec-section"><h5><Box style={{width:12,height:12}}/> ⚙️ Módulos Dinámicos (DAM System)</h5><div className="arq-spec-grid">
                <span>Camas Pivotantes Ocultas en Muro</span>
                <span>Mesas Telescópicas Deslizantes</span>
                <span>Paneles Divisorios Acústicos Plegables</span>
                <span>Wet Core (Baño) Integrado Minimal</span>
              </div></div>
              <div className="arq-spec-section"><h5><Layers style={{width:12,height:12}}/> 📋 Macros Diseño Interior</h5><div className="arq-spec-grid" style={{gridTemplateColumns:'1fr'}}>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>🧠 Auto-Crítica de Eficiencia Espacial</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>🖼️ Keyframe Render 100% Visual Cero Texto</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📐 Wireframe SVG Vectorial Escalado</span>
              </div></div>
            </>) : mode === 'cadMob' ? (<>
              {/* CAD MUEBLES SPECS */}
              <div className="arq-spec-section"><h5><Ruler style={{width:12,height:12}}/> 🗜️ Ingeniería SolidWorks/CNC</h5><div className="arq-spec-grid">
                <span>Tol. Mecanizado: ±0.1mm</span>
                <span>Shadow Gaps: 3.0mm</span>
                <span>Sistema ENS: Minifix 15mm</span>
                <span>Perno: Blum M6x34mm</span>
                <span>Espigas Haya: Ø8x30mm</span>
                <span>Fresado Nesting: Broca 8mm</span>
              </div></div>
              <div className="arq-spec-section"><h5><Box style={{width:12,height:12}}/> ⚙️ Cinemática Superior</h5><div className="arq-spec-grid">
                <span>Pistón Elevador: 800N/1200N</span>
                <span>Guías Ext. Total: ≤150kg</span>
                <span>Compás Abatible: Blum Aventos HF</span>
                <span>Bisagras: SOSS Invisibles 180º</span>
                <span>Bisagras: Blum CLIP Top 110º</span>
                <span>Rodamiento Bolas: 608ZZ</span>
              </div></div>
              <div className="arq-spec-section"><h5><Layers style={{width:12,height:12}}/> 📋 Macros CNC & CAD</h5><div className="arq-spec-grid" style={{gridTemplateColumns:'1fr'}}>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📐 E1: Cut Sheets DXF / Opt. Tableros</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>🗜️ E2: Despiece Explosivo (BOM Parimétrico)</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📘 E3: Manual Montaje CAD (IKEA-style)</span>
              </div></div>
              <div className="arq-spec-section"><h5><Palette style={{width:12,height:12}}/> 📏 Materiales Base Taller</h5><div className="arq-spec-grid">
                <span>Contrachapado Abedul Fenólico 18mm</span>
                <span>MDF Hidrófugo 19mm (Base Laca)</span>
                <span>Tubos Acero Q235 40x40x2mm (TIG welded)</span>
                <span>Cantos ABS/PVC 1mm prensados PUR</span>
              </div></div>
            </>) : (<>
              {/* CAD MODE SPECS */}
              <div className="arq-spec-section"><h5><Ruler style={{width:12,height:12}}/> 🏗️ Ingeniería Estructural (ISO 668)</h5><div className="arq-spec-grid">
                <span>Yield Strength: ≥345 MPa (SPA-H Corten)</span>
                <span>Tensile Max: 480 MPa</span>
                <span>Floor Load Cap: 7.2 kN/m²</span>
                <span>Roof Snow Load: 2.5 kN/m²</span>
                <span>Ext: 12192×2438×2896mm</span>
                <span>Int Libre: 12032×2352×2698mm</span>
              </div></div>
              <div className="arq-spec-section"><h5><Box style={{width:12,height:12}}/> 🔩 Refuerzos / Soldadura AWS D1.1</h5><div className="arq-spec-grid">
                <span>Marcos Vano: RHS 100x50x3mm</span>
                <span>Soldadura: Cordón Continuo MAG 6mm</span>
                <span>Aislamiento: XPS 40mm / SPF 50mm CC</span>
                <span>Barrera Vapor: Membrana Inteligente (0.5 ACH)</span>
                <span>MEP Fluidos: Tubería PEX-a 16mm/20mm</span>
                <span>Clima: Split A+++ / MVHR Recuperador</span>
              </div></div>
              <div className="arq-spec-section"><h5><Layers style={{width:12,height:12}}/> 📋 Entregables CAD</h5><div className="arq-spec-grid" style={{gridTemplateColumns:'1fr'}}>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📐 E1: Ficha Producción IKEA (por contenedor)</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>🏗️ E2: Plan Montaje LEGO (en situ)</span>
                <span style={{background:'rgba(212,167,106,0.1)',padding:'4px 8px',borderRadius:4}}>📊 E3: Informe Viabilidad + CTE Madrid</span>
              </div></div>
              <div className="arq-spec-section"><h5><Box style={{width:12,height:12}}/> 🔧 IKEA Standard Kit</h5><div className="arq-spec-grid">
                <span>Lana roca 80mm pared</span>
                <span>Lana roca 100mm techo</span>
                <span>Barrera vapor PE 200μm</span>
                <span>Pladur FOC 15mm EI-60</span>
                <span>XPS 40mm + AC4 suelo</span>
                <span>Tirafondos M8×50 galv.</span>
                <span>PL TN 3.5×25mm c/25cm</span>
                <span>Multicapa PEX/AL/PEX</span>
              </div></div>
              <div className="arq-spec-section"><h5><Palette style={{width:12,height:12}}/> 📏 Normativa</h5><div className="arq-spec-grid">
                <span>Eurocode 3</span>
                <span>ISO 2553 (Soldadura)</span>
                <span>CTE DB-HE (U≤0.41)</span>
                <span>CTE DB-SI (EI-60)</span>
                <span>CTE DB-HR (≥45 dBA)</span>
                <span>REBT (Cuadro 40A)</span>
              </div></div>
            </>)}
          </>}

          {/* DESIGNS TAB */}
          {rightTab === 'designs' && (
            <div className="arq-designs-list">
              {designs.length === 0 && <p style={{ color: 'var(--text-dim)', fontSize: '0.7rem', textAlign: 'center', padding: '2rem 0' }}>Sin diseños guardados. Usa 💾 en las respuestas del chat para guardar.</p>}
              {designs.filter(d => (mode === 'mob' || mode === 'cadMob') ? (d.selId === sel?.id || (sel?.id === 'general-mob' && (!d.selId || d.selId === 'new-mob'))) : d.selId === sel?.id).map(d => {
                const mdImgMatch = d.content.match(/!\[.*?\]\((.*?)\)/);
                let dImg = mdImgMatch ? mdImgMatch[1] : null;
                if (!dImg) {
                  const htmlImgMatch = d.content.match(/<img[^>]+src=["']([^"']+)["']/i);
                  if (htmlImgMatch) dImg = htmlImgMatch[1];
                }

                return (
                <div key={d.id} className="arq-design-card" draggable onDragStart={e => {
                  e.dataTransfer.setData('source-design-id', d.id);
                  e.dataTransfer.effectAllowed = 'copyMove';
                }} onClick={() => setViewDesign(viewDesign?.id === d.id ? null : d)} title="Puedes arrastrar este diseño a la galería de arriba para usar su imagen como portada.">
                  <div className="arq-design-card-header" style={{ alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, overflow: 'hidden' }}>
                      {dImg ? (
                        <img src={dImg} alt="thumb" style={{ width: 24, height: 24, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }} />
                      ) : (
                        <span style={{ fontSize: 14 }}>{d.mode === 'mob' ? '🪑' : '🏠'}</span>
                      )}
                      <span className="arq-design-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                    </div>
                    <div className="arq-design-actions">
                      {dImg && (
                        <button className="arq-tool-btn" onClick={e => {
                          e.stopPropagation();
                          fetch(dImg).then(res => res.blob()).then(blob => {
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${d.name.replace(/\\s+/g, '_')}.png`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }).catch(() => window.open(dImg, '_blank'));
                        }} title="Descargar Imagen Original"><Image style={{width:11,height:11}} /></button>
                      )}
                      <button className="arq-tool-btn" onClick={e => { e.stopPropagation(); copyText(d.content); }} title="Copiar"><Copy style={{width:11,height:11}} /></button>
                      <button className="arq-tool-btn" onClick={e => { e.stopPropagation(); window.open(`${API}/api/design-studio/export/${d.id}`); }} title="Exportar MD"><Download style={{width:11,height:11}} /></button>
                      <button className="arq-tool-btn" onClick={e => { e.stopPropagation(); setInput(d.content.substring(0, 500)); }} title="Reusar en chat"><Edit3 style={{width:11,height:11}} /></button>
                      <button className="arq-tool-btn" onClick={e => { e.stopPropagation(); deleteDesign(d.id); }} title="Eliminar" style={{color:'#ef4444'}}><Trash2 style={{width:11,height:11}} /></button>
                    </div>
                  </div>
                  <div className="arq-design-meta" style={{ marginTop: '0.4rem' }}>
                    <span>{d.model}</span>
                    <span>{new Date(d.created).toLocaleDateString()}</span>
                  </div>
                  {viewDesign?.id === d.id && (
                    <div className="arq-design-content parsed-markdown" dangerouslySetInnerHTML={parseMd(d.content.substring(0, 1500))} />
                  )}
                </div>
              );
              })}
            </div>
          )}

          {/* REFERENCES TAB */}
          {rightTab === 'refs' && (
            <div className="arq-refs-list">
              <div className="arq-ref-toolbar">
                <span className="arq-ref-toolbar-title">Referencias</span>
                <div className="arq-ref-toolbar-actions">
                  <button onClick={() => fileInputRef.current?.click()} title="Subir Archivos (Imágenes, PDF, MD...)"><Upload size={14} /> Archivos</button>
                  <button onClick={() => { const link = prompt('Introduce la URL:'); uploadUrlRef(link); }} title="Añadir Enlace"><Link size={14} /> Link</button>
                  <button onClick={() => createItem('file')} title="Nuevo Documento de Texto"><FilePlus size={14} /> Texto</button>
                  <div className="arq-ref-divider" />
                  <button onClick={() => createItem('folder')} title="Nueva Carpeta"><FolderPlus size={14} /></button>
                </div>
              </div>

              <div className="arq-ref-filter-bar">
                <div className="arq-ref-pills">
                  <span className="arq-pill-label">📓 Libros:</span>
                  <a href="https://notebooklm.google.com/notebook/2e8cc328-1e2b-44c3-a64e-d73659e22e74?authuser=1" target="_blank" rel="noreferrer" className="arq-pill">Catálogo</a>
                  <a href="https://notebooklm.google.com/notebook/17bfbc84-cda0-4481-b3ae-923bb1f56af2?authuser=1" target="_blank" rel="noreferrer" className="arq-pill">Diseño</a>
                </div>
                <button className="arq-ref-grid-btn" onClick={() => setRefCols(c => c === 3 ? 2 : c === 2 ? 1 : 3)} title="Cambiar tamaño de miniaturas">
                   <Grid size={14} /> Grid {refCols}
                </button>
              </div>

              {Object.keys(refs).length === 0 && <div className="arq-empty-state">Sin referencias. Arrastra archivos aquí.</div>}
              
              <div className={`arq-refs-dnd-zone ${dragOver ? 'drag-over' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}>
                
                <input ref={fileInputRef} type="file" multiple accept="image/*,.md,.pdf,.txt,.json,.csv" hidden onChange={e => { if (e.target.files.length) uploadRefs(e.target.files); e.target.value = ''; }} />

                {dragOver && <div className="arq-drag-overlay">Suelte archivos aquí...</div>}

                {Object.entries(refs).map(([cat, files]) => {
                  const imgExts = ['png','jpg','jpeg','webp','avif','svg','gif'];
                  const imgs = files.filter(f => imgExts.includes(f.type));
                  const docs = files.filter(f => !imgExts.includes(f.type));
                  const url = (f) => f.url?.startsWith('http') ? f.url : `${API}${f.url}`;
                  const icon = (t) => t === 'md' ? <FileText size={14}/> : t === 'pdf' ? '📄' : t === 'json' ? '🔧' : '📎';
                  return (
                    <div key={cat} className="arq-ref-category">
                      <div className="arq-ref-cat-header" onClick={() => setRefsOpen(p => ({ ...p, [cat]: p[cat] === false ? true : false }))}>
                        <FolderOpen size={14} className="folder-icon" />
                        <span className="cat-name">{cat}</span>
                        <span className="arq-badge">{files.length}</span>
                        <ChevronDown size={14} className={`cat-chevron ${refsOpen[cat] !== false ? 'open' : ''}`} />
                      </div>
                      {refsOpen[cat] !== false && (
                        <div className="arq-ref-cat-content">
                          {imgs.length > 0 && (
                            <div className="arq-ref-grid" style={{ gridTemplateColumns: `repeat(${refCols}, 1fr)` }}>
                              {imgs.map((f, i) => (
                                <div key={i} className="arq-ref-thumb" onClick={() => useRefInChat(f.name, cat, url(f))} title={`Adjuntar "${f.name}" al chat`}>
                                  <img src={url(f)} alt={f.name} loading="lazy" />
                                  <div className="arq-ref-actions">
                                    <div className="ref-btn-row">
                                      <button onClick={e => { e.stopPropagation(); analyzeRef(f.name, cat, url(f)); }} title="Analizar con IA">✨ IA</button>
                                      <button onClick={e => { e.stopPropagation(); setLightbox(url(f)); }} title="Ampliar">🔎 Ampliar</button>
                                      <button onClick={e => { e.stopPropagation(); deleteRefFile(f.name, cat); }} title="Eliminar Imagen" style={{ color: '#ef4444' }}>🗑️</button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {docs.length > 0 && (
                            <div className="arq-ref-docs-list">
                              {docs.map((f, i) => (
                                <div key={`d-${i}`} className="arq-doc-row" onClick={() => f.type === 'md' ? loadDoc(f.url, f.name) : window.open(url(f), '_blank')}>
                                  <span className="doc-icon">{icon(f.type)}</span>
                                  <span className="doc-name">{f.name}</span>
                                  <div className="doc-actions">
                                    {f.type === 'md' && <button onClick={e => { e.stopPropagation(); loadDoc(f.url, f.name); }} title="Ver Documento"><Eye size={12}/></button>}
                                    <button onClick={e => { e.stopPropagation(); setInput(`Usa "${f.name}" como contexto: `); }} title="Mandar al Chat"><Send size={12}/></button>
                                    <a href={url(f)} download={f.name} onClick={e => e.stopPropagation()} title="Descargar"><Download size={12}/></a>
                                    <button onClick={e => { e.stopPropagation(); deleteRefFile(f.name, cat); }} title="Eliminar Archivo" style={{ color: '#ef4444' }}><Trash2 size={12}/></button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* MD Viewer */}
              {viewDoc && (
                <div className="arq-doc-viewer">
                  <div className="arq-doc-header">
                    <FileText style={{ width: 14, height: 14, color: '#d4a76a' }} />
                    <span>{viewDoc}</span>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                      <button className="arq-tool-btn" onClick={() => copyText(docContent)} title="Copiar MD" style={{fontSize:'0.6rem'}}>📋</button>
                      <button className="arq-tool-btn" onClick={() => setInput(`Analiza "${viewDoc}":\n\n${docContent.substring(0, 3000)}`)} title="Enviar al chat" style={{fontSize:'0.6rem'}}>📌</button>
                      <button onClick={() => setViewDoc(null)} style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>✕</button>
                    </div>
                  </div>
                  
                  {docLinks.length > 0 && (
                    <div style={{ borderBottom: '1px solid #333', paddingBottom: 8, marginBottom: 8 }}>
                      <div style={{ fontSize: '0.6rem', color: '#d4a76a', marginBottom: 4 }}>🔗 Enlaces ({docLinks.length})</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
                        {docLinks.map((link, i) => (
                          <div key={i} style={{ background: 'rgba(212,167,106,0.06)', borderRadius: 4, padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <a href={link.url} target="_blank" rel="noreferrer" style={{ flex: 1, color: '#60a5fa', fontSize: '0.68rem', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{link.text} ↗</a>
                            <button className="arq-tool-btn" onClick={() => setPreviewLink(previewLink === link.url ? null : link.url)} title="Vista" style={{fontSize:'0.55rem', padding:'1px 4px', background: previewLink === link.url ? '#d4a76a' : '', color: previewLink === link.url ? '#1e2430' : ''}}>👁️</button>
                            <button className="arq-tool-btn" onClick={() => copyText(link.url)} title="Copiar" style={{fontSize:'0.55rem',padding:'1px 4px'}}>📋</button>
                            <button className="arq-tool-btn" onClick={() => setInput(`Referencia: ${link.url}`)} title="Chat" style={{fontSize:'0.55rem',padding:'1px 4px'}}>📌</button>
                          </div>
                        ))}
                      </div>
                      {previewLink && (
                        <a href={previewLink} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 8, border: '1px solid rgba(212,167,106,0.3)', borderRadius: 6, overflow: 'hidden', textDecoration: 'none', background: '#0f141e', transition: 'all 0.2s', cursor: 'pointer' }} onMouseOver={e => e.currentTarget.style.borderColor = '#d4a76a'} onMouseOut={e => e.currentTarget.style.borderColor = 'rgba(212,167,106,0.3)'} title="Abrir enlace en nueva pestaña">
                          <img src={`https://image.thum.io/get/width/600/crop/800/noanimate/${previewLink}`} alt="Link Preview" style={{ width: '100%', minHeight: 120, objectFit: 'cover', display: 'block', background: '#1e2430' }} onError={(e) => { e.currentTarget.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100" viewBox="0 0 100 100"><rect width="100%" height="100%" fill="%231e2430"/><text x="50%" y="50%" fill="%23d4a76a" font-family="sans-serif" font-size="6" text-anchor="middle" alignment-baseline="middle">🔗 Vista previa generándose...</text></svg>'; }} />
                          <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(212,167,106,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d4a76a' }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                            </div>
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                              <div style={{ color: '#e0d5c1', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>Abrir Enlace Externo</div>
                              <div style={{ color: 'var(--text-dim)', fontSize: '0.65rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{previewLink}</div>
                            </div>
                          </div>
                        </a>
                      )}
                    </div>
                  )}

                  <div className="arq-doc-content parsed-markdown" dangerouslySetInnerHTML={parseMd(docContent)} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ===== LIGHTBOX ===== */}
      {lightbox && (
        <div className="ref-preview-overlay" onClick={() => setLightbox(null)} style={{ zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'rgba(0,0,0,0.9)' }}>
          <div style={{ position: 'absolute', top: 20, right: 30, zIndex: 100000 }}>
             <button onClick={() => setLightbox(null)} style={{ background: 'rgba(20,20,20,0.8)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '50%', width: 44, height: 44, cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>✕</button>
          </div>
          <img src={lightbox} alt="Preview" style={{ maxWidth: '100%', maxHeight: '95vh', objectFit: 'contain', borderRadius: 4, boxShadow: '0 0 40px rgba(0,0,0,0.8)' }} onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
