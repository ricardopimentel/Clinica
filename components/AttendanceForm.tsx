import React, { useState, useEffect } from 'react';
import { Save, User, FileText, Printer, Search, DollarSign, Camera, Syringe, X, Trash2 } from 'lucide-react';
import { collection, addDoc, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImage } from '../lib/imageUtils';
import { useAuth } from '../contexts/AuthContext';
import { Client, Professional, Procedure, Attendance, Anamnesis, PaymentMethod, PaymentStatus, AttendanceStatus } from '../types';

interface AttendanceFormProps {
    onSuccess: () => void;
    onCancel: () => void;
    initialData?: Attendance | null;
}

const AttendanceForm: React.FC<AttendanceFormProps> = ({ onSuccess, onCancel, initialData }) => {
    const { systemUser } = useAuth();
    // Data States
    const [clients, setClients] = useState<Client[]>([]); 
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);

    // Form States - Initialize with initialData or defaults
    const [search, setSearch] = useState(initialData?.clientName || '');
    const [searchResults, setSearchResults] = useState<Client[]>([]);
    const [selectedClient, setSelectedClient] = useState<Client | null>(
        initialData ? { id: initialData.clientId, name: initialData.clientName, cpf: initialData.clientCpf } as Client : null
    );
    const [selectedProf, setSelectedProf] = useState(initialData?.professionalId || '');
    const [selectedProc, setSelectedProc] = useState(initialData?.procedureId || '');
    const [date, setDate] = useState(initialData?.date || new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState(initialData?.time || new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}));
    const [notes, setNotes] = useState(initialData?.notes || '');

    // New Fields State
    const [value, setValue] = useState<number>(initialData?.value || 0);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialData?.paymentMethod || 'Crédito');
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(initialData?.paymentStatus || 'Pendente');
    const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus>(initialData?.status || 'Finalizado');
    const [productsUsed, setProductsUsed] = useState(initialData?.productsUsed || '');
    const [materialCost, setMaterialCost] = useState<number>(initialData?.materialCost || 0);
    const [returnDate, setReturnDate] = useState(initialData?.returnDate || '');
    // Photos placeholder
    const [photoPreview, setPhotoPreview] = useState<string[]>(initialData?.photos || []);
    const [uploadStatus, setUploadStatus] = useState<string>(''); // Empty = idle, otherwise message

    // Anamnesis State
    const [showAnamnesis, setShowAnamnesis] = useState(!!initialData?.anamnesis);
    const [anamnesis, setAnamnesis] = useState<Anamnesis>(initialData?.anamnesis || {
        mainComplaint: '',
        history: '',
        medications: '',
        allergies: '',
        lifestyle: '',
        observations: ''
    });

    // Helper for Currency Mask
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    };

    const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: number) => void) => {
        const rawValue = e.target.value.replace(/\D/g, ''); // Remove non-digits
        const numberValue = rawValue ? parseFloat(rawValue) / 100 : 0; // Convert to decimal
        setter(numberValue);
    };

    // Fetch Data
    useEffect(() => {
        const loadData = async () => {
            try {
                const [cSnap, profSnap, procSnap] = await Promise.all([
                    getDocs(collection(db, 'clients')),
                    getDocs(collection(db, 'professionals')),
                    getDocs(collection(db, 'procedures'))
                ]);
                
                setClients(cSnap.docs.map(d => ({id: d.id, ...d.data()} as Client)));
                setProfessionals(profSnap.docs.map(d => ({id: d.id, ...d.data()} as Professional)));
                setProcedures(procSnap.docs.map(d => ({id: d.id, ...d.data()} as Procedure)));

                // Auto-select professional if user is 'profissional'
                if (systemUser?.role === 'profissional' && systemUser.professionalId) {
                    setSelectedProf(systemUser.professionalId);
                }
            } catch (e) {
                console.error("Error loading data", e);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [systemUser]);

    // Search Logic
    useEffect(() => {
        if (!search.trim() || (selectedClient && search === selectedClient.name)) {
            setSearchResults([]);
            return;
        }
        const term = search.toLowerCase();
        const results = clients.filter(c => 
            (c.name && c.name.toLowerCase().includes(term)) || 
            (c.cpf && c.cpf.includes(term))
        ).slice(0, 5);
        setSearchResults(results);
    }, [search, clients, selectedClient]); // Added selectedClient dependency to prevent loop

    // Auto-fill value when procedure changes (ONLY IF NOT EDITING or if changed by user explicitly - tricky to know intention, disabling auto-fill on edit if initialData present unless procedure changes? Keeping simple: only update if procedure changes AND user likely wants it. For now, let's keep it simple: It updates value. NOTE: If editing, this might overwrite value if they change procedure. Accepted behavior.)
    useEffect(() => {
        // Only trigger if selectedProc changes and we are not in initial load of edit form potentially? 
        // Simplest: Check if selectedProc is different from initialData.procedureId? 
        // Or just let it update.
        if (selectedProc && (!initialData || selectedProc !== initialData.procedureId)) {
             const proc = procedures.find(p => p.id === selectedProc);
            if (proc) {
                 setValue(proc.price || 0);
            }
        }
    }, [selectedProc, procedures, initialData]);

    const handleSelectClient = (client: Client) => {
        setSelectedClient(client);
        setSearch(client.name);
        setSearchResults([]);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validation
        // Validation
        if (!selectedClient) { 
            if(search.trim().length > 0) {
                alert("Você digitou um nome mas não selecionou o cliente na lista. Por favor, clique na opção desejada.");
            } else {
                alert("Selecione um Cliente."); 
            }
            return; 
        }
        if (!selectedProf) { alert("Selecione um Profissional."); return; }
        if (!selectedProc) { alert("Selecione um Procedimento."); return; }
        if (!date) { alert("Informe a Data."); return; }
        if (!time) { alert("Informe a Hora."); return; }
        if (!attendanceStatus) { alert("Informe o Status do Atendimento."); return; }
        if (value === undefined || value === null || isNaN(value)) { alert("Informe o Valor Final."); return; }
        if (!paymentMethod) { alert("Informe a Forma de Pagamento."); return; }
        if (!paymentStatus) { alert("Informe o Status do Pagamento."); return; }
        if (materialCost === undefined || materialCost === null || isNaN(materialCost)) { alert("Informe o Custo de Materiais."); return; }

        const profObj = professionals.find(p => p.id === selectedProf);
        const procObj = procedures.find(p => p.id === selectedProc);

        const attendanceData: Omit<Attendance, 'id'> = {
            clientId: selectedClient.id,
            clientName: selectedClient.name,
            clientCpf: selectedClient.cpf || '',
            professionalId: selectedProf,
            professionalName: profObj?.name || 'Unknown',
            procedureId: selectedProc,
            procedureName: procObj?.title || 'Unknown',
            date,
            time,
            notes,
            anamnesis: showAnamnesis ? anamnesis : null,
            createdAt: initialData?.createdAt || new Date().toISOString(), // Keep original creation date
            value,
            paymentMethod,
            paymentStatus,
            status: attendanceStatus,
            productsUsed,
            materialCost,
            returnDate,
            photos: photoPreview
        };

        try {
            if (initialData?.id) {
                // Update
                await setDoc(doc(db, 'attendances', initialData.id), attendanceData);
                alert("Atendimento atualizado com sucesso!");
            } else {
                // Create
                await addDoc(collection(db, 'attendances'), attendanceData);
                alert("Atendimento registrado com sucesso!");
            }
            onSuccess();
        } catch (error) {
            console.error("Error saving attendance:", error);
            alert("Erro ao salvar atendimento.");
        }
    };

    const handlePrint = () => {
        const printWindow = window.open('', '', 'height=600,width=800');
        if (printWindow) {
            printWindow.document.write('<html><head><title>Ficha de Anamnese</title>');
            printWindow.document.write('<style>body{font-family: sans-serif; padding: 20px;} h1{text-align:center} .section{margin-bottom: 20px;} label{font-weight:bold; display:block; margin-bottom: 5px;} p{margin: 0 0 10px; border-bottom: 1px solid #ddd; padding-bottom: 5px; min-height: 20px;}</style>');
            printWindow.document.write('</head><body>');
            printWindow.document.write(`
                <h1>Ficha de Anamnese</h1>
                <div class="section">
                    <p><strong>Cliente:</strong> ${selectedClient?.name || 'N/A'}</p>
                    <p><strong>CPF:</strong> ${selectedClient?.cpf || 'N/A'}</p>
                    <p><strong>Data:</strong> ${new Date(date).toLocaleDateString('pt-BR')} ${time}</p>
                    <p><strong>Profissional:</strong> ${professionals.find(p => p.id === selectedProf)?.name || 'N/A'}</p>
                </div>
                <hr/>
                 <div class="section"><label>Queixa Principal:</label> <p>${anamnesis.mainComplaint || '-'}</p></div>
                 <div class="section"><label>Histórico Médico:</label> <p>${anamnesis.history || '-'}</p></div>
                 <div class="section"><label>Medicamentos em uso:</label> <p>${anamnesis.medications || '-'}</p></div>
                 <div class="section"><label>Alergias:</label> <p>${anamnesis.allergies || '-'}</p></div>
                 <div class="section"><label>Estilo de Vida:</label> <p>${anamnesis.lifestyle || '-'}</p></div>
                 <div class="section"><label>Observações Clínicas:</label> <p>${anamnesis.observations || '-'}</p></div>
            `);
            printWindow.document.write('</body></html>');
            printWindow.document.close();
            printWindow.print();
        }
    };


    return (
        <form onSubmit={handleSave} className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
            
            <div className="flex justify-between items-center mb-4">
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white">{initialData ? 'Editar Atendimento' : 'Novo Atendimento'}</h3>
                 <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                    <X size={24}/>
                 </button>
            </div>

            {/* --- 1. Basic Info Section --- */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2">Informações Básicas</h3>
                
                {/* Client Search */}
                <div className="space-y-2 relative">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cliente</label>
                    <div className="relative">
                        <input 
                            type="text"
                            placeholder="Buscar por Nome ou CPF..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                if (selectedClient && e.target.value !== selectedClient.name) setSelectedClient(null);
                            }}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 focus:ring-2 focus:ring-primary/50 outline-none"
                        />
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    </div>
                    {searchResults.length > 0 && !selectedClient && (
                        <div className="absolute z-10 w-full bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto">
                            {searchResults.map(client => (
                                <div 
                                    key={client.id}
                                    onClick={() => handleSelectClient(client)}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer border-b border-gray-100 dark:border-gray-800 last:border-0"
                                >
                                    <p className="font-medium text-gray-900 dark:text-white">{client.name}</p>
                                    <p className="text-xs text-gray-500">{client.cpf}</p>
                                </div>
                            ))}
                        </div>
                    )}
                    {selectedClient && (
                        <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded-lg text-sm">
                            <User size={16} />
                            Selected: <strong>{selectedClient.name}</strong>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Profissional</label>
                        <select 
                            required
                            value={selectedProf}
                            onChange={(e) => setSelectedProf(e.target.value)}
                            disabled={systemUser?.role === 'profissional'}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <option value="">Selecione...</option>
                            {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                        <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Procedimento</label>
                        <select 
                            required
                            value={selectedProc}
                            onChange={(e) => setSelectedProc(e.target.value)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        >
                            <option value="">Selecione...</option>
                            {procedures.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                        </select>
                    </div>
                </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Data</label>
                        <input 
                            type="date"
                            required
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hora</label>
                        <input 
                            type="time"
                            required
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        />
                    </div>
                        <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                        <select 
                            required
                            value={attendanceStatus}
                            onChange={(e) => setAttendanceStatus(e.target.value as AttendanceStatus)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        >
                            <option value="Agendado">Agendado</option>
                            <option value="Confirmado">Confirmado</option>
                            <option value="Em Andamento">Em Andamento</option>
                            <option value="Finalizado">Finalizado</option>
                            <option value="Cancelado">Cancelado</option>
                            <option value="Faltou">Faltou</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* --- 2. Financial Section --- */}
            <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
                    <DollarSign size={20} className="text-primary"/> Financeiro
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Valor Final</label>
                        <input 
                            type="text"
                            value={formatCurrency(value)}
                            onChange={(e) => handleCurrencyChange(e, setValue)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Forma de Pagamento</label>
                        <select 
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        >
                            <option value="Crédito">Cartão de Crédito</option>
                            <option value="Débito">Cartão de Débito</option>
                            <option value="PIX">PIX</option>
                            <option value="Dinheiro">Dinheiro</option>
                            <option value="Parcelado">Parcelado / Boleto</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Status Pagamento</label>
                        <select 
                            value={paymentStatus}
                            onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        >
                            <option value="Pendente">Pendente</option>
                            <option value="Pago">Pago</option>
                            <option value="Parcial">Parcial</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* --- 3. Technical & Return --- */}
            <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
                    <Syringe size={20} className="text-primary"/> Detalhes Técnicos
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2 md:col-span-1">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Custo Materiais</label>
                        <input 
                            type="text"
                            value={formatCurrency(materialCost)}
                            onChange={(e) => handleCurrencyChange(e, setMaterialCost)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                            placeholder="R$ 0,00"
                        />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Produtos Utilizados</label>
                        <textarea 
                            rows={1}
                            value={productsUsed}
                            onChange={(e) => setProductsUsed(e.target.value)}
                            placeholder="Ex: Botox Dysport 50U, Preenchedor 1ml..."
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Data de Retorno Sugerida</label>
                            <input 
                                type="date"
                                value={returnDate}
                                onChange={(e) => setReturnDate(e.target.value)}
                                className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                            />
                            <p className="text-xs text-gray-500">Deixe em branco se não houver retorno.</p>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Observações Gerais</label>
                            <textarea 
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full p-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* --- 4. Photos --- */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
                    <Camera size={20} className="text-primary"/> Registro Fotográfico
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {photoPreview.map((url, index) => (
                        <div key={index} className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-gray-700">
                            <img src={url} alt={`Photo ${index}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <button
                                    type="button"
                                    onClick={() => setPhotoPreview(prev => prev.filter((_, i) => i !== index))}
                                    className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                    
                    <label className={`border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex flex-col items-center justify-center bg-gray-50 dark:bg-black/10 text-center hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer aspect-square ${uploadStatus ? 'opacity-50 cursor-wait' : ''}`}>
                        {uploadStatus ? (
                            <div className="flex flex-col items-center p-2">
                                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-2"></div>
                                <span className="text-xs text-gray-500 font-medium break-all">{uploadStatus}</span>
                            </div>
                        ) : (
                            <>
                                <Camera size={32} className="text-gray-400 mb-2" />
                                <span className="text-xs text-gray-500 font-medium px-2">Adicionar Foto</span>
                            </>
                        )}
                        <input 
                            type="file" 
                            accept="image/*" 
                            multiple 
                            disabled={!!uploadStatus}
                            className="hidden" 
                            onChange={async (e) => {
                                if (e.target.files && e.target.files.length > 0) {
                                    setUploadStatus("Iniciando...");
                                    const files = Array.from(e.target.files);
                                    const newPhotos: string[] = [];
                                    
                                    try {
                                        for (let i = 0; i < files.length; i++) {
                                            const file = files[i];
                                            try {
                                                console.log(`Processing file ${i+1}/${files.length}: ${file.name}`);
                                                setUploadStatus(`Processando ${i+1}/${files.length}...`);
                                                
                                                // 1. Compress (Aggressive compression for Firestore Native Storage)
                                                // Max 800px width, 0.6 quality ~ 50-80KB per image
                                                const base64 = await compressImage(file, 800, 0.6);
                                                
                                                // 2. Store Base64 directly (No external storage)
                                                newPhotos.push(base64);
                                            } catch (error) {
                                                console.error("Error processing photo:", error);
                                                alert(`Erro ao processar foto ${file.name}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
                                            }
                                        }
                                        setPhotoPreview(prev => [...prev, ...newPhotos]);
                                    } catch(err) {
                                         console.error("Critical error:", err);
                                         alert("Erro crítico no processamento.");
                                    } finally {
                                        setUploadStatus('');
                                        // Reset input
                                        e.target.value = '';
                                    }
                                }
                            }}
                        />
                    </label>
                </div>
                <p className="text-xs text-gray-400">
                    Adicione fotos do "Antes" e "Depois" para acompanhar a evolução do paciente na galeria.
                </p>
            </div>


            {/* --- 5. Anamnesis Toggle --- */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-900 dark:text-white">
                        <FileText size={20} />
                        Ficha de Anamnese (Opcional)
                    </h3>
                    <button 
                        type="button"
                        onClick={() => setShowAnamnesis(!showAnamnesis)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            showAnamnesis 
                            ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                            : 'bg-primary/10 text-primary hover:bg-primary/20'
                        }`}
                    >
                        {showAnamnesis ? 'Fechar Ficha' : 'Preencher Ficha'}
                    </button>
                </div>

                {showAnamnesis && (
                    <div className="bg-gray-50 dark:bg-black/20 p-6 rounded-xl space-y-4 animate-in fade-in slide-in-from-top-2">
                        {/* ... Anamnesis Fields (same as before) ... */}
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Queixa Principal</label>
                            <textarea rows={2} value={anamnesis.mainComplaint} onChange={(e) => setAnamnesis({...anamnesis, mainComplaint: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Histórico Médico</label>
                                <textarea rows={2} value={anamnesis.history} onChange={(e) => setAnamnesis({...anamnesis, history: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Medicamentos</label>
                                <textarea rows={2} value={anamnesis.medications} onChange={(e) => setAnamnesis({...anamnesis, medications: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2"><label className="text-sm font-bold text-gray-700 dark:text-gray-300">Alergias</label><input type="text" value={anamnesis.allergies} onChange={(e) => setAnamnesis({...anamnesis, allergies: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" /></div>
                                <div className="space-y-2"><label className="text-sm font-bold text-gray-700 dark:text-gray-300">Estilo de Vida</label><input type="text" value={anamnesis.lifestyle} onChange={(e) => setAnamnesis({...anamnesis, lifestyle: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" /></div>
                        </div>
                        <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Observações Clínicas (Profissional)</label>
                                <textarea rows={3} value={anamnesis.observations} onChange={(e) => setAnamnesis({...anamnesis, observations: e.target.value})} className="w-full p-2 border rounded-lg bg-white dark:bg-[#1e1a14] dark:border-gray-700 outline-none" />
                        </div>
                        <div className="flex justify-end pt-2">
                            <button type="button" onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 shadow-sm transition-colors">
                                <Printer size={18} /> Imprimir / Salvar PDF
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex gap-4">
                <button 
                    type="submit" 
                    className="flex-1 bg-primary text-white font-bold py-3 px-8 rounded-lg shadow-md hover:bg-primary-dark transition-all flex items-center justify-center gap-2"
                >
                    <Save size={20} />
                    {initialData ? 'Salvar Alterações' : 'Registrar Atendimento'}
                </button>
                <button 
                    type="button" 
                    onClick={onCancel}
                    className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                >
                    Cancelar
                </button>
            </div>
        </form>
    );
};

export default AttendanceForm;
