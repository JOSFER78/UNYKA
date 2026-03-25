"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Home, Boxes, Cog, Truck, Bot, Zap, Leaf, Shield, 
  ArrowRight, Check, Plus, Minus,
  Phone, Mail, MapPin, Menu, X, Play, Pause, RotateCcw,
  Factory, Container, Hammer, Wrench, Cable,
  Package, Settings, Users, Clock, Euro, Ruler, BedDouble, Bath, CookingPot,
  ChevronLeft, ChevronRight, Building, Layers, Send, Loader2, User, Megaphone, Palette
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import AuthModal from "@/components/auth-modal";
import { UserDashboard } from "@/components/user-dashboard";
import { Toaster, toast } from "sonner";

// Dimensiones reales del contenedor 40' High Cube
const CONTAINER_DIMS = {
  length: 12.19,
  width: 2.44,
  height: 2.89,
  grossArea: 29.7,
  usableArea: 27,
};

// Tipos de tejado
const ROOF_TYPES: Record<string, { name: string; price: number; description: string }> = {
  flat: { name: "Plano", price: 0, description: "Techo estándar plano" },
  inclined: { name: "Inclinado", price: 1200, description: "Tejado a dos aguas" },
  green: { name: "Techo Verde", price: 2500, description: "Jardín en la cubierta" },
  solar: { name: "Solar/Terraza", price: 3500, description: "Placas solares + terraza" },
  accessible: { name: "Accesible", price: 800, description: "Terraza transitable" },
  flat_extended: { name: "Plano Extendido", price: 1500, description: "Voladizo lateral" },
};

// Estilos de interior
const INTERIOR_STYLES: Record<string, { name: string; price: number }> = {
  nordic: { name: "Nórdico", price: 0 },
  industrial: { name: "Industrial", price: 800 },
  mediterranean: { name: "Mediterráneo", price: 1200 },
  minimalist: { name: "Minimalista", price: 500 },
  rustic: { name: "Rústico", price: 1500 },
  luxury: { name: "Premium/Luxury", price: 3000 },
};

// ============================================
// CATÁLOGO COMPLETO UNYKA - 6 MODELOS PRINCIPALES
// ============================================

interface Room {
  name: string;
  area: number;
  features: string[];
}

interface ModelVariant {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  roofType: string;
  layout: string;
  basePrice: number;
  rooms: Record<string, Room>;
  extraArea?: number;
  features: string[];
  ideal: string;
  floorplan: string;
  interior: string;
  exterior: string;
  color: string;
}

interface MainModel {
  id: string;
  name: string;
  subtitle: string;
  containers: number;
  floors: number;
  totalSqm: number;
  priceRange: [number, number];
  description: string;
  variants: ModelVariant[];
  mainImage: string;
  color: string;
}

// ============================================
// ONE TERRA - 1 Contenedor (27m²)
// ============================================
const ONE_TERRA_MODEL: MainModel = {
  id: "one-terra",
  name: "UNYKA One Terra",
  subtitle: "Espacio compacto, vida completa",
  containers: 1,
  floors: 1,
  totalSqm: 27,
  priceRange: [12500, 18900],
  description: "Un solo contenedor 40' HC con distribución inteligente para singles, parejas o uso temporal.",
  color: "#10B981",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
  variants: [
    {
      id: "loft-solaris",
      name: "Loft Solaris",
      subtitle: "Luz y amplitud",
      description: "Espacio diáfano diseñado para maximizar la luz natural. Ideal para creativos y nómadas digitales.",
      roofType: "solar",
      layout: "Loft Abierto",
      basePrice: 12500,
      rooms: {
        sleeping: { name: "Zona Noche (Altillo)", area: 6, features: ["Cama 135cm", "Escalera integrada", "Altura 1.2m"] },
        bathroom: { name: "Baño Completo", area: 3.5, features: ["Ducha 80x80", "Lavabo", "WC", "Ventilación"] },
        kitchen: { name: "Cocina Americana", area: 4, features: ["Encimera 2 fuegos", "Fregadero", "Nevera bajo"] },
        living: { name: "Salón Principal", area: 13.5, features: ["Ventanal 3m", "Sofá cama", "Mesa plegable"] },
      },
      features: ["Ventanal 3m", "Techo terraza solar", "Altillo sleeping", "Altura libre 2.7m"],
      ideal: "Solteros, parejas, nómadas digitales, estudio creativo",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-loft-solaris.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/loft-solaris-interior.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#F59E0B",
    },
    {
      id: "harmony-verde",
      name: "Harmony Verde",
      subtitle: "Eco-living premium",
      description: "Diseño ecológico con techo jardín. Perfecto para amantes de la naturaleza y turismo rural.",
      roofType: "green",
      layout: "1 Habitación",
      basePrice: 14500,
      rooms: {
        bedroom: { name: "Dormitorio Principal", area: 7, features: ["Cama 150cm", "Armario empotrado", "Ventana exterior"] },
        bathroom: { name: "Baño Eco", area: 3.5, features: ["Ducha lluvia", "Grifería ecológica", "Bamboo finishes"] },
        kitchen: { name: "Cocina Verde", area: 4.5, features: ["Electrodomésticos A++", "Comedor 2 plazas", "Encimera piedra"] },
        living: { name: "Salón", area: 12, features: ["Sofá 2 plazas", "Ventana jardinera", "Estantería"] },
      },
      features: ["Techo jardín 27m²", "Sistema agua lluvia", "Aislamiento premium 10cm", "Ventanas triple cristal"],
      ideal: "Parejas eco-conscientes, turismo rural, glamping premium",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-harmony-verde.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/harmony-verde-interior.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#22C55E",
    },
    {
      id: "family-compact",
      name: "Family Compact",
      subtitle: "Eficiencia familiar",
      description: "Optimizado para familias pequeñas con dos mini habitaciones y espacios multifunción.",
      roofType: "inclined",
      layout: "2 Mini Habitaciones",
      basePrice: 15900,
      rooms: {
        bedroom1: { name: "Dormitorio Principal", area: 5, features: ["Cama 135cm", "Armario", "Ventana"] },
        bedroom2: { name: "Dormitorio Secundario", area: 4, features: ["Litera plegable", "Escritorio", "Ventana"] },
        bathroom: { name: "Baño Familiar", area: 3, features: ["Ducha cabina", "Lavabo doble", "WC"] },
        kitchenLiving: { name: "Cocina + Salón", area: 15, features: ["Cocina 3 fuegos", "Mesa extensible", "Sofá"] },
      },
      features: ["Cubierta inclinada con buhardilla", "Literas plegables", "Almacenaje vertical", "Mesa extensible"],
      ideal: "Familias 1-2 hijos, housing temporal, personal sanitario",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-family-compact.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/family-compact-interior.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#3B82F6",
    },
    {
      id: "studio-panorama",
      name: "Studio Panorama",
      subtitle: "Vistas sin límites",
      description: "Fachada acristalada de 6 metros para conexión total con el entorno.",
      roofType: "flat",
      layout: "Estudio Panorámico",
      basePrice: 13900,
      rooms: {
        sleeping: { name: "Zona Descanso", area: 6, features: ["Cama abatible pared", "Rincón lectura", "Cortinas blackout"] },
        bathroom: { name: "Baño Diseño", area: 3, features: ["Mampara fija", "Espejo LED", "Grifería moderna"] },
        kitchen: { name: "Cocina Integrada", area: 4, features: ["Inducción 2 fuegos", "Campana oculta", "Microondas"] },
        living: { name: "Espacio Panorámica", area: 14, features: ["Cristal 6m corrido", "Sofá modular L", "Suelo radiante"] },
      },
      features: ["Fachada cristal 6m", "Suelo radiante", "Domótica básica", "Persianas motorizadas"],
      ideal: "Artistas, teletrabajadores, ubicaciones paisajísticas, segundas residencias",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-studio-panorama.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/studio-panorama-interior.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#8B5CF6",
    },
    {
      id: "duo-balcon",
      name: "Duo Balcón",
      subtitle: "Espacio exterior incluido",
      description: "Con balcón privado de 4m². Opción premium con conexión al aire libre.",
      roofType: "flat_extended",
      layout: "1 Habitación Premium",
      basePrice: 16500,
      rooms: {
        bedroom: { name: "Suite Balcón", area: 8, features: ["Cama 160cm", "Vestidor", "Acceso balcón"] },
        bathroom: { name: "Baño Suite", area: 3.5, features: ["Bañera 150cm", "Bidet", "Ventilación natural"] },
        kitchen: { name: "Cocina Isla", area: 5, features: ["Isla móvil", "Horno", "Lavavajillas compacto"] },
        living: { name: "Salón Terraza", area: 10.5, features: ["Sofá 3 plazas", "Puerta corredera", "Balcón 4m²"] },
      },
      extraArea: 4,
      features: ["Balcón 4m²", "Puerta corredera 2m", "Persianas motorizadas", "Suelo gres porcelánico"],
      ideal: "Parejas premium, segunda residencia, alquiler vacacional",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-duo-balcon.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/duo-balcon-interior.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#EC4899",
    },
    {
      id: "adapt-access",
      name: "Adapt Access",
      subtitle: "Diseño para todos",
      description: "Diseño universal accesible sin barreras para personas con movilidad reducida.",
      roofType: "accessible",
      layout: "Accesible PMR",
      basePrice: 14900,
      rooms: {
        bedroom: { name: "Dorm. Accesible", area: 9, features: ["Giro 150cm", "Cama regulable", "Altura cama 50cm"] },
        bathroom: { name: "Baño PMR", area: 4, features: ["Inodoro elevado", "Barras apoyo", "Ducha a ras", "Giro 150cm"] },
        kitchen: { name: "Cocina Adaptada", area: 4, features: ["Altura 80cm", "Mandos frontales", "Horno bajo"] },
        living: { name: "Salón Amplio", area: 10, features: ["Paso libre 120cm", "Mesa ajustable", "Sofá elevado"] },
      },
      features: ["Puertas 100cm", "Umbral rebajado", "Giro 150cm todas estancias", "Rampas incluidas", "Timbre visual"],
      ideal: "Personas movilidad reducida, residencias asistidas, mayores independientes",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/floorplan-adapt-access.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/one-terra.png",
      color: "#14B8A6",
    },
  ],
};

