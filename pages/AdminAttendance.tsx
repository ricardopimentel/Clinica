import React, { useState, useEffect } from 'react';
import { Plus, FileText, Filter, Calendar, Search, DollarSign, User, Printer, Trash2, Edit, Syringe } from 'lucide-react';
import { collection, getDocs, query, orderBy, where, Timestamp, deleteDoc, doc, QueryConstraint } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Attendance, AttendanceStatus, PaymentStatus } from '../types';
import AttendanceForm from '../components/AttendanceForm';

const AdminAttendance: React.FC = () => {
    const { systemUser } = useAuth();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [attendances, setAttendances] = useState<Attendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);
    const [formKey, setFormKey] = useState(0);

    // Filters
    const [dateStart, setDateStart] = useState(new Date().toISOString().split('T')[0]);
    const [dateEnd, setDateEnd] = useState(new Date().toISOString().split('T')[0]);
    const [filterClient, setFilterClient] = useState('');
    const [filterProf, setFilterProf] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    const fetchAttendances = async () => {
        setLoading(true);
        try {
            // Fetching all sorted by date (Client-side filtering avoids "Missing Index" issues)
            const q = query(collection(db, 'attendances'), orderBy('date', 'desc')); 
            const snapshot = await getDocs(q);
            let data = snapshot.docs.map(d => ({id: d.id, ...d.data()} as Attendance));

            // Filter for professional role
            if (systemUser?.role === 'profissional' && systemUser.professionalId) {
                data = data.filter(item => item.professionalId === systemUser.professionalId);
            }

            setAttendances(data);
        } catch (error) {
            console.error("Error fetching attendances:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAttendances();
    }, [systemUser]);

    // Derived State: Filtered Attendance
    const filteredAttendances = attendances.filter(att => {
        const attDate = att.date;
        const matchesDate = (!dateStart || attDate >= dateStart) && (!dateEnd || attDate <= dateEnd);
        const matchesClient = filterClient ? att.clientName.toLowerCase().includes(filterClient.toLowerCase()) : true;
        const matchesProf = filterProf ? att.professionalName.toLowerCase().includes(filterProf.toLowerCase()) : true;
        const matchesStatus = filterStatus ? att.status === filterStatus : true;
        return matchesDate && matchesClient && matchesProf && matchesStatus;
    });

    // Derived State: Financials
    const totalRevenue = filteredAttendances.reduce((acc, curr) => acc + (curr.value || 0), 0);
    const totalCost = filteredAttendances.reduce((acc, curr) => acc + (curr.materialCost || 0), 0);
    const totalProfit = totalRevenue - totalCost;

    const handleDelete = async (id: string) => {
        if (window.confirm("Tem certeza que deseja excluir este atendimento?")) {
            try {
                await deleteDoc(doc(db, 'attendances', id));
                setAttendances(prev => prev.filter(a => a.id !== id));
            } catch (error) {
                console.error("Error deleting:", error);
                alert("Erro ao excluir.");
            }
        }
    };

    const handleEdit = (attendance: Attendance) => {
        setEditingAttendance(attendance);
        setFormKey(prev => prev + 1);
        setDrawerOpen(true);
    };

    const handlePrintReport = () => {
        const printWindow = window.open('', '', 'height=600,width=800');
        if (printWindow) {
            printWindow.document.write('<html><head><title>Relatório de Atendimentos</title>');
            printWindow.document.write(`
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    h1 { text-align: center; color: #333; }
                    .summary { margin-bottom: 20px; padding: 10px; background: #f0f0f0; border-radius: 5px; display: flex; justify-content: space-between; }
                    .summary div { text-align: center; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
                    th { background-color: #f2f2f2; }
                    .total { font-weight: bold; text-align: right; padding-top: 10px; }
                </style>
            `);
            printWindow.document.write('</head><body>');
            printWindow.document.write(`<h1>Relatório de Atendimentos</h1>`);
            printWindow.document.write(`
                <div style="margin-bottom: 20px;">
                    <p><strong>Período:</strong> ${new Date(dateStart + 'T12:00:00').toLocaleDateString('pt-BR')} até ${new Date(dateEnd + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                    <p><strong>Total Registros:</strong> ${filteredAttendances.length}</p>
                </div>
                <div class="summary">
                    <div><strong>Faturamento Total</strong><br/>R$ ${totalRevenue.toFixed(2)}</div>
                    <div><strong>Custo Materiais</strong><br/>R$ ${totalCost.toFixed(2)}</div>
                    <div><strong>Lucro Líquido</strong><br/>R$ ${totalProfit.toFixed(2)}</div>
                </div>
            `);
            printWindow.document.write(`
                <table>
                    <thead>
                        <tr>
                            <th>Data/Hora</th>
                            <th>Cliente</th>
                            <th>Profissional</th>
                            <th>Procedimento</th>
                            <th>Status</th>
                            <th>Pagamento</th>
                            <th>Valor</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredAttendances.map(att => `
                            <tr>
                                <td>${new Date(att.date + 'T12:00:00').toLocaleDateString('pt-BR')} ${att.time}</td>
                                <td>${att.clientName}</td>
                                <td>${att.professionalName}</td>
                                <td>${att.procedureName}</td>
                                <td>${att.status || '-'}</td>
                                <td>${att.paymentStatus || '-'} (${att.paymentMethod || '-'})</td>
                                <td>R$ ${att.value?.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `);
            printWindow.document.write('</body></html>');
            printWindow.document.close();
            printWindow.print();
        }
    };



    return (
        <div className="p-4 md:p-8 lg:px-12 lg:py-10 flex flex-col gap-6">
            
            {/* Header */}
            {/* Header */}
            <div className="flex flex-col items-center justify-center text-center">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">Atendimentos</h2>
                <p className="text-gray-500 dark:text-gray-400 text-base">
                    Gerencie e visualize os atendimentos realizados.
                </p>
                <div className="mt-6 flex gap-3">
                    <button 
                        onClick={handlePrintReport}
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-gray-700 dark:text-gray-300 font-medium"
                    >
                        <Printer size={18} />
                        Relatório
                    </button>
                    <button 
                        onClick={() => { 
                            setEditingAttendance(null); 
                            setFormKey(prev => prev + 1);
                            setDrawerOpen(true); 
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-bold shadow-md"
                    >
                        <Plus size={20} />
                        Novo Atendimento
                    </button>
                </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Revenue */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Faturamento Total</p>
                        <h3 className="text-2xl font-bold text-green-600 dark:text-green-400">R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
                    </div>
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-full text-green-600">
                        <DollarSign size={24} />
                    </div>
                </div>

                {/* Cost */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Custo Materiais</p>
                        <h3 className="text-2xl font-bold text-red-500 dark:text-red-400">R$ {totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-full text-red-500">
                        <Syringe size={24} />
                    </div>
                </div>

                {/* Profit */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Lucro Líquido</p>
                        <h3 className="text-2xl font-bold text-blue-600 dark:text-blue-400">R$ {totalProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-600">
                        <DollarSign size={24} />
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-[#1e1a14] p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase">Data Início</label>
                    <div className="relative">
                        <Calendar size={16} className="absolute left-3 top-2.5 text-gray-400" />
                        <input 
                            type="date" 
                            value={dateStart} 
                            onChange={(e) => setDateStart(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none text-sm"
                        />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase">Data Fim</label>
                    <div className="relative">
                        <Calendar size={16} className="absolute left-3 top-2.5 text-gray-400" />
                        <input 
                            type="date" 
                            value={dateEnd} 
                            onChange={(e) => setDateEnd(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none text-sm"
                        />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase">Cliente</label>
                    <div className="relative">
                        <User size={16} className="absolute left-3 top-2.5 text-gray-400" />
                        <input 
                            type="text" 
                            placeholder="Nome..."
                            value={filterClient}
                            onChange={(e) => setFilterClient(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none text-sm"
                        />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase">Profissional</label>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                        <input 
                            type="text" 
                            placeholder="Profissional..."
                            value={filterProf}
                            onChange={(e) => setFilterProf(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none text-sm"
                        />
                    </div>
                </div>
                <div className="space-y-1">
                     <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
                     <select 
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none text-sm"
                     >
                         <option value="">Todos</option>
                         <option value="Agendado">Agendado</option>
                         <option value="Confirmado">Confirmado</option>
                         <option value="Em Andamento">Em Andamento</option>
                         <option value="Finalizado">Finalizado</option>
                         <option value="Faltou">Faltou</option>
                         <option value="Cancelado">Cancelado</option>
                     </select>
                </div>
            </div>

            {/* List Table */}
            <div className="bg-white dark:bg-[#1e1a14] rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Data</th>
                                <th className="px-6 py-4">Cliente</th>
                                <th className="px-6 py-4">Profissional</th>
                                <th className="px-6 py-4">Procedimento</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Financeiro</th>
                                <th className="px-6 py-4 text-right">Valor</th>
                                <th className="px-6 py-4 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {loading ? (
                                <tr><td colSpan={8} className="p-8 text-center text-gray-500">Carregando...</td></tr>
                            ) : filteredAttendances.length === 0 ? (
                                <tr><td colSpan={8} className="p-8 text-center text-gray-500">Nenhum atendimento encontrado para os filtros selecionados.</td></tr>
                            ) : (
                                filteredAttendances.map((att) => (
                                    <tr key={att.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                            {new Date(att.date + 'T12:00:00').toLocaleDateString('pt-BR')} <br/>
                                            <span className="text-xs text-gray-400">{att.time}</span>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                                            {att.clientName}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                            {att.professionalName}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                            {att.procedureName}
                                        </td>
                                         <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                att.status === 'Finalizado' ? 'bg-green-100 text-green-700' :
                                                att.status === 'Agendado' ? 'bg-blue-100 text-blue-700' :
                                                att.status === 'Faltou' ? 'bg-red-100 text-red-700' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                                {att.status || 'N/A'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            <div className="flex flex-col">
                                                <span className="font-medium text-gray-700 dark:text-gray-300">{att.paymentStatus || 'Pendente'}</span>
                                                <span className="text-xs">{att.paymentMethod}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-gray-900 dark:text-white text-right">
                                            R$ {att.value?.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button 
                                                    onClick={() => handleEdit(att)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Editar"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(att.id)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Excluir"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Drawer */}
             <div className={`fixed inset-y-0 right-0 w-full md:w-[700px] bg-white dark:bg-[#1e1a14] shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-6 md:p-8">
                     <AttendanceForm 
                        key={formKey}
                        initialData={editingAttendance}
                        onSuccess={() => { 
                            setDrawerOpen(false); 
                            setEditingAttendance(null);
                            fetchAttendances(); 
                        }} 
                        onCancel={() => { 
                            setDrawerOpen(false);
                            setEditingAttendance(null);
                        }} 
                    />
                </div>
            </div>

            {/* Overlay */}
            {drawerOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setDrawerOpen(false)}></div>
            )}
        </div>
    );
};

export default AdminAttendance;
