import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, User, FileText, Settings, LogOut, Shield, Megaphone, 
  Palette, Users, Loader2, Trash2, CheckCircle, Clock, 
  TrendingUp, DollarSign, Activity, Mail, Phone, MapPin, Edit3, Check
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { toast } from 'sonner';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, Legend 
} from 'recharts';

interface UserDashboardProps {
  user: any;
  isAdmin: boolean;
  initialTab?: string;
  onClose: () => void;
  onLogout: () => void;
}

export function UserDashboard({ user, isAdmin, initialTab = 'profile', onClose, onLogout }: UserDashboardProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [leads, setLeads] = useState<any[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'quotes' || activeTab === 'admin_leads' || activeTab === 'admin_marketing') {
      fetchLeads();
    }
  }, [activeTab]);

  const fetchLeads = async () => {
    setLoadingLeads(true);
    try {
      let query = supabase.from('leads').select('*').order('created_at', { ascending: false });
      
      if (!isAdmin) {
        query = query.eq('email', user.email);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      setLeads(data || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
      toast.error('Error al cargar los presupuestos');
    } finally {
      setLoadingLeads(false);
    }
  };

  const handleUpdateLeadStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      const { error } = await supabase
        .from('leads')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Estado actualizado correctamente');
      setLeads(leads.map(l => l.id === id ? { ...l, status: newStatus } : l));
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Error al actualizar el estado. Verifica los permisos RLS.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateLeadNotes = async (id: string, notes: string) => {
    setUpdatingId(id);
    try {
      const { error } = await supabase
        .from('leads')
        .update({ notes: notes })
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Notas guardadas');
      setLeads(leads.map(l => l.id === id ? { ...l, notes: notes } : l));
    } catch (error) {
      console.error('Error updating notes:', error);
      toast.error('Error al guardar las notas.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este presupuesto? Esta acción no se puede deshacer.')) return;
    
    setUpdatingId(id);
    try {
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Presupuesto eliminado');
      setLeads(leads.filter(l => l.id !== id));
    } catch (error) {
      console.error('Error deleting lead:', error);
      toast.error('Error al eliminar el presupuesto. Verifica los permisos RLS.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResetPassword = async () => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      toast.success('Correo de restablecimiento enviado. Revisa tu bandeja de entrada.');
    } catch (error: any) {
      toast.error(error.message || 'Error al enviar el correo.');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Mi Perfil', icon: <User className="w-4 h-4" /> },
    { id: 'quotes', label: 'Mis Presupuestos', icon: <FileText className="w-4 h-4" /> },
    { id: 'settings', label: 'Configuración', icon: <Settings className="w-4 h-4" /> },
  ];

  const adminTabs = [
    { id: 'admin_leads', label: 'Gestión CRM', icon: <Users className="w-4 h-4" /> },
    { id: 'admin_marketing', label: 'Marketing & KPIs', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'admin_design', label: 'Catálogo Web', icon: <Palette className="w-4 h-4" /> },
  ];

  // Marketing Analytics Data
  const marketingData = useMemo(() => {
    const totalLeads = leads.length;
    const totalRevenue = leads.reduce((sum, l) => sum + (Number(l.price) || 0), 0);
    const avgRevenue = totalLeads > 0 ? totalRevenue / totalLeads : 0;
    
    // Group by model
    const byModel = leads.reduce((acc, l) => {
      const model = l.model_id || 'Desconocido';
      acc[model] = (acc[model] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const chartData = Object.keys(byModel).map(key => ({
      name: key,
      cantidad: byModel[key]
    }));

    // Group by status
    const byStatus = leads.reduce((acc, l) => {
      const status = l.status || 'nuevo';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
    const pieData = Object.keys(byStatus).map((key, index) => ({
      name: key.toUpperCase(),
      value: byStatus[key],
      color: COLORS[index % COLORS.length]
    }));

    return { totalLeads, totalRevenue, avgRevenue, chartData, pieData };
  }, [leads]);

  const getStatusBadge = (status?: string) => {
    switch(status?.toLowerCase()) {
      case 'contactado': return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">Contactado</Badge>;
      case 'en proceso': return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">En Proceso</Badge>;
      case 'cerrado': return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Cerrado</Badge>;
      case 'descartado': return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Descartado</Badge>;
      default: return <Badge className="bg-slate-500/20 text-slate-300 border-slate-500/30">Nuevo</Badge>;
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Información Personal</h3>
              <p className="text-slate-400">Tus datos de cuenta y preferencias.</p>
            </div>
            <div className="grid gap-6 max-w-2xl">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardContent className="pt-6 space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-slate-300">Email de acceso</Label>
                    <Input id="email" value={user?.email || ''} disabled className="bg-slate-950 border-slate-800 text-slate-300" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="role" className="text-slate-300">Nivel de Cuenta</Label>
                    <div>
                      <Badge variant="outline" className={isAdmin ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm" : "text-slate-400 border-slate-700 px-3 py-1 text-sm"}>
                        {isAdmin ? "Administrador del Sistema" : "Cliente Registrado"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case 'quotes':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Mis Presupuestos</h3>
              <p className="text-slate-400">Historial de presupuestos solicitados.</p>
            </div>
            
            {loadingLeads ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
              </div>
            ) : leads.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-800 rounded-xl bg-slate-900/20">
                <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-slate-300 mb-2">No tienes presupuestos</h4>
                <p className="text-slate-500">Explora nuestro catálogo y solicita un presupuesto sin compromiso.</p>
                <Button onClick={onClose} className="mt-6 bg-emerald-600 hover:bg-emerald-500 text-white">
                  Ver Catálogo
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {leads.map((lead) => (
                  <Card key={lead.id} className="bg-slate-900/80 border-slate-800 hover:border-slate-700 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-emerald-400 text-xl">{lead.model_id}</CardTitle>
                          <CardDescription className="text-slate-400 mt-1">Variante: {lead.variant_id}</CardDescription>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {getStatusBadge(lead.status)}
                          <span className="text-xs text-slate-500">{new Date(lead.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="mt-4 pt-4 border-t border-slate-800">
                        <span className="text-slate-500 block text-sm mb-1">Precio Estimado</span>
                        <span className="text-white font-bold text-2xl">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(lead.price)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case 'settings':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Configuración</h3>
              <p className="text-slate-400">Ajustes de seguridad y preferencias.</p>
            </div>
            <Card className="bg-slate-900/50 border-slate-800 max-w-2xl">
              <CardHeader>
                <CardTitle className="text-lg text-slate-200">Seguridad de la Cuenta</CardTitle>
                <CardDescription>Gestiona tu contraseña y métodos de acceso.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-slate-200">Contraseña</h4>
                    <p className="text-xs text-slate-500 mt-1">Te enviaremos un enlace seguro para cambiarla.</p>
                  </div>
                  <Button onClick={handleResetPassword} variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                    Restablecer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'admin_leads':
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-white tracking-tight">Gestión CRM</h3>
                <p className="text-slate-400">Administración de clientes y presupuestos ({leads.length} totales).</p>
              </div>
              <Button onClick={fetchLeads} variant="outline" size="sm" className="border-slate-700 text-slate-300">
                <Activity className="w-4 h-4 mr-2" /> Actualizar Datos
              </Button>
            </div>
            
            {loadingLeads ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
              </div>
            ) : leads.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
                <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No hay leads registrados en el sistema.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {leads.map((lead) => (
                  <Card key={lead.id} className="bg-slate-900/80 border-slate-800 overflow-hidden">
                    <div className="flex flex-col lg:flex-row">
                      {/* Info principal */}
                      <div className="p-6 flex-1 border-b lg:border-b-0 lg:border-r border-slate-800">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="text-lg font-bold text-white flex items-center gap-2">
                              {lead.name}
                              {getStatusBadge(lead.status)}
                            </h4>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                              <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {lead.email}</span>
                              <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {lead.phone}</span>
                            </div>
                          </div>
                          <span className="text-xs text-slate-500 bg-slate-950 px-2 py-1 rounded-md border border-slate-800">
                            {new Date(lead.created_at).toLocaleString()}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm bg-slate-950/50 p-4 rounded-lg border border-slate-800/50">
                          <div>
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Modelo Solicitado</span>
                            <span className="text-emerald-400 font-medium">{lead.model_id}</span>
                            <span className="text-slate-400 ml-2 text-xs">({lead.variant_id})</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Presupuesto</span>
                            <span className="text-white font-bold">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(lead.price)}</span>
                          </div>
                        </div>

                        {lead.message && (
                          <div className="mt-4 text-sm text-slate-300">
                            <span className="text-slate-500 block text-xs uppercase tracking-wider mb-1">Mensaje del cliente</span>
                            <p className="bg-slate-950 p-3 rounded-md border border-slate-800 italic">"{lead.message}"</p>
                          </div>
                        )}
                      </div>

                      {/* Panel de acciones Admin */}
                      <div className="p-6 w-full lg:w-80 bg-slate-950/30 flex flex-col gap-4">
                        <div>
                          <Label className="text-xs text-slate-500 uppercase tracking-wider mb-2 block">Estado del Lead</Label>
                          <select 
                            className="w-full bg-slate-900 border border-slate-700 text-sm text-slate-200 rounded-md p-2 focus:ring-emerald-500 focus:border-emerald-500"
                            value={lead.status || 'nuevo'}
                            onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value)}
                            disabled={updatingId === lead.id}
                          >
                            <option value="nuevo">Nuevo</option>
                            <option value="contactado">Contactado</option>
                            <option value="en proceso">En Proceso</option>
                            <option value="cerrado">Cerrado (Venta)</option>
                            <option value="descartado">Descartado</option>
                          </select>
                        </div>

                        <div className="flex-1 flex flex-col">
                          <Label className="text-xs text-slate-500 uppercase tracking-wider mb-2 block">Notas Internas</Label>
                          <Textarea 
                            className="flex-1 min-h-[80px] bg-slate-900 border-slate-700 text-sm resize-none" 
                            placeholder="Añadir notas sobre la llamada o seguimiento..."
                            defaultValue={lead.notes || ''}
                            onBlur={(e) => {
                              if (e.target.value !== lead.notes) {
                                handleUpdateLeadNotes(lead.id, e.target.value);
                              }
                            }}
                          />
                          <p className="text-[10px] text-slate-500 mt-1 text-right">Se guarda al salir del campo</p>
                        </div>

                        <div className="pt-4 border-t border-slate-800 mt-auto">
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            className="w-full bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20"
                            onClick={() => handleDeleteLead(lead.id)}
                            disabled={updatingId === lead.id}
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Eliminar Lead
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case 'admin_marketing':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Marketing & KPIs</h3>
              <p className="text-slate-400">Métricas de rendimiento del catálogo y conversiones.</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-slate-900/80 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-slate-400 font-medium">Total Leads</h4>
                    <div className="p-2 bg-blue-500/10 rounded-lg"><Users className="w-5 h-5 text-blue-400" /></div>
                  </div>
                  <p className="text-4xl font-bold text-white">{marketingData.totalLeads}</p>
                  <p className="text-sm text-slate-500 mt-2">Presupuestos solicitados</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/80 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-slate-400 font-medium">Volumen Potencial</h4>
                    <div className="p-2 bg-emerald-500/10 rounded-lg"><DollarSign className="w-5 h-5 text-emerald-400" /></div>
                  </div>
                  <p className="text-4xl font-bold text-white">
                    {new Intl.NumberFormat('es-ES', { notation: "compact", compactDisplay: "short", style: 'currency', currency: 'EUR' }).format(marketingData.totalRevenue)}
                  </p>
                  <p className="text-sm text-slate-500 mt-2">Suma de todos los presupuestos</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/80 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-slate-400 font-medium">Ticket Medio</h4>
                    <div className="p-2 bg-purple-500/10 rounded-lg"><TrendingUp className="w-5 h-5 text-purple-400" /></div>
                  </div>
                  <p className="text-4xl font-bold text-white">
                    {new Intl.NumberFormat('es-ES', { notation: "compact", compactDisplay: "short", style: 'currency', currency: 'EUR' }).format(marketingData.avgRevenue)}
                  </p>
                  <p className="text-sm text-slate-500 mt-2">Valor promedio por lead</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-200">Demanda por Modelo</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={marketingData.chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="name" stroke="#64748b" tick={{fill: '#64748b'}} />
                        <YAxis stroke="#64748b" tick={{fill: '#64748b'}} allowDecimals={false} />
                        <RechartsTooltip 
                          cursor={{fill: '#1e293b'}}
                          contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff'}}
                        />
                        <Bar dataKey="cantidad" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/80 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-200">Estado del Embudo (Funnel)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full flex items-center justify-center">
                    {marketingData.pieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={marketingData.pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {marketingData.pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff'}} />
                          <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <p className="text-slate-500">No hay datos suficientes</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case 'admin_design':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Catálogo Web</h3>
              <p className="text-slate-400">Gestión de la oferta de modelos modulares.</p>
            </div>
            
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Palette className="w-8 h-8 text-slate-400" />
                </div>
                <h4 className="text-xl font-medium text-white mb-2">Catálogo Hardcoded</h4>
                <p className="text-slate-400 max-w-md mx-auto mb-6">
                  Actualmente, los modelos 3D y sus variantes están definidos directamente en el código fuente para garantizar el máximo rendimiento y la integración con el visor 3D.
                </p>
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-left max-w-xl mx-auto">
                  <p className="text-sm text-slate-300 font-mono">
                    Para añadir o modificar modelos, edita la constante <span className="text-emerald-400">ALL_MODELS</span> en el archivo <span className="text-emerald-400">src/App.tsx</span>.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-6"
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }} 
        animate={{ scale: 1, opacity: 1, y: 0 }} 
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-slate-950 sm:border border-slate-800 sm:rounded-2xl shadow-2xl w-full h-full sm:max-w-6xl sm:h-[90vh] flex flex-col md:flex-row overflow-hidden"
      >
        {/* Sidebar */}
        <div className="w-full md:w-72 bg-slate-900/50 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col overflow-y-auto shrink-0">
          <div className="flex items-center justify-between mb-8 px-2 pt-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-xl flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-emerald-500/20">
                {user?.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-white truncate">{user?.email}</p>
                <p className="text-xs text-emerald-400 font-medium">{isAdmin ? 'Administrador' : 'Cliente'}</p>
              </div>
            </div>
            <button onClick={onClose} className="md:hidden p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1 flex-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-3">Tu Cuenta</p>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id 
                    ? 'bg-emerald-500/15 text-emerald-400 shadow-sm' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}

            {isAdmin && (
              <>
                <div className="mt-8 mb-3 px-3 flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-emerald-500" />
                  <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Administración</p>
                </div>
                {adminTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === tab.id 
                        ? 'bg-emerald-500/15 text-emerald-400 shadow-sm' 
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-800 px-2 pb-2">
            <button
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Cerrar Sesión
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden relative bg-slate-950">
          <div className="absolute top-6 right-6 hidden md:block z-10">
            <button onClick={onClose} className="p-2.5 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-full transition-all hover:scale-105 hover:bg-slate-800">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 md:p-10">
            {renderContent()}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