// ============================================
// TWO LINEA - 2 Contenedores en línea (54m²)
// ============================================
const TWO_LINEA_MODEL: MainModel = {
  id: "two-linea",
  name: "UNYKA Two Linea",
  subtitle: "Doble espacio, doble vida",
  containers: 2,
  floors: 1,
  totalSqm: 54,
  priceRange: [24900, 34900],
  description: "Dos contenedores en línea para una casa completa de una planta. Espacio amplio para familias.",
  color: "#06B6D4",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
  variants: [
    {
      id: "family-standard",
      name: "Family Standard",
      subtitle: "El hogar familiar",
      description: "Casa familiar completa con 2 habitaciones, baño amplio y cocina americana.",
      roofType: "flat",
      layout: "2 Habitaciones",
      basePrice: 24900,
      rooms: {
        master: { name: "Dormitorio Principal", area: 12, features: ["Cama 160cm", "Armario 3 puertas", "Escritorio"] },
        bedroom2: { name: "Segunda Habitación", area: 10, features: ["Cama 135cm", "Armario 2 puertas", "Escritorio"] },
        bathroom: { name: "Baño Completo", area: 5, features: ["Bañera 170cm", "Lavabo doble", "Bidet", "WC"] },
        kitchen: { name: "Cocina Americana", area: 8, features: ["4 fuegos", "Horno", "Lavavajillas", "Nevera grande"] },
        living: { name: "Salón Comedor", area: 19, features: ["Mesa 6 plazas", "Sofá 3p + chaise", "TV 55\""] },
      },
      features: ["Pasillo distribuidor", "Armario ropero", "Ventanas en todas habitaciones", "Puerta entrada 90cm"],
      ideal: "Familias 2-3 miembros, primera vivienda, housing social",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      color: "#06B6D4",
    },
    {
      id: "couple-premium",
      name: "Couple Premium",
      subtitle: "Espacio para dos",
      description: "Diseño de lujo para parejas con suite principal y zonas amplias.",
      roofType: "solar",
      layout: "Suite Premium",
      basePrice: 28900,
      rooms: {
        master: { name: "Suite Principal", area: 16, features: ["Cama 180cm", "Vestidor 4m²", "Balcón privado"] },
        bathroom: { name: "Baño Spa", area: 6, features: ["Bañera hidromasaje", "Ducha lluvia", "Doble lavabo", "Bidet"] },
        kitchen: { name: "Cocina Gourmet", area: 10, features: ["Isla central", "Campana diseño", "Horno vapor", "Vinoteca"] },
        living: { name: "Salón Panorámica", area: 16, features: ["Sofá modular L", "Chimenea bioetanol", "Home cinema"] },
        office: { name: "Despacho/Invitados", area: 6, features: ["Escritorio doble", "Sofá cama", "Librería"] },
      },
      extraArea: 4,
      features: ["Terraza solar 10m²", "Domótica completa", "Suelo radiante", "Aire acondicionado"],
      ideal: "Parejas DINK, profesionales, segundas residencias premium",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      color: "#0EA5E9",
    },
    {
      id: "investor-rental",
      name: "Investor Rental",
      subtitle: "Rentabilidad garantizada",
      description: "Diseñado para máximo ROI con posibilidad de división en 2 unidades.",
      roofType: "flat",
      layout: "2 Unidades (Opcional)",
      basePrice: 26500,
      rooms: {
        unitA: { name: "Unidad A (27m²)", area: 27, features: ["Dormitorio", "Baño", "Cocina", "Salón"] },
        unitB: { name: "Unidad B (27m²)", area: 27, features: ["Estudio", "Baño", "Kitchenette", "Entrada independiente"] },
      },
      features: ["División insonorizada", "2 contadores luz", "2 entradas", "Posibilidad reunificación"],
      ideal: "Inversores, alquiler turístico, coliving, housing temporal",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      color: "#6366F1",
    },
    {
      id: "eco-sustainable",
      name: "Eco Sustainable",
      subtitle: "Vida verde completa",
      description: "Hogar ecológico con techo verde y máxima eficiencia energética.",
      roofType: "green",
      layout: "2 Habitaciones Eco",
      basePrice: 31500,
      rooms: {
        master: { name: "Dormitorio Eco", area: 11, features: ["Cama ecológica", "Suelo madera natural", "Armario bamboo"] },
        bedroom2: { name: "Habitación Verde", area: 9, features: ["Cama litera eco", "Escritorio reciclado", "Ventana jardín"] },
        bathroom: { name: "Baño Ecológico", area: 5, features: ["Ducha bajo consumo", "Inodoro dual", "Grifería aerada"] },
        kitchen: { name: "Cocina Sostenible", area: 7, features: ["Electro A+++", "Compostador", "Agua filtrada"] },
        living: { name: "Salón Natural", area: 16, features: ["Suelo corcho", "Muebles reciclados", "Plantas purificadoras"] },
        laundry: { name: "Lavandería Eco", area: 6, features: ["Lavadora AAA", "Tendedero interior", "Almacenaje"] },
      },
      features: ["Techo verde 54m²", "Placas solares 3kW", "Captación agua lluvia", "Aislamiento natural 15cm"],
      ideal: "Familias eco-conscientes, turismo sostenible, comunidades ecológicas",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-linea.png",
      color: "#22C55E",
    },
  ],
};

