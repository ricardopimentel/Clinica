import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Plus, MessageSquare, RefreshCw, Calendar, Clock, CheckCircle, XCircle, Gift, RotateCw, TrendingUp, DollarSign, Activity, Heart, LayoutDashboard } from 'lucide-react';
import { APPOINTMENTS } from '../data';
import { Appointment, Client, Attendance } from '../types';
import { collection, getDocs, addDoc, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const AdminDashboard: React.FC = () => {
  const { systemUser } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [birthdays, setBirthdays] = useState<Client[]>([]);
  const [returns, setReturns] = useState<Attendance[]>([]);
  const [clientsMap, setClientsMap] = useState<Record<string, Client>>({});
  
  // Financial Dashboard State
  const [financials, setFinancials] = useState({
      revenue: 0,
      count: 0,
      avgTicket: 0,
      dailyData: [] as { name: string, value: number }[],
      comparisonData: [] as { day: string, currentRevenue: number, previousRevenue: number, currentCount: number, previousCount: number }[]
  });
  const [recentActivity, setRecentActivity] = useState<Attendance[]>([]);
  const [comparisonMetric, setComparisonMetric] = useState<'revenue' | 'count'>('revenue');

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Appointments
      const appSnapshot = await getDocs(collection(db, 'appointments'));
      const appList: Appointment[] = appSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Appointment));
      setAppointments(appList);

      // Fetch Clients
      const clientSnapshot = await getDocs(collection(db, 'clients'));
      const clientList = clientSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
      
      // Map for easy lookup
      const cMap: Record<string, Client> = {};
      clientList.forEach(c => cMap[c.id] = c);
      setClientsMap(cMap);

      // Birthdays Logic
      const today = new Date();
      const currentDay = today.getDate();
      const currentMonth = today.getMonth() + 1; // 0-indexed
      
      const birthdayList = clientList.filter(client => {
          if (!client.birthDate) return false;
          const [_, month, day] = client.birthDate.split('-').map(Number);
          return day === currentDay && month === currentMonth;
      });
      setBirthdays(birthdayList);

      // Returns Logic
      const attSnapshot = await getDocs(collection(db, 'attendances'));
      const allAttendances = attSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
      
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      const nextWeekStr = nextWeek.toISOString().split('T')[0]; // YYYY-MM-DD
      const todayStr = new Date().toISOString().split('T')[0];

      const returnList = allAttendances.filter(att => {
        if (!att.returnDate) return false;
        // Include if date is defined AND (<= nextWeek)
        // This implicitly includes all past dates (Overdue) and next 7 days
        return att.returnDate <= nextWeekStr;
      }).sort((a,b) => (a.returnDate || '').localeCompare(b.returnDate || ''));

      setReturns(returnList);

      // --- Financials & Activity Logic ---
      const currentYear = today.getFullYear();
      
      // Filter for Current Month
      const monthlyAttendances = allAttendances.filter(att => {
          const [y, m] = att.date.split('-').map(Number);
          return y === currentYear && m === currentMonth; // currentMonth is 1-indexed from above
      });

      const revenue = monthlyAttendances.reduce((acc, curr) => acc + (Number(curr.finalValue) || Number(curr.value) || 0), 0);
      const count = monthlyAttendances.length;
      const avgTicket = count > 0 ? revenue / count : 0;

      // Daily Data for Chart
      const dailyMap: Record<number, number> = {};
      monthlyAttendances.forEach(att => {
          const [_, __, d] = att.date.split('-').map(Number);
          dailyMap[d] = (dailyMap[d] || 0) + (Number(att.finalValue) || Number(att.value) || 0);
      });

      // Fill missing days up to today? Or just existing days? Let's show existing days sorted.
      const dailyData = Object.keys(dailyMap).map(d => ({
          name: d.padStart(2, '0'),
          value: dailyMap[Number(d)]
      })).sort((a,b) => a.name.localeCompare(b.name));

      // --- Comparison Logic (Last 30 vs Previous 30) ---
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(today.getDate() - 60);

      const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];
      const sixtyDaysAgoStr = sixtyDaysAgo.toISOString().split('T')[0];
      // todayStr is already defined above

      const currentPeriod = allAttendances.filter(att => att.date > thirtyDaysAgoStr && att.date <= todayStr);
      const previousPeriod = allAttendances.filter(att => att.date > sixtyDaysAgoStr && att.date <= thirtyDaysAgoStr);

      // Group by "Day Offset" (0 to 29)
      const comparisonMap: Record<number, { currentRev: number, prevRev: number, currentCount: number, prevCount: number }> = {};
      
      // Initialize map
      for (let i = 0; i < 30; i++) {
          comparisonMap[i] = { currentRev: 0, prevRev: 0, currentCount: 0, prevCount: 0 };
      }

      currentPeriod.forEach(att => {
          const diffTime = new Date(att.date).getTime() - thirtyDaysAgo.getTime();
          const dayIndex = Math.floor(diffTime / (1000 * 60 * 60 * 24)); // 0 to 29 roughly
          if (comparisonMap[dayIndex]) {
             const val = (Number(att.finalValue) || Number(att.value) || 0);
             comparisonMap[dayIndex].currentRev += val;
             comparisonMap[dayIndex].currentCount += 1;
          }
      });

      previousPeriod.forEach(att => {
          const diffTime = new Date(att.date).getTime() - sixtyDaysAgo.getTime();
          const dayIndex = Math.floor(diffTime / (1000 * 60 * 60 * 24)); // 0 to 29 roughly
          if (comparisonMap[dayIndex]) {
             const val = (Number(att.finalValue) || Number(att.value) || 0);
             comparisonMap[dayIndex].prevRev += val;
             comparisonMap[dayIndex].prevCount += 1;
          }
      });

      const comparisonData = Object.keys(comparisonMap).map(i => ({
          day: `Dia ${Number(i) + 1}`,
          currentRevenue: comparisonMap[Number(i)].currentRev,
          previousRevenue: comparisonMap[Number(i)].prevRev,
          currentCount: comparisonMap[Number(i)].currentCount,
          previousCount: comparisonMap[Number(i)].prevCount,
      }));


      setFinancials({ revenue, count, avgTicket, dailyData, comparisonData });

      // Recent Activity (Top 5 most recent globally)
      const recent = [...allAttendances]
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
        .slice(0, 5);
      setRecentActivity(recent);


    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
      if (!window.confirm("Popular agendamentos? Usar para testar.")) return;
      setLoading(true);
      try {
        for (const item of APPOINTMENTS) {
          const { id, ...data } = item;
          await addDoc(collection(db, 'appointments'), data);
        }
        await fetchData();
      } catch (e) {
          console.error(e);
      } finally {
          setLoading(false);
      }
  };

  // Stats Logic
  const total = appointments.length;
  const pending = appointments.filter(a => a.status === 'Pendente').length;
  const confirmed = appointments.filter(a => a.status === 'Confirmado').length;
  const cancelled = appointments.filter(a => a.status === 'Cancelado').length;
  
  // Data for Charts
  const statusData = [
    { name: 'Pendente', value: pending },
    { name: 'Confirmado', value: confirmed },
    { name: 'Cancelado', value: cancelled },
  ].filter(d => d.value > 0);

  // Group by Procedure
  const proceduresCount: Record<string, number> = {};
  appointments.forEach(a => {
      proceduresCount[a.procedure] = (proceduresCount[a.procedure] || 0) + 1;
  });
  const procedureData = Object.keys(proceduresCount).map(key => ({
      name: key.length > 15 ? key.substring(0, 15) + '...' : key,
      fullTitle: key,
      count: proceduresCount[key]
  }));

  return (
    <div className="p-4 md:p-8 lg:px-12 lg:py-10">
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Page Heading */}
            <div className="flex flex-col items-center justify-center mb-8 text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">Dashboard Administrativo</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base">
                    Veja informações importantes para auxiliar no gerenciamento
                </p>
                
                {appointments.length === 0 && !loading && (
                    <button onClick={handleSeed} className="mt-4 flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                        <RefreshCw size={18} />
                        Popular
                    </button>
                )}
            </div>

            </div>

            {/* Financial Dashboard Section */}
            <div className="space-y-6">
                {systemUser?.role === 'admin' && (
                <>
                <div className="flex items-center gap-2">
                    <TrendingUp className="text-gray-400" size={20} />
                    <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white uppercase tracking-wider">Visão Financeira (Mês Atual)</h3>
                </div>

                {/* Financial Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gradient-to-br from-green-500 to-emerald-700 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                        <div className="relative z-10">
                            <p className="text-green-100 font-medium text-sm uppercase tracking-wider mb-1">Faturamento Mensal</p>
                            <p className="text-3xl font-bold">
                                <AnimatedCounter 
                                    value={financials.revenue} 
                                    formatter={(val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)} 
                                />
                            </p>
                        </div>
                        <div className="absolute right-4 bottom-4 opacity-20">
                            <DollarSign size={64} />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Atendimentos</p>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{financials.count}</p>
                            <p className="text-xs text-gray-400 mt-1">Neste mês</p>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                            <CheckCircle size={24} />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Ticket Médio</p>
                            <p className="text-3xl font-bold text-purple-600">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(financials.avgTicket)}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">Por atendimento</p>
                        </div>
                        <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                            <TrendingUp size={24} />
                        </div>
                    </div>
                </div>

                {/* Chart and Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Daily Revenue Chart */}
                    <div className="lg:col-span-2 bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                        <h4 className="text-sm font-bold text-gray-500 uppercase mb-6">Receita Diária (Evolução)</h4>
                        <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={financials.dailyData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <XAxis dataKey="name" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                                    <YAxis tick={{fontSize: 12}} tickLine={false} axisLine={false} tickFormatter={(value) => `R$${value}`} />
                                    <Tooltip 
                                        formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Recent Activity List */}
                    <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-sm font-bold text-gray-500 uppercase">Últimas Atividades</h4>
                            <Activity size={16} className="text-gray-400" />
                        </div>
                        <div className="space-y-4">
                            {recentActivity.map((att) => (
                                <div key={att.id} className="flex items-center gap-3 pb-3 border-b border-gray-50 dark:border-gray-800 last:border-0 last:pb-0">
                                    <div className="h-8 w-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-300">
                                        {att.clientName.charAt(0)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{att.clientName}</p>
                                        <p className="text-xs text-gray-500 truncate">{att.procedure}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-green-600">
                                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(att.finalValue || att.value || 0)}
                                        </p>
                                        <p className="text-[10px] text-gray-400">{new Date(att.date + 'T12:00:00').toLocaleDateString('pt-BR').slice(0, 5)}</p>
                                    </div>
                                </div>
                            ))}
                            {recentActivity.length === 0 && (
                                <p className="text-center text-gray-400 text-sm py-4">Nenhuma atividade recente.</p>
                            )}
                        </div>
                    </div>

                    {/* Comparison Chart (Last 30 vs Prev 30) */}
                    <div className="lg:col-span-3 bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm mt-6">
                        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                            <h4 className="text-sm font-bold text-gray-500 uppercase">Comparativo (Últimos 30 dias vs Anterior)</h4>
                            
                            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                                <button 
                                    onClick={() => setComparisonMetric('revenue')}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                                        comparisonMetric === 'revenue' 
                                        ? 'bg-white dark:bg-[#1e1a14] text-gray-900 dark:text-white shadow-sm' 
                                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    }`}
                                >
                                    Faturamento
                                </button>
                                <button 
                                    onClick={() => setComparisonMetric('count')}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                                        comparisonMetric === 'count' 
                                        ? 'bg-white dark:bg-[#1e1a14] text-gray-900 dark:text-white shadow-sm' 
                                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    }`}
                                >
                                    Atendimentos
                                </button>
                            </div>

                            <div className="flex gap-4">
                                <div className="flex items-center gap-2 text-xs">
                                    <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Atual
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                    <span className="w-3 h-3 rounded-full bg-gray-300"></span> Anterior
                                </div>
                            </div>
                        </div>
                        <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={financials.comparisonData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <XAxis dataKey="day" hide />
                                    <YAxis 
                                        tick={{fontSize: 12}} 
                                        tickLine={false} 
                                        axisLine={false} 
                                        tickFormatter={(value) => comparisonMetric === 'revenue' ? `R$${value}` : value} 
                                    />
                                    <Tooltip 
                                        formatter={(value: number) => comparisonMetric === 'revenue' 
                                            ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
                                            : value
                                        }
                                        labelStyle={{ color: '#666' }}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Line 
                                        type="monotone" 
                                        dataKey={comparisonMetric === 'revenue' ? 'currentRevenue' : 'currentCount'} 
                                        name="Atual"
                                        stroke="#10b981" 
                                        strokeWidth={3} 
                                        dot={false} 
                                        activeDot={{ r: 6 }} 
                                        animationDuration={500}
                                    />
                                    <Line 
                                        type="monotone" 
                                        dataKey={comparisonMetric === 'revenue' ? 'previousRevenue' : 'previousCount'} 
                                        name="Anterior"
                                        stroke="#cbd5e1" 
                                        strokeWidth={2} 
                                        strokeDasharray="5 5" 
                                        dot={false} 
                                        animationDuration={500}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                </>
                )}

            {/* Appointments Section Header */}
            <div className="flex items-center gap-2 mt-10 mb-2 border-t border-gray-100 dark:border-gray-800 pt-8">
                <Calendar className="text-gray-400" size={20} />
                <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white uppercase tracking-wider">Visão Geral de Agendamentos</h3>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Total</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{total}</p>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Calendar size={24} />
                    </div>
                </div>
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Pendentes</p>
                        <p className="text-3xl font-bold text-yellow-600">{pending}</p>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-yellow-50 text-yellow-600 flex items-center justify-center">
                        <Clock size={24} />
                    </div>
                </div>
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Confirmados</p>
                        <p className="text-3xl font-bold text-green-600">{confirmed}</p>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
                        <CheckCircle size={24} />
                    </div>
                </div>
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">Cancelados</p>
                        <p className="text-3xl font-bold text-red-600">{cancelled}</p>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                        <XCircle size={24} />
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Appointments by Procedure */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                    <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white mb-6">Agendamentos por Procedimento</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={procedureData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#d4af37" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Status Distribution */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                    <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white mb-6">Status das Solicitações</h3>
                    <div className="h-[300px] w-full flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Relationship Section Header */}
            {systemUser?.role !== 'profissional' && (
            <>
            <div className="flex items-center gap-2 mt-10 mb-2 border-t border-gray-100 dark:border-gray-800 pt-8">
                <Heart className="text-gray-400" size={20} />
                <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white uppercase tracking-wider">Relacionamento e Fidelização</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Birthdays Section */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-pink-100 text-pink-600 p-2 rounded-lg">
                            <Gift size={20} />
                        </div>
                        <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white">Aniversariantes do Dia</h3>
                    </div>
                    {birthdays.length > 0 ? (
                        <div className="flex flex-col gap-4">
                            {birthdays.map((client) => (
                                <div key={client.id} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-gray-800">
                                    <div className="h-10 w-10 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 font-bold text-sm">
                                        {client.name.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">{client.name}</p>
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Gift size={12} />
                                            <span>{new Date().toLocaleDateString('pt-BR')}</span>
                                        </div>
                                    </div>
                                    <a 
                                        href={`https://wa.me/${client.phone.replace(/\D/g, '')}?text=Parabéns ${client.name}! O Instituto Hanna Pimentel deseja um feliz aniversário!`} 
                                        target="_blank" 
                                        rel="noreferrer"
                                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                        title="Enviar Parabéns"
                                    >
                                        <MessageSquare size={18} />
                                    </a>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <p>Nenhum aniversariante hoje.</p>
                        </div>
                    )}
                </div>

                {/* Next Returns Section */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-purple-100 text-purple-600 p-2 rounded-lg">
                            <RotateCw size={20} />
                        </div>
                        <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-white">Próximos Retornos Sugeridos</h3>
                    </div>
                    {returns.length > 0 ? (
                        <div className="flex flex-col gap-4">
                            {returns.map((att) => {
                                 const todayStr = new Date().toISOString().split('T')[0];
                                 const isOverdue = (att.returnDate || '') < todayStr;
                                 const client = clientsMap[att.clientId];
                                 const phone = client?.phone || '';

                                 return (
                                    <div key={att.id} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-gray-800">
                                        <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${isOverdue ? 'bg-red-100 text-red-600' : 'bg-purple-100 text-purple-600'}`}>
                                            {att.clientName.charAt(0)}
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-gray-900 dark:text-white">{att.clientName}</p>
                                            <div className={`flex items-center gap-2 text-xs font-medium ${isOverdue ? 'text-red-500' : 'text-gray-500'}`}>
                                                <Calendar size={12} />
                                                <span>Retorno: {att.returnDate ? new Date(att.returnDate + 'T12:00:00').toLocaleDateString('pt-BR') : 'N/A'}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            <a 
                                                href={`https://wa.me/${phone.replace(/\D/g, '')}?text=Olá ${att.clientName}! Gostaríamos de lembrar do seu retorno sugerido para ${att.returnDate ? new Date(att.returnDate + 'T12:00:00').toLocaleDateString('pt-BR') : ''}. Vamos agendar?`} 
                                                target="_blank" 
                                                rel="noreferrer"
                                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                                title="Entrar em contato"
                                            >
                                                <MessageSquare size={18} />
                                            </a>
                                            <button 
                                                onClick={() => navigate('/admin/agenda', { state: { selectedClientId: att.clientId } })}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                title="Agendar Retorno"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                    </div>
                                 );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <p>Nenhum retorno previsto para esta semana.</p>
                        </div>
                    )}
                </div>
            </div>
            </>
            )}


        </div>
    </div>
  );
};

export default AdminDashboard;