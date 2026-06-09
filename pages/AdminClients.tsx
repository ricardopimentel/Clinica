import React, { useState, useEffect } from 'react';
import { Search, Plus, Upload, Download, Edit, Trash2, X, Save, Camera, Calendar, ArrowLeftRight, CheckCircle } from 'lucide-react';
import { Client, Attendance } from '../types';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';

import { validateCPF } from '../lib/validators';

const AdminClients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentClient, setCurrentClient] = useState<Partial<Client>>({});
  const [isEditing, setIsEditing] = useState(false);

  // Gallery State
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryClient, setGalleryClient] = useState<Client | null>(null);

  const collectionRef = collection(db, 'clients');

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collectionRef);
      const list: Client[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Client));
      setClients(list);
    } catch (error) {
      console.error("Error fetching clients:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentClient.name || !currentClient.email) return;

    if (currentClient.cpf && !validateCPF(currentClient.cpf)) {
        alert("CPF inválido. Por favor, verifique o número digitado.");
        return;
    }

    // Check for duplicate CPF
    if (currentClient.cpf) {
        const q = query(collectionRef, where("cpf", "==", currentClient.cpf));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            // If editing, ignore self
            if (isEditing && currentClient.id) {
                const isOther = snapshot.docs.some(d => d.id !== currentClient.id);
                if (isOther) {
                    alert("Este CPF já está cadastrado para outro cliente.");
                    return;
                }
            } else {
                // Creating new
                alert("Este CPF já está cadastrado.");
                return;
            }
        }
    }

    setLoading(true);
    try {
      if (isEditing && currentClient.id) {
        // Edit
        const docRef = doc(db, 'clients', currentClient.id);
        await updateDoc(docRef, {
            name: currentClient.name,
            email: currentClient.email,
            phone: currentClient.phone || '',
            cpf: currentClient.cpf || '',
            birthDate: currentClient.birthDate || '',
            description: currentClient.description || '',
        });
      } else {
        // Create
        await addDoc(collectionRef, {
            name: currentClient.name,
            email: currentClient.email,
            phone: currentClient.phone || '',
            cpf: currentClient.cpf || '',
            birthDate: currentClient.birthDate || '',
            description: currentClient.description || '',
            createdAt: new Date().toISOString(),
        });
      }
      setDrawerOpen(false);
      fetchClients();
    } catch (error) {
        console.error("Error saving client:", error);
        alert("Erro ao salvar cliente.");
    } finally {
        setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
      if(!window.confirm("Tem certeza que deseja excluir este cliente?")) return;
      setLoading(true);
      try {
          await deleteDoc(doc(db, 'clients', id));
          fetchClients();
      } catch (error) {
          console.error("Error deleting:", error);
      } finally {
          setLoading(false);
      }
  };

  const openModal = (client?: Client) => {
      if (client) {
          setCurrentClient(client);
          setIsEditing(true);
      } else {
          setCurrentClient({});
          setIsEditing(false);
      }
      setDrawerOpen(true);
  };

  // CSV Export
  const handleExport = () => {
    const headers = ["Nome", "CPF", "Data de Nascimento", "Telefone", "Email", "Descrição"];
    const csvContent = [
        headers.join(","),
        ...clients.map(c => [
            `"${c.name}"`,
            `"${c.cpf || ''}"`,
            `"${c.birthDate}"`,
            `"${c.phone}"`,
            `"${c.email}"`,
            `"${c.description || ''}"`
        ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "clientes.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Import
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
          const text = event.target?.result as string;
          if (!text) return;

          const rows = text.split("\n").slice(1); // Skip header
          setLoading(true);
          try {
              let count = 0;
              for (const row of rows) {
                  if (!row.trim()) continue;
                  // Simple CSV split
                  const cols = row.split(",").map(c => c.replace(/^"|"$/g, '').trim()); 
                  if (cols.length < 5) continue;

                  const [name, cpf, birthDate, phone, email, description] = cols;
                  
                  await addDoc(collectionRef, {
                      name,
                      cpf,
                      birthDate,
                      phone,
                      email,
                      description: description || '',
                      createdAt: new Date().toISOString()
                  });
                  count++;
              }
              alert(`${count} clientes importados com sucesso!`);
              fetchClients();
          } catch (error) {
              console.error(error);
              alert("Erro ao importar CSV.");
          } finally {
              setLoading(false);
              // Reset file input
              e.target.value = '';
          }
      };
      reader.readAsText(file);
  };

  const filteredClients = clients.filter(client => 
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.cpf?.includes(searchTerm)
  );

  // Mask Helper
  const formatCPF = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})\d+?$/, '$1');
  };

  return (
    <div className="p-6 md:p-8 lg:px-12 lg:py-10">
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex flex-col items-center justify-center text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Clientes</h1>
                <p className="text-gray-500 dark:text-gray-400 text-base max-w-2xl">
                    Gerencie a base de clientes da clínica.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <label className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium text-sm shadow-sm cursor-pointer hover:bg-gray-50 transition-colors">
                        <Upload size={18} />
                        <span>Importar CSV</span>
                        <input type="file" accept=".csv" className="hidden" onChange={handleImport} />
                    </label>
                    <button onClick={handleExport} className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium text-sm shadow-sm hover:bg-gray-50 transition-colors">
                        <Download size={18} />
                        <span>Exportar</span>
                    </button>
                    <button onClick={() => openModal()} className="flex items-center justify-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg font-bold text-sm shadow-md hover:bg-primary-dark transition-colors">
                        <Plus size={18} />
                        <span>Novo Cliente</span>
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-[#1e1a14] p-2 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input 
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#252525] border-none rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary/20 outline-none" 
                        placeholder="Buscar por nome, email ou CPF..." 
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-[#1e1a14] border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nome / CPF</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nascimento</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contato</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Descrição</th>
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                             {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                                        Carregando...
                                    </td>
                                </tr>
                            ) : filteredClients.length > 0 ? (
                                filteredClients.map((client) => (
                                    <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900 dark:text-white">{client.name}</div>
                                            <div className="text-xs text-gray-500">{client.cpf}</div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500">{client.birthDate}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col text-sm text-gray-500">
                                                <span>{client.email}</span>
                                                <span className="text-xs">{client.phone}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{client.description}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => {
                                                        setGalleryClient(client);
                                                        setGalleryOpen(true);
                                                    }} 
                                                    className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-full transition-colors"
                                                    title="Galeria de Evolução"
                                                >
                                                    <Camera size={18} />
                                                </button>
                                                <button onClick={() => openModal(client)} className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-full transition-colors">
                                                    <Edit size={18} />
                                                </button>
                                                <button onClick={() => handleDelete(client.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                                        Nenhum cliente encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        {/* Modal */}
            {/* Drawer */}
            <div className={`fixed inset-y-0 right-0 w-full md:w-[500px] bg-white dark:bg-[#1e1a14] shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-6 md:p-8 h-full flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
                        </h2>
                        <button onClick={() => setDrawerOpen(false)} className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                    
                    <form onSubmit={handleSave} className="space-y-6 flex-1 flex flex-col">
                        <div>
                            <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Nome Completo</label>
                            <input 
                                required
                                type="text" 
                                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                value={currentClient.name || ''}
                                onChange={e => setCurrentClient({...currentClient, name: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">CPF</label>
                            <input 
                                type="text" 
                                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                value={currentClient.cpf || ''}
                                onChange={e => setCurrentClient({...currentClient, cpf: formatCPF(e.target.value)})}
                                placeholder="000.000.000-00"
                                maxLength={14}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Data de Nascimento</label>
                                <input 
                                    type="date" 
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={currentClient.birthDate || ''}
                                    onChange={e => setCurrentClient({...currentClient, birthDate: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">WhatsApp</label>
                                <input 
                                    type="tel" 
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                    value={currentClient.phone || ''}
                                    onChange={e => setCurrentClient({...currentClient, phone: e.target.value})}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">E-mail</label>
                            <input 
                                required
                                type="email" 
                                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all"
                                value={currentClient.email || ''}
                                onChange={e => setCurrentClient({...currentClient, email: e.target.value})}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">Descrição / Obs</label>
                            <textarea 
                                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-white/5 outline-none focus:border-primary transition-all min-h-[100px] h-full resize-none"
                                value={currentClient.description || ''}
                                onChange={e => setCurrentClient({...currentClient, description: e.target.value})}
                            />
                        </div>

                        <div className="pt-4 mt-auto sticky bottom-0 bg-white dark:bg-[#1e1a14]">
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="w-full bg-primary hover:bg-[#b08d4d] text-white font-bold py-4 rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
                            >
                                <Save size={20} />
                                Salvar Cliente
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Overlay */}
            {drawerOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setDrawerOpen(false)}></div>
            )}

            {/* Gallery Drawer */}
            <GalleryDrawer 
                isOpen={galleryOpen} 
                onClose={() => setGalleryOpen(false)} 
                client={galleryClient} 
            />
    </div>
  );
};

// --- Gallery Drawer Component ---

const GalleryDrawer: React.FC<{ isOpen: boolean, onClose: () => void, client: Client | null }> = ({ isOpen, onClose, client }) => {
    const [photos, setPhotos] = useState<{url: string, date: string, procedure: string}[]>([]);
    const [loading, setLoading] = useState(false);
    const [compareMode, setCompareMode] = useState(false);
    const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]); // URLs

    useEffect(() => {
        if (isOpen && client) {
            fetchPhotos();
            setCompareMode(false);
            setSelectedForCompare([]);
        }
    }, [isOpen, client]);

    const fetchPhotos = async () => {
        if (!client) return;
        setLoading(true);
        try {
            // Determine query based on index availability. 
            // For now, client-side filtering is safer if index is missing, assuming not too many records yet.
            // Ideally: query(collection(db, 'attendances'), where('clientId', '==', client.id), orderBy('date', 'desc'))
            // But lets stick to what we know works without index: Fetch all, filter client side (or simple where).
            
            const q = query(collection(db, 'attendances'), where('clientId', '==', client.id));
            const snapshot = await getDocs(q);
            
            const loadedPhotos: {url: string, date: string, procedure: string}[] = [];
            
            snapshot.docs.forEach(doc => {
                const data = doc.data() as Attendance;
                if (data.photos && data.photos.length > 0) {
                    data.photos.forEach(url => {
                        loadedPhotos.push({
                            url,
                            date: data.date,
                            procedure: data.procedureName
                        });
                    });
                }
            });

            // Sort by date desc
            loadedPhotos.sort((a,b) => b.date.localeCompare(a.date));
            setPhotos(loadedPhotos);

        } catch (error) {
            console.error("Error fetching photos", error);
        } finally {
            setLoading(false);
        }
    };

    const toggleSelection = (url: string) => {
        if (selectedForCompare.includes(url)) {
            setSelectedForCompare(prev => prev.filter(u => u !== url));
        } else {
            if (selectedForCompare.length < 2) {
                setSelectedForCompare(prev => [...prev, url]);
            } else {
                // Replace the first one (shift) to allow quick switching
                 setSelectedForCompare(prev => [prev[1], url]);
            }
        }
    };

    // Derived: Group photos by Date for timeline view
    // Not strictly grouping for now, just a grid is fine, but sorting is key.

    return (
        <>
            <div className={`fixed inset-y-0 right-0 w-full md:w-[800px] bg-white dark:bg-[#1e1a14] shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                 <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white/80 dark:bg-[#1e1a14]/90 backdrop-blur-md sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Camera className="text-primary" size={24} />
                            Galeria de Evolução
                        </h2>
                        <p className="text-sm text-gray-500">{client?.name}</p>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 p-6 overflow-y-auto">
                    {/* Comparison Viewer */}
                    {compareMode && (
                         <div className="mb-8 p-4 bg-gray-50 dark:bg-black/20 rounded-2xl border border-gray-200 dark:border-gray-700 animate-in fade-in slide-in-from-top-4">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold flex items-center gap-2">
                                    <ArrowLeftRight size={18} /> Comparação
                                </h3>
                                <div className="text-xs text-gra-500">
                                    Selecione 2 fotos abaixo para comparar
                                </div>
                            </div>
                            
                            {selectedForCompare.length === 2 ? (
                                <div className="aspect-[4/3] w-full rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-700">
                                    <BeforeAfterSlider 
                                        beforeImage={selectedForCompare[1]} // Oldest usually "Before" (logic depends on selection order, but let's assume older first for now or let user swap)
                                        afterImage={selectedForCompare[0]}  // Newest "After"
                                        beforeLabel="Foto 1"
                                        afterLabel="Foto 2"
                                    />
                                </div>
                            ) : (
                                <div className="aspect-video w-full rounded-xl bg-gray-200 dark:bg-white/5 border-2 border-dashed border-gray-300 dark:border-gray-600 flex flex-col items-center justify-center text-gray-400">
                                     <ArrowLeftRight size={32} className="mb-2 opacity-50"/>
                                     <p>Selecione 2 fotos para comparar</p>
                                </div>
                            )}
                         </div>
                    )}

                    {/* Toolbar */}
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-gray-900 dark:text-white">Linha do Tempo</h3>
                        <button 
                            onClick={() => {
                                setCompareMode(!compareMode);
                                setSelectedForCompare([]);
                            }}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-sm border ${
                                compareMode 
                                ? 'bg-primary text-white border-primary' 
                                : 'bg-white dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            {compareMode ? 'Sair da Comparação' : 'Comparar Antes/Depois'}
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div></div>
                    ) : photos.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <Camera size={48} className="mx-auto mb-4 text-gray-300" />
                            <p>Nenhuma foto registrada para este cliente.</p>
                            <p className="text-sm">Adicione fotos durante o registro de atendimentos.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {photos.map((photo, idx) => {
                                const isSelected = selectedForCompare.includes(photo.url);
                                const selectionIndex = selectedForCompare.indexOf(photo.url) + 1; // 1 or 2

                                return (
                                    <div 
                                        key={idx} 
                                        onClick={() => compareMode && toggleSelection(photo.url)}
                                        className={`relative group aspect-square rounded-xl overflow-hidden cursor-pointer transition-all border-2 ${
                                            isSelected ? 'border-primary ring-2 ring-primary/30' : 'border-transparent hover:border-gray-300 dark:hover:border-gray-600'
                                        }`}
                                    >
                                        <img src={photo.url} className="w-full h-full object-cover" loading="lazy" />
                                        
                                        {/* Overlay Info */}
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                                            <p className="text-white text-xs font-bold">{new Date(photo.date + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                                            <p className="text-gray-300 text-[10px] truncate">{photo.procedure}</p>
                                        </div>

                                        {/* Selection Indicator */}
                                        {compareMode && (
                                            <div className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shadow-sm transition-all ${
                                                isSelected ? 'bg-primary text-white scale-100' : 'bg-white/80 text-transparent border border-gray-300 scale-90 group-hover:scale-100'
                                            }`}>
                                                {isSelected && selectionIndex}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
            
            {/* Drawer Overlay */}
            {isOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity" onClick={onClose}></div>
            )}
        </>
    );
};

export default AdminClients;