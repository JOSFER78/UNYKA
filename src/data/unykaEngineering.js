export const UNYKA_ENGINEERING_SKILLS_MOB = `
<engineering_knowledge_base>
  <domain>Mobiliario Transformable CNC y Micro-Living</domain>
  <tolerances>
    <cnc_routing>±0.2mm tolerance for interlocking joints (Minifix/Dowels)</cnc_routing>
    <clearance_gaps>Reveal gaps (shadow gaps) must be exactly 3.0mm between moving panels.</clearance_gaps>
  </tolerances>
  <hardware_specs>
    <fasteners>Excéntricas Minifix 15mm (Hettich/Blum) con pernos M6x34mm. Espigas de haya de 8x30mm estriadas.</fasteners>
    <hinges>Bisagras ocultas de cazoleta 35mm (Blum CLIP top BLUMOTION), ángulo de apertura 110º a 155º. Bisagras invisibles de empotrar (tipo SOSS o Kubica) para puertas plegables coplanares.</hinges>
    <lifts>Sistemas abatibles tipo Blum Aventos HF (para frentes plegables bicolumnas) o HK-S (compases abatibles pequeños). Pistones de gas estabilizados (Fuerza recomendada: 800N para camas de 90cm, 1200N para camas dobles pesadas).</lifts>
    <slides>Guías telescópicas de extracción total bajo cajón (capacidad 40kg estándar, 150kg reforzadas para mesas extraíbles).</slides>
  </hardware_specs>
  <materials>
    <panels>Contrachapado de Abedul Fenólico 18mm (alta resistencia a tracción). MDF Hidrófugo 19mm para lacados. Cantos de PVC o ABS de 1mm pegados con cola PUR.</panels>
    <structural_chassis>Tubos de acero Q235 (20x40x2mm o 40x40x2mm) lacados al horno mate, unidos mediante soldadura TIG paramétrica.</structural_chassis>
  </materials>
  <kinematics>
    <principle>Sincronización de pivotes: Los tabiques móviles deben rotar sobre ejes de acero calibrado (Ø 10mm-20mm) apoyados en rodamientos a bolas encapsulados (ej. 608ZZ).</principle>
    <safety>Mecanismos de bloqueo de seguridad automáticos (pasadores electromecánicos o gatillos de muelle) en posiciones de extremo.</safety>
  </kinematics>
</engineering_knowledge_base>
`;

export const UNYKA_ENGINEERING_SKILLS_CAD = `
<engineering_knowledge_base>
  <domain>Ingeniería Estructural de Contenedores Marítimos High Cube (40' HC)</domain>
  <structural_codes>
    <standards>Eurocódigo 3 (Diseño de estructuras de acero). ISO 668:2020 (Contenedores de la serie 1). CTE Español (DB-SE-A).</standards>
    <corten_steel>Límite elástico mínimo (Yield strength): 345 MPa. Resistencia a tracción: 480 MPa. Acero corten grado SPA-H.</corten_steel>
  </structural_codes>
  <modifications_constraints>
    <cutouts>Large cutouts in corrugated walls (perfil trapezoidal de 2.0mm) MUST be reinforced with RHS (Rectangular Hollow Section) steel frames (e.g., 100x50x3mm or 100x100x4mm) completely continuously welded along the perimeter to restore shear strength and structural integrity.</cutouts>
    <payload>Roof snow load capacity: 2.5 kN/m². Floor load capacity: 7.2 kN/m² (original plywood 28mm over steel cross-members C-channel 4.5mm thick). Never cut the bottom side rails.</payload>
  </modifications_constraints>
  <insulation_system>
    <thermal>Dew point control is critical. Extruded Polystyrene (XPS) 40/50mm or Spray Polyurethane Foam (SPF) closed-cell 50mm directly against corrugation to prevent condensation. Voids filled with Rockwool (Lana de roca 40mm) between steel studs.</thermal>
    <vapor_barrier>Intelligent vapor retarder membrane continuous over the warm side of insulation before gypsum boards.</vapor_barrier>
  </insulation_system>
  <hvac_plumbing>
    <hvac>Ductless Mini-split Heat Pumps (A+++) are mandatory for thermal efficiency. Mechanical Ventilation with Heat Recovery (MVHR) is necessary to ensure air exchange rates (0.5 ACH) due to the airtight envelope.</hvac>
    <plumbing>All piping must run inside the insulated envelope to prevent freezing. Use PEX-a piping systems (16mm, 20mm) with expansion rings.</plumbing>
  </hvac_plumbing>
</engineering_knowledge_base>
`;
