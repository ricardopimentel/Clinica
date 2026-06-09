import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, Plus, ChevronLeft, ChevronRight, User, Phone, Tag, X, Trash2, Edit } from 'lucide-react';
import { Appointment, Client, Procedure, Professional } from '../types';
import { collection, getDocs, addDoc, query, where, Timestamp, deleteDoc, updateDoc, doc, QueryConstraint } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

import { createGoogleCalendarEvent } from '../lib/googleCalendar';

const AdminAgenda: React.FC = () => {
    const { systemUser, googleAccessToken } = useAuth();
    const location = useLocation();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Initial load
    // Initial load handled in the combined useEffect below
    // useEffect(() => {
    //    fetchAppointments();
    // }, []);

    const fetchAppointments = async (validProfessionals: Professional[] = professionals) => {
        setLoading(true);
        try {
            // For simplicity, fetching all active appointments. 
            // In a real large app, we'd query by month range.
            const constraints: QueryConstraint[] = [where('status', 'in', ['Confirmado', 'Finalizado'])];

            // Filter if role is 'profissional' and linked to a professionalId
            if (systemUser?.role === 'profissional' && systemUser.professionalId) {
                // We need to fetch the professional name first or rely on IDs if stored. 
                // The Appointment type stores 'professional' as a NAME string based on previous code:
                // professional: newAppointment.professional || 'Não especificado' (from dropdown value=p.name)
                
                // WAIT: The dropdown in AdminUsers saves the ID.
                // The Appointment creation in AdminAgenda saves the NAME.
                // This is a mismatch. We need to filter by NAME here if the appointments store NAME.
                // Or update Appointment to store ID.
                
                // Let's look at how we fetch form data in lines 81-86. We have the list of professionals.
                // We can find the name matching systemUser.professionalId.
                
                // Ideally we should fix the data model to store ID, but for now let's find the name.
                // But we don't have existing professionals list here in this function scope easily without waiting for the other effect.
                
                // Let's modify the query after fetching (client side filter) OR better:
                // Move fetchAppointments to be dependent on professionals list.
            }

            // REVISED STRATEGY: 
            // 1. Fetch appointments normally.
            // 2. Filter in memory if user is professional.
            
            const q = query(collection(db, 'appointments'), ...constraints);
            const querySnapshot = await getDocs(q);
            let list: Appointment[] = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Appointment));

            if (systemUser?.role === 'profissional' && systemUser.professionalId) {
                // Find the professional name from the passed list
                const prof = validProfessionals.find(p => p.id === systemUser.professionalId);
                if (prof) {
                    list = list.filter(app => app.professional === prof.name);
                } else {
                    // If user linked to a pro that doesn't exist/not found, show nothing for safety
                    list = [];
                }
            }
            
            setAppointments(list);
        } catch (error) {
            console.error("Error fetching agenda:", error);
        } finally {
            setLoading(false);
        }
    };

    // Helper to format date locally (YYYY-MM-DD)
    const formatDateLocal = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Filter appointments for the selected date
    const selectedDateStr = formatDateLocal(selectedDate);
    const dailyAppointments = appointments.filter(app => app.scheduledDate === selectedDateStr)
        .sort((a, b) => (a.scheduledTime || '').localeCompare(b.scheduledTime || ''));

    // Calendar Helper Functions
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const days = new Date(year, month + 1, 0).getDate();
        const firstDay = new Date(year, month, 1).getDay();
        return { days, firstDay };
    };

    const changeMonth = (offset: number) => {
        const newDate = new Date(selectedDate);
        newDate.setMonth(newDate.getMonth() + offset);
        setSelectedDate(newDate);
    };

    const { days, firstDay } = getDaysInMonth(selectedDate);
    const monthName = selectedDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

    // --- Dynamic Data for Form ---
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [allClients, setAllClients] = useState<Client[]>([]); // Store all clients for instant, client-side filtering

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [procSnap, profSnap, clientSnap] = await Promise.all([
                    getDocs(collection(db, 'procedures')),
                    getDocs(collection(db, 'professionals')),
                    getDocs(collection(db, 'clients'))
                ]);

                setProcedures(procSnap.docs.map(d => ({ id: d.id, ...d.data() } as Procedure)));
                const profList = profSnap.docs.map(d => ({ id: d.id, ...d.data() } as Professional));
                setProfessionals(profList);
                setAllClients(clientSnap.docs.map(d => ({ id: d.id, ...d.data() } as Client)));

                // Now fetch appointments with the professionals list available for filtering
                fetchAppointments(profList);

            } catch (error) {
                console.error("Error fetching form data:", error);
                setLoading(false); // Ensure loading stops in case of error
            }
        };
        fetchData();
    }, [systemUser]); // Re-run if user changes (e.g. login/logout context)

    // --- Manual Scheduling Logic ---
    const [clientSearch, setClientSearch] = useState('');
    const [foundClients, setFoundClients] = useState<Client[]>([]);
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);
    const [isSearchingClient, setIsSearchingClient] = useState(false);

    const [newAppointment, setNewAppointment] = useState({
        procedure: '',
        date: '',
        time: '',
        period: 'Manhã' as 'Manhã' | 'Tarde',
        professional: ''
    });

    // Instant Search (Client-Side Filtering)
    useEffect(() => {
        if (clientSearch.trim().length === 0) {
            setFoundClients([]);
            return;
        }

        // Filter locally from allClients with safe guards
        const term = clientSearch.toLowerCase();
        const results = allClients.filter(c => {
             const nameMatch = (c.name || '').toLowerCase().includes(term);
             const cpfMatch = (c.cpf || '').includes(term);
             return nameMatch || cpfMatch;
        });
        
        setFoundClients(results);
    }, [clientSearch, allClients]);

    // Handle Navigation State (Auto-open for specific Client)
    useEffect(() => {
        const state = location.state as { selectedClientId?: string } | null;
        if (state?.selectedClientId && allClients.length > 0 && !drawerOpen) {
            const client = allClients.find(c => c.id === state.selectedClientId);
            if (client) {
                handleClientSelect(client);
                setDrawerOpen(true);
                // Clear state to prevent re-opening on simple refreshes/switches if using specific history stack management, 
                // but for now standard behavior is fine. The user can close the modal.
            }
        }
    }, [location, allClients]);

    const handleClientSelect = (client: Client) => {
        setSelectedClient(client);
        setClientSearch(client.name);
        setFoundClients([]);
    };
    
    const handleSearchChange = (val: string) => {
        setClientSearch(val);
        if (selectedClient && val !== selectedClient.name) {
            setSelectedClient(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Tem certeza que deseja excluir este agendamento?")) return;
        try {
            await deleteDoc(doc(db, 'appointments', id));
            alert("Agendamento excluído.");
            fetchAppointments(professionals);
        } catch (error) {
            console.error("Error deleting:", error);
            alert("Erro ao excluir.");
        }
    };

    const handleEdit = (app: Appointment) => {
        setEditingId(app.id);
        setNewAppointment({
            procedure: app.procedure,
            date: app.scheduledDate || '',
            time: app.scheduledTime || '',
            period: app.period,
            professional: app.professional || ''
        });
        setClientSearch(app.clientName);
        // Try to find original client to maintain linkage
        const originalClient = allClients.find(c => c.id === app.clientId);
        if (originalClient) {
            setSelectedClient(originalClient);
        } else {
            // Fallback for manual legacy records
            setSelectedClient({ id: app.clientId || 'manual', name: app.clientName, phone: app.whatsapp, cpf: '', email: '', birthDate: '', createdAt: '' });
        }
        setDrawerOpen(true);
    };

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!newAppointment.date || !newAppointment.time || !newAppointment.procedure || !newAppointment.professional) {
                alert("Preencha data, hora, procedimento e profissional.");
                return;
            }

            // Date Validation
            const selectedDateTime = new Date(`${newAppointment.date}T${newAppointment.time}`);
            const now = new Date();
            if (selectedDateTime < now) {
                alert("Não é possível agendar para uma data ou horário que já passou.");
                return;
            }
            
            // Strict Client Validation
            if (!selectedClient) {
                alert("Por favor, pesquise e selecione um cliente cadastrado.");
                return;
            }

            const appData: Partial<Appointment> = {
                clientId: selectedClient.id,
                clientName: selectedClient.name,
                clientInitials: selectedClient.name.substring(0, 2).toUpperCase(),
                whatsapp: selectedClient.phone,
                procedure: newAppointment.procedure,
                status: 'Confirmado', // Or keep existing? For now confirm.
                date: editingId ? undefined : new Date().toLocaleDateString('pt-BR'), // Only set creation date on new
                period: newAppointment.period,
                scheduledDate: newAppointment.date,
                scheduledTime: newAppointment.time,
                professional: newAppointment.professional || 'Não especificado'
            };

            // Remove undefined keys
            Object.keys(appData).forEach(key => appData[key as keyof Appointment] === undefined && delete appData[key as keyof Appointment]);

            if (editingId) {
                await updateDoc(doc(db, 'appointments', editingId), appData);
                alert("Agendamento atualizado!");
            } else {
                await addDoc(collection(db, 'appointments'), appData);
                
                // Google Calendar Sync
                if (googleAccessToken) {
                    try {
                         // Only sync if I am creating for myself effectively?
                         // Actually, if I am connected, I probably want this creating on MY calendar.
                         // But if I am an Admin creating for a Professional, I am logged in as Admin.
                         // My token belongs to Admin.
                         // If I create an appointment for Pro X, it goes to Admin's calendar.
                         // This is "acceptable" if the Admin considers "My Calendar" as the "Clinic Calendar".
                         // However, for the Professional User case: They are logged in, they create for themselves (usually), it goes to THEIR calendar. Correct.
                         
                         const syncResult = await createGoogleCalendarEvent(googleAccessToken, {
                             ...appData,
                             date: newAppointment.date,
                             time: newAppointment.time,
                             clientPhone: selectedClient.phone
                         });
                         
                         if (syncResult) {
                             alert("Agendamento criado e sincronizado com Google Calendar!");
                         } else {
                             alert("Agendamento criado, mas falha na sincronia.");
                         }
                    } catch (syncErr: any) {
                        console.error("Sync failed", syncErr);
                        alert(`Agendamento criado localmente. Erro ao sincronizar: ${syncErr.message || JSON.stringify(syncErr)}`);
                    }
                } else {
                    alert("Agendamento criado com sucesso!");
                }
            }

            setDrawerOpen(false);
            setNewAppointment({ procedure: '', date: '', time: '', period: 'Manhã', professional: '' });
            setSelectedClient(null);
            setClientSearch('');
            setEditingId(null);
            fetchAppointments(professionals);
        } catch (error) {
            console.error("Error saving appointment:", error);
            alert("Erro ao salvar.");
        }
    };

    return (
        <div className="p-4 md:p-8 lg:px-12 lg:py-10">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                {/* Header */}
                <div className="flex flex-col items-center justify-center text-center mb-8">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">Agenda</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-base">
                        Gerencie os horários e compromissos da clínica.
                    </p>
                    <div className="mt-6">
                        <button 
                            onClick={() => {
                                setEditingId(null);
                                setClientSearch('');
                                setSelectedClient(null);
                                
                                // Auto-fill professional for 'profissional' role
                                let defaultProf = '';
                                if (systemUser?.role === 'profissional' && systemUser.professionalId) {
                                    const prof = professionals.find(p => p.id === systemUser.professionalId);
                                    if (prof) defaultProf = prof.name;
                                }

                                setNewAppointment({ procedure: '', date: selectedDateStr, time: '', period: 'Manhã', professional: defaultProf });
                                setDrawerOpen(true);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors shadow-sm"
                        >
                            <Plus size={18} />
                            Novo Agendamento
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Calendar Section */}
                    <div className="lg:col-span-1 bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm p-6 h-fit">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white capitalize">{monthName}</h3>
                            <div className="flex gap-2">
                                <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full"><ChevronLeft size={20} /></button>
                                <button onClick={() => changeMonth(1)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full"><ChevronRight size={20} /></button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500 mb-2">
                            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => <div key={day}>{day}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
                            {Array.from({ length: days }).map((_, i) => {
                                const day = i + 1;
                                const currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day);
                                const dateStr = formatDateLocal(currentDate);
                                const hasApps = appointments.some(app => app.scheduledDate === dateStr);
                                const isSelected = selectedDateStr === dateStr;

                                return (
                                    <button
                                        key={day}
                                        onClick={() => {
                                            const newDate = new Date(selectedDate);
                                            newDate.setDate(day);
                                            setSelectedDate(newDate);
                                        }}
                                        className={`h-10 w-10 flex items-center justify-center rounded-full text-sm font-medium transition-all relative ${
                                            isSelected ? 'bg-primary text-white shadow-md' : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                                        }`}
                                    >
                                        {day}
                                        {hasApps && !isSelected && (
                                            <span className="absolute bottom-1 w-1 h-1 bg-primary rounded-full"></span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Daily Schedule Section */}
                    <div className="lg:col-span-2 space-y-4">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <CalendarIcon className="text-primary" size={24} />
                            Agendamentos para {selectedDate.toLocaleDateString('pt-BR')}
                        </h3>

                        <div className="space-y-3">
                            {loading ? (
                                <p className="text-gray-500 text-center py-8">Carregando...</p>
                            ) : dailyAppointments.length > 0 ? (
                                dailyAppointments.map((app) => (
                                    <div key={app.id} className="group relative flex flex-col md:flex-row gap-4 p-4 bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm hover:border-primary/30 transition-all">
                                        <div className="flex items-center gap-3 md:w-48 border-b md:border-b-0 md:border-r border-gray-100 dark:border-gray-800 pb-3 md:pb-0 md:pr-4">
                                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                                <Clock size={20} />
                                            </div>
                                            <div>
                                                <span className="text-lg font-bold text-gray-900 dark:text-white block">{app.scheduledTime}</span>
                                                <span className="text-xs text-gray-500 uppercase font-medium">{app.period}</span>
                                            </div>
                                        </div>
                                        
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="flex items-start gap-3">
                                                <div className="mt-1">
                                                    <User size={16} className="text-gray-400" />
                                                </div>
                                                <div>
                                                    <span className="text-sm font-semibold text-gray-900 dark:text-white block">{app.clientName}</span>
                                                    <span className="text-xs text-gray-500">{app.whatsapp}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-3">
                                                <div className="mt-1">
                                                    <Tag size={16} className="text-gray-400" />
                                                </div>
                                                <div>
                                                    <span className="text-sm font-medium text-gray-900 dark:text-white block">{app.procedure}</span>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800">
                                                            {app.status}
                                                        </span>
                                                        {app.professional && (
                                                            <span className="text-[10px] text-gray-500 border border-gray-100 px-1 rounded">
                                                                {app.professional}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons (visible on hover or always on mobile) */}
                                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 dark:bg-black/50 p-1 rounded-lg backdrop-blur-sm">
                                            <button 
                                                onClick={() => handleEdit(app)}
                                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                title="Editar"
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(app.id)}
                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                title="Excluir"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 bg-gray-50 dark:bg-white/5 rounded-xl border border-dashed border-gray-200 dark:border-gray-800">
                                    <Clock className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
                                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Sem agendamentos</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Nenhum procedimento marcado para este dia.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Manual Scheduling Modal */}
            {/* Drawer */}
            <div className={`fixed inset-y-0 right-0 w-full md:w-[500px] bg-white dark:bg-[#1e1a14] shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-6 md:p-8 h-full flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            {editingId ? 'Editar Agendamento' : 'Novo Agendamento'}
                        </h2>
                        <button onClick={() => setDrawerOpen(false)} className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                    
                    <form onSubmit={handleManualSubmit} className="space-y-6 flex-1 flex flex-col">
                        {/* Client Search */}
                        <div className="relative">
                            <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Cliente</label>
                            <div className="relative">
                                <input 
                                    type="text"
                                    className="w-full px-4 py-3 pl-11 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={clientSearch}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    placeholder="Buscar por nome ou CPF..."
                                    required
                                />
                                <User size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                {isSearchingClient && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                                )}
                            </div>
                            {clientSearch.length > 0 && drawerOpen && !selectedClient && (
                                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                    {foundClients.length > 0 ? (
                                        foundClients.map(client => (
                                            <button
                                                key={client.id}
                                                type="button"
                                                onClick={() => handleClientSelect(client)}
                                                className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-50 dark:border-gray-800/50 last:border-none transition-colors"
                                            >
                                                <div className="font-semibold text-gray-900 dark:text-white text-sm">{client.name}</div>
                                                <div className="text-xs text-gray-500 flex gap-2 mt-0.5">
                                                    <span>CPF: {client.cpf}</span>
                                                    <span>•</span>
                                                    <span>{client.phone}</span>
                                                </div>
                                            </button>
                                        ))
                                    ) : (
                                        !isSearchingClient && (
                                            <div className="px-4 py-3 text-sm text-gray-500 text-center">
                                                Nenhum cliente encontrado.
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Procedimento</label>
                                <select 
                                    required
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={newAppointment.procedure}
                                    onChange={(e) => setNewAppointment({...newAppointment, procedure: e.target.value})}
                                >
                                    <option value="">Selecione...</option>
                                    {procedures.map(p => <option key={p.id} value={p.title}>{p.title}</option>)}
                                </select>
                            </div>
                            <div className="col-span-2">
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Profissional</label>
                                <select 
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    value={newAppointment.professional}
                                    onChange={(e) => setNewAppointment({...newAppointment, professional: e.target.value})}
                                    disabled={systemUser?.role === 'profissional'}
                                    required
                                >
                                    <option value="">Selecione...</option>
                                    {professionals.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Data</label>
                                <input 
                                    type="date"
                                    required
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={newAppointment.date}
                                    onChange={(e) => setNewAppointment({...newAppointment, date: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Horário</label>
                                <input 
                                    type="time"
                                    required
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={newAppointment.time}
                                    onChange={(e) => setNewAppointment({...newAppointment, time: e.target.value})}
                                />
                            </div>
                        </div>
                        
                        <div className="pt-4 mt-auto">
                            <button 
                                type="submit" 
                                className="w-full bg-primary hover:bg-[#b08d4d] text-white font-bold py-4 rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
                            >
                                <CalendarIcon size={20} />
                                {editingId ? 'Salvar Alterações' : 'Confirmar Agendamento'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Overlay */}
            {drawerOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setDrawerOpen(false)}></div>
            )}
        </div>
    );
};

export default AdminAgenda;
