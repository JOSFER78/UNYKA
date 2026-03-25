"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Home, BedDouble, Bath, CookingPot, Maximize, Eye,
  ChevronLeft, ChevronRight, Check, Info, Euro,
  Leaf, Sun, Mountain, Accessibility, Building2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Dimensiones reales del contenedor 40' High Cube
const CONTAINER_DIMS = {
  length: 12.19, // metros
  width: 2.44,   // metros
  height: 2.89,  // metros (High Cube)
  grossArea: 29.7, // m² brutos
  usableArea: 27,  // m² útiles (descontando paredes)
};

// Tipos de tejado disponibles
const ROOF_TYPES = {
  flat: { name: "Plano", icon: Building2, price: 0 },
  inclined: { name: "Inclinado", icon: Mountain, price: 1200 },
  green: { name: "Techo Verde", icon: Leaf, price: 2500 },
  solar: { name: "Solar/Terraza", icon: Sun, price: 3500 },
  accessible: { name: "Accesible", icon: Accessibility, price: 800 },
};

interface Room {
  name: string;
  area: number;
  features: string[];
}

interface CatalogModel {
  id: string;
  name: string;
  tagline: string;
  description: string;
  roofType: keyof typeof ROOF_TYPES;
  layout: string;
  basePrice: number;
  rooms: Record<string, Room>;
  totalUsableArea: number;
  features: string[];
  ideal: string;
  floorplan: string;
  interior: string;
  color: string;
  balconyArea?: number;
}