// ============================================
// TWO ALTUS - 2 Contenedores apilados (54m² en 2 plantas)
// ============================================
const TWO_ALTUS_MODEL: MainModel = {
  id: "two-altus",
  name: "UNYKA Two Altus",
  subtitle: "Eleva tu estilo de vida",
  containers: 2,
  floors: 2,
  totalSqm: 54,
  priceRange: [27500, 37500],
  description: "Dos contenedores apilados creando una casa de dos plantas con terraza en la cubierta.",
  color: "#F59E0B",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
  variants: [
    {
      id: "townhouse-standard",
      name: "Townhouse Standard",
      subtitle: "Casa en altura",
      description: "Casa adosada de dos plantas con terraza superior.",
      roofType: "accessible",
      layout: "2 Plantas + Terraza",
      basePrice: 27500,
      rooms: {
        groundLiving: { name: "Planta Baja - Salón", area: 14, features: ["Sofá 3p", "Mesa comedor 4p", "TV", "Aseo invitados"] },
        groundKitchen: { name: "Planta Baja - Cocina", area: 8, features: ["4 fuegos", "Horno", "Lavavajillas", "Despensa"] },
        groundBath: { name: "Planta Baja - Aseo", area: 2, features: ["Lavabo", "WC", "Ventilación"] },
        upperMaster: { name: "Planta Alta - Principal", area: 12, features: ["Cama 150cm", "Armario 3 puertas", "Balcón"] },
        upperBedroom: { name: "Planta Alta - Segunda", area: 9, features: ["Cama 135cm", "Armario", "Escritorio"] },
        upperBath: { name: "Planta Alta - Baño", area: 5, features: ["Ducha cabina", "Lavabo doble", "WC", "Bidet"] },
        terrace: { name: "Terraza Cubierta", area: 12, features: ["Suelo tarima", "Persiana corredera", "Tumbonas"] },
      },
      extraArea: 12,
      features: ["Escalera interior", "Terraza 12m²", "Balcón dormitorio", "Aire acondicionado split"],
      ideal: "Familias 2-3 miembros, terrenos estrechos, urbanizaciones",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      color: "#F59E0B",
    },
    {
      id: "penthouse-luxury",
      name: "Penthouse Luxury",
      subtitle: "Lujo en altura",
      description: "Diseño premium con terraza panorámica y suite principal de ensueño.",
      roofType: "solar",
      layout: "Penthouse Suite",
      basePrice: 34900,
      rooms: {
        groundOpen: { name: "Planta Baja - Open Space", area: 24, features: ["Cocina isla", "Salón L", "Comedor 6p", "Home office"] },
        groundBath: { name: "Planta Baja - Baño", area: 3, features: ["Lavabo diseño", "WC", "Aseo visitas"] },
        upperMaster: { name: "Suite Principal", area: 16, features: ["Cama 180cm", "Vestidor 5m²", "Balcón 4m²", "Oficina"] },
        upperBath: { name: "Baño Spa Privado", area: 6, features: ["Jacuzzi 2p", "Ducha lluvia", "Doble lavabo", "Calefacción suelo"] },
        terrace: { name: "Terraza Solar", area: 15, features: ["Placas solares", "Barbacoa", "Jacuzzi exterior", "Persianas"] },
      },
      extraArea: 19,
      features: ["Terraza solar 15m²", "Domótica KNX", "Jacuzzi interior/exterior", "Ascensor opcional"],
      ideal: "Parejas premium, singles exitosos, segundas residencias luxury",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      color: "#D97706",
    },
    {
      id: "studio-loft",
      name: "Studio Loft",
      subtitle: "Doble altura creativa",
      description: "Espacio diáfano de doble altura con escalera abierta.",
      roofType: "inclined",
      layout: "Loft Doble Altura",
      basePrice: 29900,
      rooms: {
        groundCreative: { name: "Planta Baja - Espacio Creativo", area: 20, features: ["Zona trabajo", "Cocina abierta", "Salón flexible", "Altura 5.5m"] },
        groundBath: { name: "Planta Baja - Baño", area: 4, features: ["Ducha grande", "Lavabo", "WC", "Lavadora"] },
        upperMezzanine: { name: "Altillo - Descanso", area: 14, features: ["Cama 150cm", "Vestidor", "Escritorio", "Vistas dobles"] },
        upperBath: { name: "Altillo - Baño", area: 4, features: ["Ducha", "Lavabo", "WC"] },
        terrace: { name: "Terraza Inclinada", area: 10, features: ["Tejado vidriado", "Ventana abrible", "Suelo técnico"] },
      },
      extraArea: 10,
      features: ["Doble altura 5.5m", "Escalera abierta diseño", "Ventanal doble altura", "Altillo flotante"],
      ideal: "Artistas, arquitectos, diseñadores, talleres creativos",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      color: "#EF4444",
    },
    {
      id: "office-home",
      name: "Office@Home",
      subtitle: "Trabajo y vida",
      description: "Oficina profesional en planta baja, vivienda en planta alta.",
      roofType: "flat",
      layout: "Mixto Oficina/Vivienda",
      basePrice: 31500,
      rooms: {
        groundOffice: { name: "Planta Baja - Oficina", area: 18, features: ["4 puestos trabajo", "Sala reuniones", "Recepción", "Archivo"] },
        groundBath: { name: "Planta Baja - Aseo", area: 3, features: ["Lavabo", "WC", "Accesible PMR"] },
        groundKitchenette: { name: "Planta Baja - Kitchenette", area: 3, features: ["Microondas", "Nevera", "Cafetera"] },
        upperLiving: { name: "Planta Alta - Vivienda", area: 16, features: ["Salón", "Cocina", "Comedor", "Dormitorio opcional"] },
        upperBedroom: { name: "Planta Alta - Dormitorio", area: 8, features: ["Cama 135cm", "Armario", "Escritorio"] },
        upperBath: { name: "Planta Alta - Baño", area: 4, features: ["Ducha", "Lavabo", "WC"] },
      },
      features: ["Entrada independiente oficina", "Contadores separados", "Insonorización entre plantas", "Aire acondicionado dual"],
      ideal: "Autónomos, freelancers, PYMES, profesionales liberales",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/two-altus.png",
      color: "#6366F1",
    },
  ],
};

// ============================================
// THREE VÉRTICE - 3 Contenedores en L (81m²)
// ============================================
const THREE_VERTICE_MODEL: MainModel = {
  id: "three-vertice",
  name: "UNYKA Three Vértice",
  subtitle: "El arte del espacio en L",
  containers: 3,
  floors: 1,
  totalSqm: 81,
  priceRange: [37500, 49900],
  description: "Tres contenedores en forma de L creando un patio interior natural. Perfecto para terrenos irregulares.",
  color: "#8B5CF6",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
  variants: [
    {
      id: "l-family",
      name: "L Family",
      subtitle: "Hogar con patio",
      description: "Casa familiar con 3 habitaciones and patio interior protegido.",
      roofType: "flat",
      layout: "3 Habitaciones + Patio",
      basePrice: 37500,
      rooms: {
        master: { name: "Suite Principal", area: 14, features: ["Cama 160cm", "Vestidor", "Baño en suite"] },
        bedroom2: { name: "Habitación 2", area: 10, features: ["Cama 135cm", "Armario", "Escritorio"] },
        bedroom3: { name: "Habitación 3", area: 10, features: ["Cama 105cm", "Armario", "Escritorio"] },
        bathroom: { name: "Baño Familiar", area: 5, features: ["Bañera", "Ducha", "Lavabo doble", "WC"] },
        kitchen: { name: "Cocina Independiente", area: 10, features: ["4 fuegos", "Horno", "Lavavajillas", "Despensa"] },
        living: { name: "Salón Comedor", area: 18, features: ["Mesa 8 plazas", "Sofá 4p", "Chimenea", "TV"] },
        patio: { name: "Patio Interior", area: 12, features: ["Porche cubierto", "Jardín", "Iluminación"] },
      },
      extraArea: 12,
      features: ["Patio interior 12m²", "Porche cubierto", "Zona húmeda separada", "Trastero 3m²"],
      ideal: "Familias 3-4 miembros, terrenos esquineros, climas cálidos",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      color: "#8B5CF6",
    },
    {
      id: "courtyard-residence",
      name: "Courtyard Residence",
      subtitle: "Vida alrededor del patio",
      description: "Diseño mediterráneo centrado en el patio interior como corazón del hogar.",
      roofType: "green",
      layout: "2 Habitaciones + Jardín Interior",
      basePrice: 43900,
      rooms: {
        master: { name: "Master Suite", area: 16, features: ["Cama 180cm", "Vestidor 6m²", "Baño privado", "Acceso patio"] },
        bedroom2: { name: "Habitación Invitados", area: 12, features: ["Cama 150cm", "Armario", "Escritorio", "Balcón"] },
        bathroom: { name: "Baño Principal", area: 6, features: ["Ducha grande", "Bañera", "Lavabo doble", "Ventana patio"] },
        kitchen: { name: "Cocina Mediterránea", area: 12, features: ["Isla central", "Horno", "Barbacoa interior", "Desayunador"] },
        living: { name: "Salón Abierto", area: 16, features: ["Tres orientaciones", "Sofá grande", "Comedor diario"] },
        patio: { name: "Patio Jardín", area: 18, features: ["Fuente", "Árboles", "Iluminación", "Sistema riego"] },
      },
      extraArea: 18,
      features: ["Patio jardín 18m²", "Techo verde parcial", "Fuente ornamental", "Persianas árabes"],
      ideal: "Familias mediterráneas, amantes del jardín, climas cálidos",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      color: "#A855F7",
    },
    {
      id: "workspace-studio",
      name: "Workspace Studio",
      subtitle: "Vive y crea",
      description: "Espacio combinado de vivienda y taller creativo con acceso independiente.",
      roofType: "solar",
      layout: "Vivienda + Taller",
      basePrice: 41500,
      rooms: {
        living: { name: "Zona Vivienda", area: 27, features: ["Dormitorio", "Baño", "Cocina", "Salón"] },
        workshop: { name: "Taller Creativo", area: 36, features: ["Altura libre", "Luz norte", "Almacenaje", "Acceso camión"] },
        office: { name: "Oficina/Administración", area: 12, features: ["Escritorio", "Recepción", "Archivo", "Aseo"] },
        storage: { name: "Almacén", area: 6, features: ["Estanterías", "Seguridad", "Acceso interior"] },
        patio: { name: "Patio de Carga", area: 12, features: ["Portón 3m", "Grúa pórtico", "Almacén exterior"] },
      },
      extraArea: 12,
      features: ["Acceso independiente taller", "Instalación trifásica", "Ventilación industrial", "Placas solares taller"],
      ideal: "Artistas, artesanos, pequeños fabricantes, makers",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      color: "#06B6D4",
    },
    {
      id: "multi-generational",
      name: "Multi-Generational",
      subtitle: "Tres generaciones, un hogar",
      description: "Diseñado para familias multigeneracionales con espacios semi-independientes.",
      roofType: "inclined",
      layout: "3 Unidades Semi-Independientes",
      basePrice: 46500,
      rooms: {
        unit1: { name: "Unidad Abuelos (27m²)", area: 27, features: ["Dormitorio accesible", "Baño PMR", "Cocina", "Salón"] },
        unit2: { name: "Unidad Padres (27m²)", area: 27, features: ["Dormitorio principal", "Baño completo", "Cocina", "Salón"] },
        unit3: { name: "Unidad Jóvenes (27m²)", area: 27, features: ["Dormitorio", "Baño", "Kitchenette", "Estudio"] },
        common: { name: "Espacio Común", area: 18, features: ["Cocina grande", "Comedor 10p", "Sala estar", "Patio"] },
      },
      features: ["3 contadores independientes", "Puertas comunicantes", "Intercómodo", "Accesibilidad universal"],
      ideal: "Familias multigeneracionales, viviendas compartidas, cooperativas",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/three-vertice.png",
      color: "#EC4899",
    },
  ],
};

