import React, { useState, useEffect } from 'react';
import { Filter, MessageSquare, Check, X, Calendar } from 'lucide-react';
import { Appointment } from '../types';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

const AdminRequests: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pendente' | 'Confirmado' | 'Cancelado'>('Pendente');

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (statusFilter === 'Todos') {
        setFilteredAppointments(appointments);
    } else {
        setFilteredAppointments(appointments.filter(app => app.status === statusFilter));
    }
  }, [statusFilter, appointments]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'appointments'));
      const list: Appointment[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Appointment));
      // Sort by date descending (newest first)
      list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setAppointments(list);
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const [selectedRequest, setSelectedRequest] = useState<Appointment | null>(null);
  const [confirmDate, setConfirmDate] = useState('');
  const [confirmTime, setConfirmTime] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openConfirmModal = (app: Appointment) => {
      setSelectedRequest(app);
      setConfirmDate(new Date().toISOString().split('T')[0]); // Default to today
      setConfirmTime('09:00');
      setIsModalOpen(true);
  };

  const handleConfirm = async () => {
      if (!selectedRequest || !confirmDate || !confirmTime) {
          alert("Por favor, selecione data e horário.");
          return;
      }

      try {
          const docRef = doc(db, 'appointments', selectedRequest.id);
          await updateDoc(docRef, { 
              status: 'Confirmado',
              scheduledDate: confirmDate,
              scheduledTime: confirmTime
          });
          
          setAppointments(prev => prev.map(app => 
            app.id === selectedRequest.id ? { 
                ...app, 
                status: 'Confirmado',
                scheduledDate: confirmDate,
                scheduledTime: confirmTime
            } : app
          ));
          setIsModalOpen(false);
          setSelectedRequest(null);
      } catch (error) {
          console.error("Error confirming:", error);
          alert("Erro ao confirmar agendamento.");
      }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja cancelar esta solicitação?")) return;
    try {
        const docRef = doc(db, 'appointments', id);
        await updateDoc(docRef, { status: 'Cancelado' });
        setAppointments(prev => prev.map(app => 
            app.id === id ? { ...app, status: 'Cancelado' } : app
        ));
    } catch (error) {
        console.error("Error cancelling:", error);
    }
  };

  const handleWhatsApp = (app: Appointment) => {
      const phone = app.whatsapp.replace(/\D/g, '');
      const message = `Olá ${app.clientName}, recebemos sua solicitação para o procedimento *${app.procedure}*. Podemos confirmar o agendamento?`;
      const url = `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
  };

  return (
    <div className="p-4 md:p-8 lg:px-12 lg:py-10">
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col items-center justify-center text-center mb-8">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">Gerenciar Solicitações</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base max-w-2xl">
                    Avalie e responda aos agendamentos pendentes.
                </p>
                
                <div className="mt-6 relative">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as any)}
                        className="appearance-none pl-10 pr-8 py-2 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                    >
                        <option value="Pendente">Pendentes</option>
                        <option value="Confirmado">Confirmados</option>
                        <option value="Cancelado">Cancelados</option>
                        <option value="Todos">Todos</option>
                    </select>
                    <Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
            </div>

            <div className="bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                                {['Data', 'Nome', 'WhatsApp', 'Procedimento', 'Período', 'Status', 'Ações'].map((h, i) => (
                                    <th key={i} className={`px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider ${h === 'Ações' ? 'text-right' : ''}`}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                             {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                                        Carregando...
                                    </td>
                                </tr>
                            ) : filteredAppointments.length > 0 ? (
                                filteredAppointments.map((app) => (
                                    <tr key={app.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">{app.date}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                                    app.clientInitials ? 'bg-primary/20 text-primary' : 'bg-gray-200 text-gray-700'
                                                }`}>
                                                    {app.clientInitials || app.clientName[0]}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{app.clientName}</span>
                                                    <span className="text-xs text-gray-400 lg:hidden">{app.procedure}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300 font-mono">{app.whatsapp}</td>
                                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300 font-medium">{app.procedure}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{app.period}</td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                                                app.status === 'Pendente' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                                                app.status === 'Confirmado' ? 'bg-green-100 text-green-800 border-green-200' :
                                                app.status === 'Cancelado' ? 'bg-red-100 text-red-800 border-red-200' :
                                                'bg-gray-100 text-gray-800 border-gray-200'
                                            }`}>
                                                {app.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {app.status === 'Pendente' ? (
                                                <div className="flex items-center justify-end gap-2">
                                                    <button 
                                                        onClick={() => handleWhatsApp(app)}
                                                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Conversar no WhatsApp"
                                                    >
                                                        <MessageSquare size={18} />
                                                    </button>
                                                    
                                                    <button 
                                                        onClick={() => openConfirmModal(app)}
                                                        className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                                        title="Confirmar"
                                                    >
                                                        <Check size={18} />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleCancel(app.id)}
                                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Cancelar"
                                                    >
                                                        <X size={18} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-end">
                                                    <span className="text-xs text-gray-400">
                                                        {app.status === 'Confirmado' ? 'Agendado' : 'Encerrado'}
                                                    </span>
                                                    {app.scheduledDate && (
                                                        <div className="flex items-center gap-1 text-[10px] text-gray-500 mt-1">
                                                            <Calendar size={10} />
                                                            {new Date(app.scheduledDate).toLocaleDateString('pt-BR')} {app.scheduledTime}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                                        Nenhum agendamento encontrado para este filtro.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        {/* Confirmation Modal */}
        {isModalOpen && selectedRequest && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="bg-white dark:bg-[#1e1a14] rounded-2xl w-full max-w-sm p-6 shadow-xl animate-in fade-in zoom-in duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            Confirmar Agendamento
                        </h2>
                        <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                            <X size={24} />
                        </button>
                    </div>
                    
                    <div className="mb-6 space-y-4">
                        <div className="bg-gray-50 dark:bg-white/5 p-3 rounded-lg text-sm text-gray-600 dark:text-gray-300">
                            Confirme o horário para <strong>{selectedRequest.clientName}</strong> realizar <strong>{selectedRequest.procedure}</strong>.
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data</label>
                            <input 
                                type="date"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:ring-2 focus:ring-primary/20"
                                value={confirmDate}
                                onChange={(e) => setConfirmDate(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Horário</label>
                            <input 
                                type="time"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:ring-2 focus:ring-primary/20"
                                value={confirmTime}
                                onChange={(e) => setConfirmTime(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                            <button onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors">
                            Cancelar
                        </button>
                        <button onClick={handleConfirm} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-semibold">
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default AdminRequests;