// 6 Modelos del catálogo One Terra
const CATALOG_MODELS: CatalogModel[] = [
  {
    id: "loft-solaris",
    name: "One Terra Loft Solaris",
    tagline: "Luz y amplitud",
    description: "Espacio diáfano diseñado para maximizar la luz natural. Ideal para creativos y nómadas digitales.",
    roofType: "solar" as const,
    layout: "Loft Abierto",
    basePrice: 12500,
    rooms: {
      bedroom: { name: "Zona Noche (Loft)", area: 8, features: ["Cama elevada", "Escalera de almacenaje"] },
      bathroom: { name: "Baño Completo", area: 3, features: ["Ducha", "Lavabo", "WC"] },
      kitchen: { name: "Cocina Americana", area: 4, features: ["Encimera 2 fuegos", "Fregadero", "Nevera bajo encimera"] },
      living: { name: "Salón Diáfano", area: 12, features: ["Sofá cama", "Mesa plegable", "Ventanal panorámico"] },
    },
    totalUsableArea: 27,
    features: ["Ventanal 3m", "Techo terraza solar", "Altillo sleeping"],
    ideal: "Solteros, parejas, estudios creativos",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-loft-solaris.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/loft-solaris-interior.png",
    color: "#F59E0B", // Amber
  },
  {
    id: "harmony-verde",
    name: "One Terra Harmony Verde",
    tagline: "Eco-living premium",
    description: "Diseño ecológico con techo jardín. Perfecto para amantes de la naturaleza y la sostenibilidad.",
    roofType: "green" as const,
    layout: "1 Habitación",
    basePrice: 14500,
    rooms: {
      bedroom: { name: "Dormitorio Principal", area: 7, features: ["Cama 150cm", "Armario empotrado", "Ventana a jardín"] },
      bathroom: { name: "Baño Eco", area: 3.5, features: ["Ducha lluvia", "WC bajo consumo", "Mueble bamboo"] },
      kitchen: { name: "Cocina Verde", area: 4.5, features: ["Electrodomésticos A++", "Encimera eco", "Comedor 2 plazas"] },
      living: { name: "Salón Acogedor", area: 12, features: ["Sofá 2 plazas", "Mesa centro", "Ventana practicable"] },
    },
    totalUsableArea: 27,
    features: ["Techo jardín 30m²", "Sistema recogida agua", "Aislamiento premium"],
    ideal: "Parejas eco-conscientes, turismo rural",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-harmony-verde.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/harmony-verde-interior.png",
    color: "#22C55E", // Green
  },
  {
    id: "family-compact",
    name: "One Terra Family Compact",
    tagline: "Eficiencia familiar",
    description: "Optimizado para familias pequeñas. Dos mini habitaciones con soluciones inteligentes de almacenaje.",
    roofType: "inclined" as const,
    layout: "2 Mini Habitaciones",
    basePrice: 15900,
    rooms: {
      bedroom: { name: "2 Mini Dormitorios", area: 5, features: ["Litera plegable", "Escritorio abatible", "Armario alto"] },
      bathroom: { name: "Baño Familiar", area: 3, features: ["Ducha cabina", "Lavabo doble altura", "WC suspendido"] },
      kitchen: { name: "Cocina Compacta", area: 3.5, features: ["Hornilla 3 fuegos", "Horno microondas", "Nevera estándar"] },
      living: { name: "Zona Común", area: 10.5, features: ["Mesa extensible 4-6", "Sofá cama", "TV con almacenaje"] },
    },
    totalUsableArea: 27,
    features: ["Cubierta inclinada", "2 literas plegables", "Almacenaje vertical"],
    ideal: "Familias con 1-2 hijos, housing temporal",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-family-compact.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/family-compact-interior.png",
    color: "#3B82F6", // Blue
  },
  {
    id: "studio-panorama",
    name: "One Terra Studio Panorama",
    tagline: "Vistas sin límites",
    description: "Fachada completamente acristalada para los que buscan conexión total con el entorno.",
    roofType: "flat" as const,
    layout: "Estudio Creativo",
    basePrice: 13900,
    rooms: {
      bedroom: { name: "Zona Descanso", area: 6, features: ["Cama abatible mural", "Cortinas blackout", "Rincón lectura"] },
      bathroom: { name: "Baño Diseño", area: 3, features: ["Mampara fija", "Grifo termostático", "Espejo iluminado"] },
      kitchen: { name: "Cocina Integrada", area: 4, features: ["Inducción 2 fuegos", "Campana oculta", "Menaje visible"] },
      living: { name: "Espacio Panorámica", area: 14, features: ["Fachada acristalada 6m", "Sofá modular", "Escritorio frente ventana"] },
    },
    totalUsableArea: 27,
    features: ["Fachada acristalada 6m", "Suelo radiante", "Domótica básica"],
    ideal: "Artistas, trabajadores remotos, emplazamientos paisajísticos",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-studio-panorama.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/studio-panorama-interior.png",
    color: "#8B5CF6", // Purple
  },
  {
    id: "duo-balcon",
    name: "One Terra Duo Balcón",
    tagline: "Espacio exterior incluido",
    description: "Con balcón privado de 4m². La opción premium para quienes valoran el aire libre.",
    roofType: "flat" as const,
    layout: "1 Habitación Premium",
    basePrice: 16500,
    rooms: {
      bedroom: { name: "Suite con Balcón", area: 8, features: ["Cama 160cm", "Acceso balcón", "Vestidor"] },
      bathroom: { name: "Baño Suite", area: 3.5, features: ["Bañera pequeña", "Ducha mano", "Bidet"] },
      kitchen: { name: "Cocina Isla", area: 5, features: ["Isla con taburetes", "Campana decorativa", "Horno estándar"] },
      living: { name: "Salón con Terraza", area: 10.5, features: ["Sofá 3 plazas", "Mesa comedor", "Puerta corredera"] },
    },
    totalUsableArea: 27,
    balconyArea: 4,
    features: ["Balcón 4m²", "Puerta corredera 2 hojas", "Persianas motorizadas"],
    ideal: "Parejas premium, segunda residencia",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-duo-balcon.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/duo-balcon-interior.png",
    color: "#EC4899", // Pink
  },
  {
    id: "adapt-access",
    name: "One Terra Adapt Access",
    tagline: "Diseño para todos",
    description: "Diseño universal accesible. Sin barreras, con espacios adaptados para silla de ruedas.",
    roofType: "accessible" as const,
    layout: "Accesible PMR",
    basePrice: 14900,
    rooms: {
      bedroom: { name: "Dormitorio Accesible", area: 9, features: ["Giro 150cm silla", "Cama altura regulable", "Armario puertas correderas"] },
      bathroom: { name: "Baño PMR", area: 4, features: ["Inodoro elevado", "Barras apoyo", "Ducha a ras suelo", "Giro 150cm"] },
      kitchen: { name: "Cocina Adaptada", area: 4, features: ["Encimera rebajada 80cm", "Fregadero accesible", "Mandos frontales"] },
      living: { name: "Salón Amplio", area: 10, features: ["Paso libre 120cm", "Sofá elevado", "Mesa ajustable altura"] },
    },
    totalUsableArea: 27,
    features: ["Puertas 100cm", "Umbral rebajado", "Giro completo 150cm", "Rampas incluidas"],
    ideal: "Personas con movilidad reducida, residencias asistidas",
    floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-adapt-access.png",
    interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
    color: "#14B8A6", // Teal
  },
];