// ============================================
// FOUR QUADRA - 4 Contenedores (108m²)
// ============================================
const FOUR_QUADRA_MODEL: MainModel = {
  id: "four-quadra",
  name: "UNYKA Four Quadra",
  subtitle: "El hogar familiar completo",
  containers: 4,
  floors: 2,
  totalSqm: 108,
  priceRange: [49900, 69900],
  description: "Cuatro contenedores configurados en 2 plantas. La casa familiar estándar con todas las comodidades.",
  color: "#EF4444",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
  variants: [
    {
      id: "family-premium",
      name: "Family Premium",
      subtitle: "Hogar familiar ideal",
      description: "Casa familiar de 4 habitaciones con jardín y terraza superior.",
      roofType: "accessible",
      layout: "4 Habitaciones + Terraza",
      basePrice: 49900,
      rooms: {
        groundLiving: { name: "Planta Baja - Salón", area: 20, features: ["Sofá grande", "Chimenea", "TV 65\"", "Acceso jardín"] },
        groundKitchen: { name: "Planta Baja - Cocina", area: 14, features: ["Isla", "4 fuegos", "Horno", "Lavavajillas", "Despensa"] },
        groundBath: { name: "Planta Baja - Aseo", area: 3, features: ["Lavabo", "WC", "Armario"] },
        groundBedroom: { name: "Planta Baja - Dormitorio", area: 10, features: ["Cama 135cm", "Armario", "Escritorio", "Accesible"] },
        upperMaster: { name: "Planta Alta - Suite", area: 16, features: ["Cama 180cm", "Vestidor", "Baño en suite", "Balcón"] },
        upperBedroom2: { name: "Planta Alta - Hab. 2", area: 11, features: ["Cama 135cm", "Armario", "Escritorio"] },
        upperBedroom3: { name: "Planta Alta - Hab. 3", area: 11, features: ["Cama 105cm", "Armario", "Escritorio"] },
        upperBath: { name: "Planta Alta - Baño", area: 6, features: ["Bañera", "Ducha", "Lavabo doble", "WC"] },
        terrace: { name: "Terraza Superior", area: 20, features: ["Persianas", "Toma eléctrica", "Iluminación"] },
      },
      extraArea: 20,
      features: ["Jardín perimetral", "Garaje opcional", "Trastero 5m²", "Preinstalación piscina"],
      ideal: "Familias 4-5 miembros, vivienda permanente, urbanizaciones",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      color: "#EF4444",
    },
    {
      id: "luxury-villa",
      name: "Luxury Villa",
      subtitle: "Vivienda de alto standing",
      description: "Acabados premium, domótica completa y espacios de representación.",
      roofType: "solar",
      layout: "Villa Premium",
      basePrice: 62900,
      rooms: {
        groundLiving: { name: "Salón Noble", area: 24, features: ["Doble altura parcial", "Chimenea diseño", "Home cinema", "Bar"] },
        groundKitchen: { name: "Cocina Gourmet", area: 16, features: ["Isla diseño", "Electro alta gama", "Despensa", "Bodega"] },
        groundSuite: { name: "Suite Visitas", area: 14, features: ["Cama 160cm", "Baño completo", "Vestidor", "Acceso jardín"] },
        groundBath: { name: "Baño Social", area: 4, features: ["Lavabo diseño", "WC", "Toalleros calefactados"] },
        upperMaster: { name: "Master Suite", area: 22, features: ["Cama King", "Vestidor 8m²", "Baño spa", "Balcón 6m²", "Oficina"] },
        upperBedroom2: { name: "Suite Junior 1", area: 14, features: ["Cama 150cm", "Baño en suite", "Escritorio"] },
        upperBedroom3: { name: "Suite Junior 2", area: 14, features: ["Cama 150cm", "Baño en suite", "Escritorio"] },
        terrace: { name: "Terraza Solar", area: 27, features: ["Jacuzzi", "Barbacoa", "Placas solares", "Vistas 360°"] },
      },
      extraArea: 33,
      features: ["Domótica KNX completa", "Climatización por zonas", "Suelo radiante/refresh", "Seguridad 24h"],
      ideal: "Familias altas exigencias, directivos, segundas residencias premium",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      color: "#DC2626",
    },
    {
      id: "duplex-investor",
      name: "Duplex Investor",
      subtitle: "Doble rentabilidad",
      description: "Configuración dúplex con dos unidades independientes para alquiler.",
      roofType: "flat",
      layout: "2 Dúplex Independientes",
      basePrice: 53900,
      rooms: {
        duplexA: { name: "Dúplex A (54m²)", area: 54, features: ["2 habitaciones", "Baño completo", "Cocina", "Salón", "Terraza"] },
        duplexB: { name: "Dúplex B (54m²)", area: 54, features: ["2 habitaciones", "Baño completo", "Cocina", "Salón", "Terraza"] },
      },
      features: ["2 contadores electricidad", "2 calderas独立", "Entradas独立", "Insonorización máxima"],
      ideal: "Inversores, alquiler largo plazo, coliving profesional",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      color: "#F97316",
    },
    {
      id: "office-headquarters",
      name: "Office Headquarters",
      subtitle: "Sede profesional",
      description: "Oficina profesional con recepción, sala de reuniones y zona de descanso.",
      roofType: "flat",
      layout: "Oficina Profesional",
      basePrice: 56500,
      rooms: {
        reception: { name: "Recepción", area: 12, features: ["Mostrador", "Sala espera 6p", "Aseo visitas", "TA"] },
        openOffice: { name: "Open Office", area: 36, features: ["12 puestos", "Sala reuniones 8p", "Impresora", "Archivo"] },
        private1: { name: "Despacho 1", area: 14, features: ["Escritorio ejecutivo", "Sofá", "Biblioteca", "Baño"] },
        private2: { name: "Despacho 2", area: 14, features: ["Escritorio ejecutivo", "Mesa reuniones 4p", "Archivo"] },
        meeting: { name: "Sala Juntas", area: 16, features: ["Mesa 12p", "Videconferencia", "Pantalla 85\"", "Cafetera"] },
        breakRoom: { name: "Zona Descanso", area: 12, features: ["Cocina", "Comedor 8p", "Sofá", "Terraza"] },
        serverRoom: { name: "Sala Servidores", area: 4, features: ["Climatización dedicada", "UPS", "Seguridad"] },
      },
      features: ["Instalación trifásica", "Red estructurada Cat6", "Aire acondicionado VRV", "Iluminación LED regulable"],
      ideal: "PYMES, consultorías, despachos profesionales, startups",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/four-quadra.png",
      color: "#6366F1",
    },
  ],
};