// Animaciones
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4 } }
};

export default function CatalogSection() {
  const [selectedModel, setSelectedModel] = useState<CatalogModel>(CATALOG_MODELS[0]);
  const [viewMode, setViewMode] = useState<"floorplan" | "interior">("floorplan");
  const [showDetails, setShowDetails] = useState(true);

  const currentIndex = CATALOG_MODELS.findIndex(m => m.id === selectedModel.id);
  
  const goToPrevious = () => {
    const newIndex = currentIndex === 0 ? CATALOG_MODELS.length - 1 : currentIndex - 1;
    setSelectedModel(CATALOG_MODELS[newIndex]);
  };

  const goToNext = () => {
    const newIndex = currentIndex === CATALOG_MODELS.length - 1 ? 0 : currentIndex + 1;
    setSelectedModel(CATALOG_MODELS[newIndex]);
  };

  const totalPrice = selectedModel.basePrice + (ROOF_TYPES[selectedModel.roofType]?.price || 0);

  return (
    <section id="catalog" className="py-16 bg-gradient-to-b from-slate-100 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge variant="outline" className="px-4 py-2 text-emerald-600 border-emerald-500/30 bg-emerald-50 mb-4">
            <Home className="w-4 h-4 mr-2" />
            Catálogo One Terra 2025
          </Badge>
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            6 Modelos · 6 Personalidades
          </h2>
          <p className="text-slate-600 text-lg max-w-2xl mx-auto">
            Contenedor 40' High Cube: {CONTAINER_DIMS.length}m × {CONTAINER_DIMS.width}m = {CONTAINER_DIMS.usableArea}m² útiles
          </p>
        </div>

        {/* Model Selector */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {CATALOG_MODELS.map((model) => (
            <button
              key={model.id}
              onClick={() => setSelectedModel(model)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                selectedModel.id === model.id
                  ? "text-white shadow-lg"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
              style={{
                backgroundColor: selectedModel.id === model.id ? model.color : undefined,
              }}
            >
              {model.name.replace("One Terra ", "")}
            </button>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Image Viewer */}
          <motion.div
            key={selectedModel.id}
            initial="hidden"
            animate="visible"
            variants={scaleIn}
            className="space-y-4"
          >
            {/* View Toggle */}
            <div className="flex items-center justify-between">
              <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "floorplan" | "interior")}>
                <TabsList className="bg-slate-200">
                  <TabsTrigger value="floorplan" className="data-[state=active]:bg-white">
                    <Maximize className="w-4 h-4 mr-2" />
                    Planta 2D
                  </TabsTrigger>
                  <TabsTrigger value="interior" className="data-[state=active]:bg-white">
                    <Eye className="w-4 h-4 mr-2" />
                    Interior 3D
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Navigation */}
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={goToPrevious}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-slate-500">{currentIndex + 1} / {CATALOG_MODELS.length}</span>
                <Button variant="outline" size="icon" onClick={goToNext}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Image */}
            <Card className="overflow-hidden border-2" style={{ borderColor: selectedModel.color }}>
              <div className="relative h-80 lg:h-96 bg-slate-50">
                <img
                  src={viewMode === "floorplan" ? selectedModel.floorplan : selectedModel.interior}
                  alt={selectedModel.name}
                  className="absolute inset-0 w-full h-full object-contain"
                />
                {/* Badge */}
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <Badge 
                    className="text-white"
                    style={{ backgroundColor: selectedModel.color }}
                  >
                    {selectedModel.layout}
                  </Badge>
                  <Badge variant="outline" className="bg-white/90">
                    {ROOF_TYPES[selectedModel.roofType].name}
                  </Badge>
                </div>
              </div>
            </Card>

            {/* Dimensions Bar */}
            <div className="flex items-center justify-between bg-slate-100 rounded-lg p-4">
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-slate-500">Dimensiones:</span>
                  <span className="font-medium ml-1">{CONTAINER_DIMS.length}m × {CONTAINER_DIMS.width}m</span>
                </div>
                <div>
                  <span className="text-slate-500">Altura:</span>
                  <span className="font-medium ml-1">{CONTAINER_DIMS.height}m (HC)</span>
                </div>
                <div>
                  <span className="text-slate-500">Superficie:</span>
                  <span className="font-medium ml-1">{selectedModel.totalUsableArea}m² útiles</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Details */}
          <motion.div
            key={selectedModel.id + "-details"}
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="space-y-6"
          >
            {/* Title */}
            <div>
              <h3 
                className="text-3xl font-bold mb-2"
                style={{ color: selectedModel.color }}
              >
                {selectedModel.name}
              </h3>
              <p className="text-slate-600">{selectedModel.tagline}</p>
            </div>

            {/* Description */}
            <p className="text-slate-700">{selectedModel.description}</p>

            {/* Rooms Breakdown */}
            <Card className="bg-slate-50 border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Home className="w-5 h-5" style={{ color: selectedModel.color }} />
                  Distribución de Espacios
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(Object.entries(selectedModel.rooms) as [string, Room][]).map(([key, room]) => (
                  <div key={key} className="flex items-start justify-between p-3 bg-white rounded-lg border border-slate-200">
                    <div className="flex items-start gap-3">
                      <div 
                        className="p-2 rounded-lg text-white"
                        style={{ backgroundColor: selectedModel.color }}
                      >
                        {key === "bedroom" && <BedDouble className="w-4 h-4" />}
                        {key === "bathroom" && <Bath className="w-4 h-4" />}
                        {key === "kitchen" && <CookingPot className="w-4 h-4" />}
                        {key === "living" && <Home className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="font-medium">{room.name}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {room.features.map((f, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {f}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold" style={{ color: selectedModel.color }}>
                        {room.area}m²
                      </div>
                    </div>
                  </div>
                ))}
                
                {selectedModel.balconyArea && (
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-500 text-white">
                        <Sun className="w-4 h-4" />
                      </div>
                      <span className="font-medium">Balcón Privado</span>
                    </div>
                    <div className="text-xl font-bold text-emerald-600">
                      +{selectedModel.balconyArea}m²
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Features */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                Características Incluidas
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedModel.features.map((feature, i) => (
                  <Badge key={i} variant="secondary" className="bg-slate-100">
                    {feature}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Ideal For */}
            <div className="p-4 bg-slate-100 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
                <Info className="w-4 h-4" />
                Ideal para:
              </div>
              <div className="font-medium">{selectedModel.ideal}</div>
            </div>

            {/* Price */}
            <Card className="border-2" style={{ borderColor: selectedModel.color }}>
              <CardContent className="p-6">
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <div className="text-sm text-slate-500">Precio base</div>
                    <div className="text-3xl font-bold" style={{ color: selectedModel.color }}>
                      {selectedModel.basePrice.toLocaleString()}€
                    </div>
                  </div>
                  {ROOF_TYPES[selectedModel.roofType].price > 0 && (
                    <div className="text-right">
                      <div className="text-sm text-slate-500">+ Techo {ROOF_TYPES[selectedModel.roofType].name}</div>
                      <div className="text-lg font-medium text-slate-700">
                        +{ROOF_TYPES[selectedModel.roofType].price.toLocaleString()}€
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <div className="text-sm text-slate-500">
                    Total desde <span className="font-medium text-slate-900">{totalPrice.toLocaleString()}€</span>
                  </div>
                  <Button 
                    className="text-white"
                    style={{ backgroundColor: selectedModel.color }}
                  >
                    <Euro className="w-4 h-4 mr-2" />
                    Solicitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Roof Types Legend */}
        <div className="mt-12 p-6 bg-slate-50 rounded-xl">
          <h4 className="font-semibold mb-4 text-center">Tipos de Techo Disponibles</h4>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Object.entries(ROOF_TYPES).map(([key, roof]) => {
              const Icon = roof.icon;
              const isSelected = selectedModel.roofType === key;
              return (
                <div 
                  key={key}
                  className={`flex flex-col items-center p-3 rounded-lg border transition-all ${
                    isSelected ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white"
                  }`}
                >
                  <Icon className={`w-6 h-6 mb-2 ${isSelected ? "text-emerald-500" : "text-slate-400"}`} />
                  <span className="text-sm font-medium">{roof.name}</span>
                  <span className="text-xs text-slate-500">
                    {roof.price === 0 ? "Incluido" : `+${roof.price.toLocaleString()}€`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