// ============================================
// SIX GRAND - 6 Contenedores (162m²)
// ============================================
const SIX_GRAND_MODEL: MainModel = {
  id: "six-grand",
  name: "UNYKA Six Grand",
  subtitle: "La mansión modular",
  containers: 6,
  floors: 2,
  totalSqm: 162,
  priceRange: [74900, 109900],
  description: "Seis contenedores para la máxima expresión del living modular. Multi-configuración y personalización total.",
  color: "#059669",
  mainImage: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
  variants: [
    {
      id: "grand-estate",
      name: "Grand Estate",
      subtitle: "Residencia de lujo",
      description: "Mansión modular de 162m² con 5 suites, piscina opcional y todas las comodidades.",
      roofType: "solar",
      layout: "5 Suites + Piscina",
      basePrice: 74900,
      rooms: {
        groundLiving: { name: "Salón Principal", area: 30, features: ["Triple orientación", "Chimenea doble", "Piano opcional", "Acceso jardín"] },
        groundKitchen: { name: "Cocina Profesional", area: 18, features: ["Isla doble", "Electro profesional", "Despensa grande", "Bodega"] },
        groundDining: { name: "Comedor Formal", area: 16, features: ["Mesa 12 plazas", "Vajillero", "Buffet", "Lámpara diseño"] },
        groundSuite: { name: "Suite Accesible", area: 16, features: ["Cama 160cm", "Baño PMR", "Vestidor", "Acceso jardín"] },
        groundBath: { name: "Aseo Social", area: 4, features: ["Diseño exclusivo", "Grifería oro", "Mármol"] },
        upperMaster: { name: "Master Palace Suite", area: 30, features: ["Cama King XL", "Vestidor 12m²", "Baño spa 12m²", "Balcón 10m²", "Oficina privada"] },
        upperSuite2: { name: "Suite Junior 1", area: 18, features: ["Cama 160cm", "Vestidor", "Baño en suite", "Balcón"] },
        upperSuite3: { name: "Suite Junior 2", area: 18, features: ["Cama 160cm", "Vestidor", "Baño en suite", "Balcón"] },
        upperSuite4: { name: "Suite Junior 3", area: 16, features: ["Cama 150cm", "Vestidor", "Baño en suite"] },
        terrace: { name: "Terraza Panorámica", area: 40, features: ["Jacuzzi infinity", "Barbacoa gourmet", "Placas solares", "Vistas 360°"] },
      },
      extraArea: 50,
      features: ["Domótica Loxone", "Climatización 5 zonas", "Piscina opcional 4x8m", "Garaje 2 coches", "Jardín diseño"],
      ideal: "Familias grandes, executive living, residencias de representación",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      color: "#059669",
    },
    {
      id: "boutique-hotel",
      name: "Boutique Hotel",
      subtitle: "6 suites rentables",
      description: "Configuración hotelera con 6 suites independientes para máximo ROI turístico.",
      roofType: "accessible",
      layout: "6 Suites Hotel",
      basePrice: 81500,
      rooms: {
        suite1: { name: "Suite Deluxe 1", area: 24, features: ["Cama King", "Baño spa", "Terraza", "Mini bar"] },
        suite2: { name: "Suite Deluxe 2", area: 24, features: ["Cama King", "Baño spa", "Terraza", "Mini bar"] },
        suite3: { name: "Suite Junior 3", area: 22, features: ["Cama Queen", "Baño", "Balcón", "Mini bar"] },
        suite4: { name: "Suite Junior 4", area: 22, features: ["Cama Queen", "Baño", "Balcón", "Mini bar"] },
        suite5: { name: "Suite Standard 5", area: 20, features: ["Cama Queen", "Baño", "Ventana"] },
        suite6: { name: "Suite Standard 6", area: 20, features: ["Cama Queen", "Baño", "Ventana"] },
        common: { name: "Zonas Comunes", area: 30, features: ["Recepción", "Desayuno", "Piscina", "Jardín"] },
      },
      extraArea: 30,
      features: ["Sistema reservas", "Tarjetas RFID", "CCTV", "Recepción automatizada", "Piscina compartida"],
      ideal: "Inversores hoteleros, turismo rural premium, glamping de lujo",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      color: "#0891B2",
    },
    {
      id: "corporate-campus",
      name: "Corporate Campus",
      subtitle: "Sede empresarial",
      description: "Campus corporativo completo con oficinas, sala de formación y áreas comunes.",
      roofType: "green",
      layout: "Oficinas Corporativas",
      basePrice: 87900,
      rooms: {
        reception: { name: "Recepción Corporativa", area: 20, features: ["Mostrador diseño", "Sala espera 10p", "TA", "Aseo visitas"] },
        openSpace: { name: "Open Space", area: 50, features: ["20 puestos trabajo", "Sala reuniones 3x", "Focus rooms 2x", "Impresión"] },
        executive1: { name: "Despacho Ejecutivo 1", area: 18, features: ["Escritorio diseño", "Sofá", "Mesa reuniones", "Baño privado"] },
        executive2: { name: "Despacho Ejecutivo 2", area: 18, features: ["Escritorio diseño", "Sofá", "Mesa reuniones", "Baño privado"] },
        boardroom: { name: "Sala de Juntas", area: 24, features: ["Mesa 16p", "Videoconferencia 4K", "Pantalla 100\"", "Cocina privada"] },
        training: { name: "Aula Formación", area: 30, features: ["30 plazas", "Proyector", "Pizarra digital", "A/V completo"] },
        breakArea: { name: "Área Social", area: 30, features: ["Cocina completa", "Comedor 20p", "Gimnasio", "Terraza"] },
        serverRoom: { name: "Centro de Datos", area: 8, features: ["Climatización redundante", "UPS + generador", "Seguridad biométrica"] },
      },
      features: ["Trifásica 100kW", "Fibra óptica dedicada", "Aire acondicionado VRV", "Iluminación circadiana", "Techo verde 80m²"],
      ideal: "Startups scale-up, consultoras, sedes regionales, centros I+D",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      color: "#4F46E5",
    },
    {
      id: "community-hub",
      name: "Community Hub",
      subtitle: "Espacio comunitario",
      description: "Centro comunitario multiusos para eventos, coworking y servicios sociales.",
      roofType: "flat",
      layout: "Centro Multiusos",
      basePrice: 81500,
      rooms: {
        mainHall: { name: "Salón Principal", area: 60, features: ["100 personas", "Escenario", "Proyector", "A/V completo"] },
        coworking: { name: "Espacio Coworking", area: 30, features: ["15 puestos", "Sala reuniones", "Impresora", "Café"] },
        classrooms: { name: "Aulas (x2)", area: 24, features: ["15 plazas cada una", "Pizarra", "Proyector", "Ventilación"] },
        kitchen: { name: "Cocina Comunitaria", area: 12, features: ["Industrial", "20 raciones", "Almacén", "Nevera grande"] },
        office: { name: "Oficina Gestión", area: 12, features: ["3 puestos", "Archivo", "Atención público"] },
        bathrooms: { name: "Baños Públicos", area: 12, features: ["4 cabinas", "Accesible PMR", "Cambiapañales"] },
        storage: { name: "Almacén", area: 12, features: ["Mobiliario eventos", "Material", "Seguridad"] },
      },
      features: ["Acceso universal", "Cocina comunitaria", "Jardín exterior", "Aparcamiento bicis", "Cargadores eléctricos"],
      ideal: "Asociaciones, ayuntamientos, cooperativas, centros sociales",
      floorplan: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      interior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/interior-modern.png",
      exterior: "https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/six-grand.png",
      color: "#84CC16",
    },
  ],
};

// Todos los modelos principales
const ALL_MODELS = [ONE_TERRA_MODEL, TWO_LINEA_MODEL, TWO_ALTUS_MODEL, THREE_VERTICE_MODEL, FOUR_QUADRA_MODEL, SIX_GRAND_MODEL];

// ============================================
// PROCESS STEPS
// ============================================
const MANUFACTURING_STEPS = [
  { id: 1, name: "Recepción Contenedor", description: "Inspección y preparación del contenedor 40' HC", duration: "2h", icon: <Container className="w-5 h-5" />, robot: "Unitree A1" },
  { id: 2, name: "Corte Estructural", description: "Aperturas para ventanas y puertas", duration: "4h", icon: <Hammer className="w-5 h-5" />, robot: "Unitree A2" },
  { id: 3, name: "Instalación Ventanas", description: "Carpintería de aluminio y vidrio", duration: "3h", icon: <Package className="w-5 h-5" />, robot: "Unitree A3" },
  { id: 4, name: "Forro Exterior", description: "Fachada ventilada SATE o madera", duration: "5h", icon: <Wrench className="w-5 h-5" />, robot: "Unitree A4" },
  { id: 5, name: "Forro Interior", description: "Pladur, aislamiento y acabados", duration: "6h", icon: <Home className="w-5 h-5" />, robot: "Unitree A5" },
  { id: 6, name: "Instalaciones", description: "Electricidad, fontanería, climatización", duration: "8h", icon: <Cable className="w-5 h-5" />, robot: "Unitree A6" },
];

// Animation variants
const fadeInUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6 } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const scaleIn = { hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } } };

export default function UNYKAHome() {
  const [selectedModelIndex, setSelectedModelIndex] = useState(0);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"floorplan" | "interior" | "exterior">("exterior");
  const [activeSection, setActiveSection] = useState("hero");
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('profile');
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  const openDashboard = (tab: string) => {
    if (tab === 'admin_marketing') { navigate('/marketing'); return; }
    if (tab === 'admin_design') { navigate('/design'); return; }
    setDashboardTab(tab);
    setIsDashboardOpen(true);
  };

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const isAdmin = user?.email === "josferestudio@gmail.com";

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Sesión cerrada");
  };
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const { toast } = useToast();

  const selectedModel = ALL_MODELS[selectedModelIndex];
  const selectedVariant = selectedModel.variants[selectedVariantIndex];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => setCurrentStep(prev => (prev + 1) % MANUFACTURING_STEPS.length), 2000);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  useEffect(() => {
    const handleScroll = () => {
      for (const section of ["hero", "catalog", "process", "contact"]) {
        const el = document.getElementById(section);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom >= 100) {
            setActiveSection(section);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Handler to change model and reset variant
  const handleModelChange = (index: number) => {
    setSelectedModelIndex(index);
    setSelectedVariantIndex(0);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: ""
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleOrder = async () => {
    if (!formData.name || !formData.email) {
      toast({
        title: "Error",
        description: "Por favor, completa al menos el nombre y el email.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('leads').insert([
        {
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          message: formData.message,
          model_id: selectedModel.id,
          variant_id: selectedVariant.id,
          price: selectedVariant.basePrice + (ROOF_TYPES[selectedVariant.roofType]?.price || 0)
        }
      ]);

      if (error) throw error;

      toast({
        title: "¡Presupuesto solicitado!",
        description: `${selectedModel.name} - ${selectedVariant.name}. Te contactamos en 24h.`,
      });

      setFormData({ name: "", phone: "", email: "", message: "" });
    } catch (error: any) {
      console.error('Error saving lead:', error);
      toast({
        title: "Error al enviar",
        description: "No pudimos guardar tu solicitud. Inténtalo de nuevo.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToPreviousModel = () => handleModelChange((selectedModelIndex - 1 + ALL_MODELS.length) % ALL_MODELS.length);
  const goToNextModel = () => handleModelChange((selectedModelIndex + 1) % ALL_MODELS.length);
  const goToPreviousVariant = () => setSelectedVariantIndex((selectedVariantIndex - 1 + selectedModel.variants.length) % selectedModel.variants.length);
  const goToNextVariant = () => setSelectedVariantIndex((selectedVariantIndex + 1) % selectedModel.variants.length);

  // Calculate total area including rooms
  const calculateTotalArea = (rooms: Record<string, Room>) => {
    return Object.values(rooms).reduce((sum, room) => sum + room.area, 0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-xl flex items-center justify-center font-bold text-lg">U</div>
              <span className="text-xl font-bold tracking-tight">UNYKA</span>
            </motion.div>
            
            <div className="hidden md:flex items-center gap-8">
              {[{ id: "catalog", label: "Catálogo" }, { id: "process", label: "Proceso" }, { id: "contact", label: "Contacto" }].map(item => (
                <button key={item.id} onClick={() => scrollToSection(item.id)} className={`text-sm font-medium transition-colors ${activeSection === item.id ? "text-emerald-400" : "text-slate-400 hover:text-white"}`}>
                  {item.label}
                </button>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4">
                  {isAdmin ? (
                    <>
                      <button 
                        onClick={() => openDashboard('admin_marketing')}
                        className="group relative flex items-center gap-2 px-4 py-2 bg-slate-900/50 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 rounded-full transition-all duration-300"
                      >
                        <Megaphone className="w-4 h-4 text-emerald-500 group-hover:text-emerald-400" />
                        <span className="text-sm font-medium text-slate-300 group-hover:text-white">Marketing</span>
                        <div className="absolute inset-0 rounded-full bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <button 
                        onClick={() => openDashboard('admin_design')}
                        className="group relative flex items-center gap-2 px-4 py-2 bg-slate-900/50 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 rounded-full transition-all duration-300"
                      >
                        <Palette className="w-4 h-4 text-emerald-500 group-hover:text-emerald-400" />
                        <span className="text-sm font-medium text-slate-300 group-hover:text-white">Diseño</span>
                        <div className="absolute inset-0 rounded-full bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                      <button 
                        onClick={() => openDashboard('profile')}
                        className="group relative flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/50 rounded-full transition-all duration-300"
                      >
                        <User className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-400 group-hover:text-emerald-300">Mi Cuenta</span>
                      </button>
                      <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-400 hover:text-red-400 rounded-full">
                        Salir
                      </Button>
                    </>
                  ) : (
                    <>
                      <Badge variant="outline" className="text-emerald-400 border-emerald-500/30">
                        Cliente
                      </Badge>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => openDashboard('profile')} 
                        className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 flex items-center gap-2"
                      >
                        <User className="w-4 h-4" />
                        Mi Cuenta
                      </Button>
                    </>
                  )}
                </div>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                >
                  Login
                </Button>
              )}
            </div>

            <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="md:hidden bg-slate-900 border-b border-slate-800">
              <div className="px-4 py-4 space-y-3">
                {[{ id: "catalog", label: "Catálogo" }, { id: "process", label: "Proceso" }, { id: "contact", label: "Contacto" }].map(item => (
                  <button key={item.id} onClick={() => { setMenuOpen(false); scrollToSection(item.id); }} className="block w-full text-left py-2 text-slate-300">{item.label}</button>
                ))}
                {user ? (
                  <>
                    {isAdmin ? (
                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        <button onClick={() => { setMenuOpen(false); openDashboard('admin_marketing'); }} className="flex items-center gap-3 w-full text-left py-3 px-4 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                          <Megaphone className="w-5 h-5 text-emerald-500" /> Marketing
                        </button>
                        <button onClick={() => { setMenuOpen(false); openDashboard('admin_design'); }} className="flex items-center gap-3 w-full text-left py-3 px-4 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                          <Palette className="w-5 h-5 text-emerald-500" /> Diseño
                        </button>
                        <button onClick={() => { setMenuOpen(false); openDashboard('profile'); }} className="flex items-center gap-3 w-full text-left py-3 px-4 rounded-xl text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors">
                          <User className="w-5 h-5" /> Mi Cuenta
                        </button>
                        <button onClick={handleLogout} className="flex items-center gap-3 w-full text-left py-3 px-4 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors">Salir</button>
                      </div>
                    ) : (
                      <>
                        <button onClick={() => { setMenuOpen(false); openDashboard('profile'); }} className="block w-full text-left py-2 text-emerald-400">Mi Cuenta</button>
                        <button onClick={handleLogout} className="block w-full text-left py-2 text-red-400">Salir</button>
                      </>
                    )}
                  </>
                ) : (
                  <button onClick={() => { setMenuOpen(false); setIsAuthModalOpen(true); }} className="block w-full text-left py-2 text-emerald-400">Login</button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <div className="absolute inset-0">
          <img src="https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/hero-house.png" alt="UNYKA Hero" className="absolute inset-0 w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/70 to-slate-950" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="space-y-8">
            <motion.div variants={fadeInUp}>
              <Badge variant="outline" className="px-4 py-2 text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                <Zap className="w-4 h-4 mr-2" />Fabricación Automatizada con Robots AI
              </Badge>
            </motion.div>

            <motion.h1 variants={fadeInUp} className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight">
              Tu hogar modular
              <span className="block bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">desde 12.500€</span>
            </motion.h1>

            <motion.p variants={fadeInUp} className="text-xl text-slate-400 max-w-2xl mx-auto">
              6 Líneas de producto · {CONTAINER_DIMS.usableArea}m² a 162m² · Contenedor 40' HC = {CONTAINER_DIMS.usableArea}m² útiles
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="bg-gradient-to-r from-emerald-500 to-teal-600 text-lg px-8" onClick={() => scrollToSection("catalog")}>
                Ver Catálogo Completo <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </motion.div>

            <motion.div variants={fadeInUp} className="grid grid-cols-2 sm:grid-cols-4 gap-8 pt-12">
              {[
                { value: "27-162", label: "m² disponibles" },
                { value: "6", label: "líneas de producto" },
                { value: "4-8", label: "semanas entrega" },
                { value: "12.500€", label: "precio módulo" }
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-3xl font-bold text-white">{stat.value}</div>
                  <div className="text-sm text-slate-500">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="py-16 bg-gradient-to-b from-slate-100 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="px-4 py-2 text-emerald-600 border-emerald-500/30 bg-emerald-50 mb-4">
              <Layers className="w-4 h-4 mr-2" />Catálogo Completo UNYKA 2025
            </Badge>
            <h2 className="text-4xl font-bold text-slate-900 mb-4">6 Líneas · Múltiples Variantes</h2>
            <p className="text-slate-600 text-lg">Contenedor 40' HC: {CONTAINER_DIMS.length}m × {CONTAINER_DIMS.width}m = {CONTAINER_DIMS.usableArea}m² útiles por módulo</p>
          </div>

          {/* Main Model Selector */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <Button variant="outline" size="sm" onClick={goToPreviousModel} className="text-slate-600">
                <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
              </Button>
              <span className="text-sm text-slate-500">Modelo {selectedModelIndex + 1} de {ALL_MODELS.length}</span>
              <Button variant="outline" size="sm" onClick={goToNextModel} className="text-slate-600">
                Siguiente <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {ALL_MODELS.map((model, index) => (
                <button
                  key={model.id}
                  onClick={() => handleModelChange(index)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${selectedModelIndex === index ? "text-white shadow-lg" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
                  style={{ backgroundColor: selectedModelIndex === index ? model.color : undefined }}
                >
                  <div className="flex items-center gap-2">
                    <Boxes className="w-4 h-4" />
                    <span>{model.name.replace("UNYKA ", "")}</span>
                    <Badge variant="outline" className="text-xs bg-white/20 border-white/30 text-inherit">{model.containers} mod.</Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Model Header */}
          <motion.div 
            key={selectedModel.id} 
            initial="hidden" 
            animate="visible" 
            variants={fadeInUp}
            className="mb-8 p-6 rounded-2xl text-white"
            style={{ backgroundColor: selectedModel.color }}
          >
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-bold mb-2">{selectedModel.name}</h3>
                <p className="text-white/80">{selectedModel.subtitle}</p>
                <p className="text-white/70 text-sm mt-2">{selectedModel.description}</p>
              </div>
              <div className="flex flex-wrap gap-4">
                <div className="bg-white/20 rounded-lg px-4 py-2 text-center">
                  <div className="text-2xl font-bold">{selectedModel.containers}</div>
                  <div className="text-xs text-white/80">Contenedores</div>
                </div>
                <div className="bg-white/20 rounded-lg px-4 py-2 text-center">
                  <div className="text-2xl font-bold">{selectedModel.floors}</div>
                  <div className="text-xs text-white/80">{selectedModel.floors === 1 ? "Planta" : "Plantas"}</div>
                </div>
                <div className="bg-white/20 rounded-lg px-4 py-2 text-center">
                  <div className="text-2xl font-bold">{selectedModel.totalSqm}m²</div>
                  <div className="text-xs text-white/80">Superficie</div>
                </div>
                <div className="bg-white/20 rounded-lg px-4 py-2 text-center">
                  <div className="text-2xl font-bold">{selectedModel.priceRange[0].toLocaleString()}€</div>
                  <div className="text-xs text-white/80">Desde</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Variant Selector */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-slate-600 mb-3">Variantes disponibles:</h4>
            <div className="flex flex-wrap gap-2">
              {selectedModel.variants.map((variant, index) => (
                <button
                  key={variant.id}
                  onClick={() => setSelectedVariantIndex(index)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${selectedVariantIndex === index ? "text-white shadow-lg" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  style={{ backgroundColor: selectedVariantIndex === index ? variant.color : undefined }}
                >
                  {variant.name}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Image Viewer */}
            <motion.div key={selectedVariant.id} initial="hidden" animate="visible" variants={scaleIn} className="space-y-4">
              <div className="flex items-center justify-between">
                <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "floorplan" | "interior" | "exterior")}>
                  <TabsList className="bg-slate-200">
                    <TabsTrigger value="exterior" className="data-[state=active]:bg-white">🏡 Exterior</TabsTrigger>
                    <TabsTrigger value="floorplan" className="data-[state=active]:bg-white">📐 Planta 2D</TabsTrigger>
                    <TabsTrigger value="interior" className="data-[state=active]:bg-white">🏠 Interior</TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={goToPreviousVariant}><ChevronLeft className="w-4 h-4" /></Button>
                  <span className="text-sm text-slate-500">{selectedVariantIndex + 1}/{selectedModel.variants.length}</span>
                  <Button variant="outline" size="icon" onClick={goToNextVariant}><ChevronRight className="w-4 h-4" /></Button>
                </div>
              </div>

              <Card className="overflow-hidden border-2" style={{ borderColor: selectedVariant.color }}>
                <div className="relative h-80 lg:h-96 bg-slate-50">
                  <img 
                    src={viewMode === "floorplan" ? selectedVariant.floorplan : viewMode === "interior" ? selectedVariant.interior : selectedVariant.exterior} 
                    alt={selectedVariant.name} 
                    className="absolute inset-0 w-full h-full object-contain" 
                  />
                  <div className="absolute top-4 left-4 flex items-center gap-2 flex-wrap">
                    <Badge className="text-white" style={{ backgroundColor: selectedVariant.color }}>{selectedVariant.layout}</Badge>
                    <Badge variant="outline" className="bg-white/90">{ROOF_TYPES[selectedVariant.roofType]?.name}</Badge>
                  </div>
                </div>
              </Card>

              <div className="flex items-center justify-between bg-slate-100 rounded-lg p-4">
                <div className="flex items-center gap-6 text-sm">
                  <div><span className="text-slate-500">Contenedores:</span> <span className="font-medium">{selectedModel.containers}</span></div>
                  <div><span className="text-slate-500">Plantas:</span> <span className="font-medium">{selectedModel.floors}</span></div>
                  <div><span className="text-slate-500">Superficie:</span> <span className="font-medium">{selectedModel.totalSqm}m²</span></div>
                </div>
              </div>
            </motion.div>

            {/* Right: Details */}
            <motion.div key={selectedVariant.id + "-details"} initial="hidden" animate="visible" variants={fadeInUp} className="space-y-6">
              <div>
                <h3 className="text-3xl font-bold mb-2" style={{ color: selectedVariant.color }}>{selectedVariant.name}</h3>
                <p className="text-slate-600">{selectedVariant.subtitle}</p>
              </div>
              <p className="text-slate-700">{selectedVariant.description}</p>

              {/* Rooms Breakdown */}
              <Card className="bg-slate-50 border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Home className="w-5 h-5" style={{ color: selectedVariant.color }} />
                    Distribución de Espacios
                  </CardTitle>
                  <CardDescription>
                    Total: {calculateTotalArea(selectedVariant.rooms)}m² útiles
                    {selectedVariant.extraArea && ` + ${selectedVariant.extraArea}m² exteriores`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 max-h-80 overflow-y-auto">
                  {Object.entries(selectedVariant.rooms).map(([key, room]) => (
                    <div key={key} className="flex items-start justify-between p-3 bg-white rounded-lg border border-slate-200">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg text-white" style={{ backgroundColor: selectedVariant.color }}>
                          {key.includes("bedroom") || key.includes("master") || key.includes("sleeping") || key.includes("suite") ? <BedDouble className="w-4 h-4" /> :
                           key.includes("bath") ? <Bath className="w-4 h-4" /> :
                           key.includes("kitchen") || key.includes("kitchenette") ? <CookingPot className="w-4 h-4" /> :
                           key.includes("living") || key.includes("salon") || key.includes("office") || key.includes("work") ? <Home className="w-4 h-4" /> :
                           <Building className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="font-medium">{room.name}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {room.features.slice(0, 4).map((f, i) => <Badge key={i} variant="outline" className="text-xs">{f}</Badge>)}
                          </div>
                        </div>
                      </div>
                      <div className="text-xl font-bold shrink-0" style={{ color: selectedVariant.color }}>{room.area}m²</div>
                    </div>
                  ))}
                  {selectedVariant.extraArea && (
                    <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                      <span className="font-medium text-emerald-700">Espacio Exterior Adicional</span>
                      <span className="text-xl font-bold text-emerald-600">+{selectedVariant.extraArea}m²</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Features */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" />Características Incluidas</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedVariant.features.map((f, i) => <Badge key={i} variant="secondary" className="bg-slate-100">{f}</Badge>)}
                </div>
              </div>

              <div className="p-4 bg-slate-100 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-slate-600 mb-1"><Zap className="w-4 h-4" />Ideal para:</div>
                <div className="font-medium">{selectedVariant.ideal}</div>
              </div>

              {/* Price Card */}
              <Card className="border-2" style={{ borderColor: selectedVariant.color }}>
                <CardContent className="p-6">
                  <div className="flex items-end justify-between mb-4">
                    <div>
                      <div className="text-sm text-slate-500">Precio base</div>
                      <div className="text-3xl font-bold" style={{ color: selectedVariant.color }}>{selectedVariant.basePrice.toLocaleString()}€</div>
                    </div>
                    {ROOF_TYPES[selectedVariant.roofType]?.price > 0 && (
                      <div className="text-right">
                        <div className="text-sm text-slate-500">+ Techo {ROOF_TYPES[selectedVariant.roofType].name}</div>
                        <div className="text-lg font-medium text-slate-700">+{ROOF_TYPES[selectedVariant.roofType].price.toLocaleString()}€</div>
                      </div>
                    )}
                  </div>
                  <Button className="w-full text-white" style={{ backgroundColor: selectedVariant.color }} onClick={handleOrder}>
                    <Euro className="w-4 h-4 mr-2" />Solicitar Presupuesto
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Roof Types */}
          <div className="mt-12 p-6 bg-slate-50 rounded-xl">
            <h4 className="font-semibold mb-4 text-center text-slate-900">Tipos de Techo Disponibles</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {Object.entries(ROOF_TYPES).map(([key, roof]) => {
                const isSelected = selectedVariant.roofType === key;
                return (
                  <div key={key} className={`flex flex-col items-center p-3 rounded-lg border transition-all ${isSelected ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                    <span className="text-sm font-medium text-slate-900">{roof.name}</span>
                    <span className="text-xs text-slate-500">{roof.price === 0 ? "Incluido" : `+${roof.price.toLocaleString()}€`}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interior Styles */}
          <div className="mt-6 p-6 bg-slate-50 rounded-xl">
            <h4 className="font-semibold mb-4 text-center text-slate-900">Estilos de Interior Disponibles</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {Object.entries(INTERIOR_STYLES).map(([key, style]) => (
                <div key={key} className="flex flex-col items-center p-3 rounded-lg border border-slate-200 bg-white">
                  <span className="text-sm font-medium text-slate-900">{style.name}</span>
                  <span className="text-xs text-slate-500">{style.price === 0 ? "Incluido" : `+${style.price.toLocaleString()}€`}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Manufacturing Process */}
      <section id="process" className="py-24 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="text-center mb-16">
            <motion.div variants={fadeInUp}>
              <Badge variant="outline" className="px-4 py-2 text-teal-400 border-teal-500/30 bg-teal-500/10 mb-4">
                <Bot className="w-4 h-4 mr-2" />Sistema OpenClaw de Fabricación
              </Badge>
            </motion.div>
            <motion.h2 variants={fadeInUp} className="text-4xl font-bold mb-4">Proceso de Fabricación Automatizado</motion.h2>
            <motion.p variants={fadeInUp} className="text-slate-400 text-lg">6 robots Unitree especializados coordinados por agentes AI.</motion.p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="relative">
              <Card className="bg-slate-900/50 border-slate-800 overflow-hidden">
                <div className="relative h-80">
                  <img src="https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset/factory-interior.png" alt="Factory" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div key={currentStep} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} className="bg-slate-900/90 backdrop-blur-xl rounded-xl p-6 border border-emerald-500/30">
                      <div className="flex items-center justify-center gap-3 mb-3">
                        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">{MANUFACTURING_STEPS[currentStep].icon}</div>
                        <span className="font-bold text-lg">{MANUFACTURING_STEPS[currentStep].name}</span>
                      </div>
                      <p className="text-sm text-slate-400 mb-2">{MANUFACTURING_STEPS[currentStep].description}</p>
                      <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{MANUFACTURING_STEPS[currentStep].duration}</span>
                        <span className="flex items-center gap-1"><Bot className="w-3 h-3" />{MANUFACTURING_STEPS[currentStep].robot}</span>
                      </div>
                    </motion.div>
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setIsPlaying(!isPlaying)} className="border-slate-700">
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                      <span className="text-sm text-slate-400">{isPlaying ? "Simulación en vivo" : "Simulación pausada"}</span>
                    </div>
                    <Progress value={(currentStep + 1) / MANUFACTURING_STEPS.length * 100} className="w-32 h-2" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="space-y-4">
              {MANUFACTURING_STEPS.map((step, index) => (
                <motion.div key={step.id} variants={fadeInUp} className={`relative p-4 rounded-xl border transition-all ${currentStep === index ? "border-emerald-500 bg-emerald-500/10" : "border-slate-800 bg-slate-900/30"}`}>
                  <div className="flex items-start gap-4">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${currentStep === index ? "bg-emerald-500 text-white" : currentStep > index ? "bg-emerald-500/30 text-emerald-400" : "bg-slate-800 text-slate-500"}`}>
                      {currentStep > index ? <Check className="w-4 h-4" /> : step.id}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{step.name}</span>
                        <Badge variant="outline" className="text-xs border-slate-700">{step.robot}</Badge>
                      </div>
                      <p className="text-sm text-slate-400">{step.description}</p>
                    </div>
                    <div className="text-xs text-slate-500">{step.duration}</div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Agent Network */}
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="mt-16">
            <Card className="bg-slate-900/50 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Zap className="w-5 h-5 text-emerald-400" />Red de Agentes OpenClaw</CardTitle>
                <CardDescription>Sistema multiagente que coordina producción, logística y entregas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { icon: <Factory />, label: "Agente Producción", tasks: "12 en curso" },
                    { icon: <Truck />, label: "Agente Logística", tasks: "3 rutas" },
                    { icon: <Container />, label: "Agente Almacén", tasks: "45 contenedores" },
                    { icon: <Users />, label: "Agente Pedidos", tasks: "8 nuevos" }
                  ].map((agent, i) => (
                    <div key={i} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">{agent.icon}</div>
                        <span className="font-medium text-sm">{agent.label}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-400 flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />Activo</span>
                        <span className="text-slate-500">{agent.tasks}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-gradient-to-b from-slate-950 to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: <Euro />, title: "Precio Transparente", desc: "Desde 12.500€ por módulo. Misma calidad que una casa tradicional." },
              { icon: <Clock />, title: "Entrega Rápida", desc: "4-8 semanas. Transporte incluido península." },
              { icon: <Leaf />, title: "Sostenible", desc: "Contenedores reciclados. Materiales eco." },
              { icon: <Shield />, title: "Garantía 10 años", desc: "Estructura certificada. Cumple CTE." }
            ].map((feature, i) => (
              <motion.div key={i} variants={fadeInUp} className="text-center p-6">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-emerald-400">{feature.icon}</div>
                <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-24 bg-slate-900 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}>
              <h2 className="text-4xl font-bold mb-4">¿Listo para tu hogar UNYKA?</h2>
              <p className="text-slate-400 text-lg mb-8">Nuestro equipo te contactará en menos de 24 horas.</p>
              <div className="space-y-6">
                {[
                  { icon: <Phone />, label: "Teléfono", value: "+34 900 UNYKA (89952)" },
                  { icon: <Mail />, label: "Email", value: "hola@unykahaus.com" },
                  { icon: <MapPin />, label: "Fábrica", value: "Polígono Industrial Norte, Zaragoza" }
                ].map((contact, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">{contact.icon}</div>
                    <div>
                      <div className="text-sm text-slate-400">{contact.label}</div>
                      <div className="font-medium">{contact.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={scaleIn}>
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle>Solicitar Presupuesto</CardTitle>
                  <CardDescription>Cuéntanos tu proyecto y te asesoramos sin compromiso.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nombre</Label>
                      <input id="name" value={formData.name} onChange={handleInputChange} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" placeholder="Tu nombre" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Teléfono</Label>
                      <input id="phone" value={formData.phone} onChange={handleInputChange} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" placeholder="+34 600 000 000" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <input id="email" type="email" value={formData.email} onChange={handleInputChange} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white" placeholder="tu@email.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">Modelo interesado</Label>
                    <select id="model" value={selectedModel.id} onChange={(e) => {
                      const idx = ALL_MODELS.findIndex(m => m.id === e.target.value);
                      if (idx !== -1) handleModelChange(idx);
                    }} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white">
                      {ALL_MODELS.map(model => (
                        <option key={model.id} value={model.id}>{model.name} (desde {model.priceRange[0].toLocaleString()}€)</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Mensaje</Label>
                    <textarea id="message" value={formData.message} onChange={handleInputChange} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white h-24" placeholder="Cuéntanos sobre tu proyecto..."></textarea>
                  </div>
                  <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-600" onClick={handleOrder} disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                    {isSubmitting ? "Enviando..." : "Enviar Solicitud"}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-lg flex items-center justify-center font-bold">U</div>
              <span className="font-bold">UNYKA</span>
              <span className="text-slate-500 text-sm">© 2025</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <span>Contenedor 40' HC = {CONTAINER_DIMS.usableArea}m² útiles</span>
              <span>•</span>
              <span>Desde 12.500€ · Calidad de vivienda tradicional</span>
              <span>•</span>
              <span>Fabricación en España</span>
            </div>
          </div>
        </div>
      </footer>
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        onSuccess={(u) => setUser(u)} 
      />
      <AnimatePresence>
        {isDashboardOpen && user && (
          <UserDashboard 
            user={user} 
            isAdmin={isAdmin} 
            initialTab={dashboardTab}
            onClose={() => setIsDashboardOpen(false)} 
            onLogout={handleLogout} 
          />
        )}
      </AnimatePresence>




      <Toaster position="top-center" theme="dark" />
    </div>
  );
}
