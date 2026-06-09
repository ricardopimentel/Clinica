import React, { useState, useEffect } from 'react';
import { Search, Grid, List, Edit2, Trash2, CloudUpload, X, Check, Plus, Bell, RefreshCw, Upload } from 'lucide-react';
import { PROCEDURES } from '../data'; // Keep for seeding
import { Procedure } from '../types';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImage } from '../lib/imageUtils';

const AdminProcedures: React.FC = () => {
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  
  const [formData, setFormData] = useState<Omit<Procedure, 'id' | 'updatedAt'>>({
    title: '',
    category: 'Facial',
    description: '',
    shortDescription: '',
    price: 0,
    duration: 30,
    image: '',
  });

  const proceduresCollection = collection(db, 'procedures');

  useEffect(() => {
    fetchProcedures();
  }, []);

  useEffect(() => {
    if (imageFile) {
        const objectUrl = URL.createObjectURL(imageFile);
        setImagePreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }
  }, [imageFile]);

  const fetchProcedures = async () => {
    setLoading(true);
    try {
      const q = query(proceduresCollection);
      const querySnapshot = await getDocs(q);
      const loadedProcedures: Procedure[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Procedure));
      setProcedures(loadedProcedures);
    } catch (error) {
      console.error("Error fetching procedures:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    if (!window.confirm("Isso adicionará os dados iniciais ao banco de dados. Continuar?")) return;
    setLoading(true);
    try {
      for (const proc of PROCEDURES) {
        const { id, ...data } = proc; // Remove ID to let Firestore generate one
        await addDoc(proceduresCollection, {
            ...data,
            updatedAt: new Date().toLocaleDateString()
        });
      }
      await fetchProcedures();
      alert("Banco de dados populado com sucesso!");
    } catch (error) {
      console.error("Error seeding:", error);
      alert("Erro ao popular banco de dados.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja excluir este procedimento?")) return;
    try {
      await deleteDoc(doc(db, 'procedures', id));
      setProcedures(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error("Error deleting:", error);
      alert("Erro ao excluir.");
    }
  };

  const handleEdit = (proc: Procedure) => {
    setEditingId(proc.id);
    setFormData({
      title: proc.title,
      category: proc.category,
      description: proc.description,
      shortDescription: proc.shortDescription,
      price: proc.price,
      duration: proc.duration,
      image: proc.image
    });
    setImageFile(null);
    setImagePreview(proc.image);
    setDrawerOpen(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
      title: '',
      category: 'Facial',
      description: '',
      shortDescription: '',
      price: 0,
      duration: 30,
      image: '', 
    });
    setImageFile(null);
    setImagePreview(null);
    setDrawerOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        setImageFile(e.target.files[0]);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const numberValue = rawValue ? parseFloat(rawValue) / 100 : 0;
    setFormData({...formData, price: numberValue});
  };

  const handleSave = async () => {
    setUploading(true);
    try {
      let imageUrl = formData.image;

      if (imageFile) {
        // Compress and convert to Base64
        imageUrl = await compressImage(imageFile);
      } else if (!imageUrl) {
         // Default fallback if no image exists
         imageUrl = 'https://images.unsplash.com/photo-1596541223130-5d31a73fb6c6?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80';
      }

      const dataToSave = {
          ...formData,
          image: imageUrl,
          updatedAt: new Date().toLocaleDateString()
      };

      if (editingId) {
        // Update
        const docRef = doc(db, 'procedures', editingId);
        await updateDoc(docRef, dataToSave);
        setProcedures(prev => prev.map(p => p.id === editingId ? { ...p, ...dataToSave } : p));
      } else {
        // Create
        const docRef = await addDoc(proceduresCollection, dataToSave);
        setProcedures(prev => [...prev, { id: docRef.id, ...dataToSave } as Procedure]);
      }
      setDrawerOpen(false);
    } catch (error: any) {
      console.error("Error saving:", error);
      alert("Erro ao salvar: " + (error.message || error));
    } finally {
        setUploading(false);
    }
  };

  const filteredProcedures = procedures.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-1 overflow-hidden relative h-full flex flex-col">


        <div className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-12">
            <div className="max-w-[1200px] mx-auto flex flex-col gap-8 pb-20">
                {/* Actions */}
                {/* Actions */}
                <div className="flex flex-col items-center justify-center text-center mb-8">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Procedimentos</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-base max-w-2xl">
                        Gerencie os tratamentos, preços e descrições do seu portfólio.
                    </p>
                    <div className="mt-6 flex gap-3">
                        {procedures.length === 0 && !loading && (
                            <button onClick={handleSeed} className="flex items-center justify-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-3 rounded-lg font-bold text-sm transition-all shrink-0">
                                <RefreshCw size={20} />
                                <span>Popular Dados</span>
                            </button>
                        )}
                        <button onClick={handleCreate} className="flex items-center justify-center gap-2 bg-primary hover:bg-[#b08d4d] text-white px-6 py-3 rounded-lg font-bold text-sm transition-all shadow-md shadow-primary/20 hover:shadow-primary/40 shrink-0">
                            <Plus size={20} />
                            <span>Novo Procedimento</span>
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-col md:flex-row gap-4 items-center bg-white dark:bg-[#1e1a14] p-2 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm">
                    <div className="relative flex-1 w-full">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input 
                            className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-[#252525] border border-transparent focus:border-primary/50 focus:ring-0 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 transition-all shadow-sm outline-none" 
                            placeholder="Buscar procedimento..." 
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2 w-full md:w-auto overflow-x-auto no-scrollbar pb-2 md:pb-0 px-2 md:px-0">
                        {['All', 'Facial', 'Corporal', 'Capilar'].map(cat => (
                            <button 
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-colors border ${selectedCategory === cat ? 'bg-primary text-white border-transparent' : 'bg-white dark:bg-[#252525] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-primary/30'}`}
                            >
                                {cat === 'All' ? 'Todos' : cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content */}
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredProcedures.map((proc) => (
                             <div key={proc.id} className="group flex flex-col bg-white dark:bg-[#1e1a14] rounded-xl overflow-hidden border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg hover:border-primary/30 transition-all duration-300 relative">
                                <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                                    <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: `url('${proc.image}')` }}></div>
                                    <div className="absolute top-3 left-3">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-white/90 text-primary backdrop-blur-sm shadow-sm">
                                            {proc.category}
                                        </span>
                                    </div>
                                    <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleEdit(proc)} className="bg-white/90 p-1.5 rounded-full text-gray-700 hover:text-primary shadow-sm hover:bg-white transition-colors" title="Edit">
                                            <Edit2 size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(proc.id)} className="bg-white/90 p-1.5 rounded-full text-gray-700 hover:text-red-500 shadow-sm hover:bg-white transition-colors" title="Delete">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                                <div className="flex flex-col p-5 gap-3">
                                    <h3 className="font-bold text-lg text-gray-900 dark:text-white leading-tight">{proc.title}</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">{proc.shortDescription}</p>
                                    <div className="mt-auto pt-2 flex items-center justify-between">
                                        <span className="text-xs font-medium text-gray-400">R$ {proc.price} • {proc.duration} min</span>
                                        <button onClick={() => handleEdit(proc)} className="text-xs font-bold text-primary hover:underline">Detalhes</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        <button onClick={handleCreate} className="group flex flex-col items-center justify-center bg-white dark:bg-[#1e1a14] rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-primary/50 dark:hover:border-primary/50 transition-all duration-300 min-h-[340px]">
                            <div className="p-4 rounded-full bg-gray-50 dark:bg-white/5 group-hover:bg-primary/10 transition-colors mb-4">
                                <Plus size={32} className="text-primary" />
                            </div>
                            <span className="font-bold text-lg text-gray-900 dark:text-white group-hover:text-primary transition-colors">Adicionar Novo</span>
                        </button>
                    </div>
                )}
            </div>
        </div>

        {/* Edit Drawer Overlay */}
        {drawerOpen && (
             <div className="absolute inset-0 bg-black/20 z-20 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)}></div>
        )}

        {/* Drawer */}
        <aside className={`w-[480px] bg-white dark:bg-[#1e1a14] border-l border-[#e5e7eb] dark:border-[#333] shadow-2xl flex flex-col h-full transform transition-transform duration-300 z-30 absolute right-0 top-0 overflow-hidden ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-[#1e1a14]">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{editingId ? 'Editar Procedimento' : 'Novo Procedimento'}</h3>
                <button onClick={() => setDrawerOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                    <X size={24} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Imagem</label>
                    <div 
                        className="relative w-full aspect-[4/3] bg-gray-50 dark:bg-white/5 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group"
                        onClick={() => document.getElementById('image-upload')?.click()}
                    >
                        {imagePreview ? (
                            <div className="absolute inset-0 w-full h-full">
                                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <CloudUpload className="text-white" size={32} />
                                </div>
                            </div>
                        ) : (
                            <>
                                <CloudUpload size={32} className="text-gray-400 mb-2" />
                                <p className="text-sm font-medium text-gray-500">Clique para selecionar imagem</p>
                            </>
                        )}
                        <input 
                            id="image-upload" 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleImageChange}
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Título</label>
                        <input 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                            type="text" 
                            value={formData.title} 
                            onChange={(e) => setFormData({...formData, title: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Categoria</label>
                        <div className="grid grid-cols-3 gap-3">
                            {['Facial', 'Corporal', 'Capilar'].map(c => (
                                <label key={c} className="cursor-pointer">
                                    <input 
                                        type="radio" 
                                        name="category" 
                                        className="peer sr-only" 
                                        checked={formData.category === c}
                                        onChange={() => setFormData({...formData, category: c as any})} 
                                    />
                                    <div className="flex items-center justify-center px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-white/5 text-sm font-medium text-gray-600 dark:text-gray-300 peer-checked:bg-primary peer-checked:text-white peer-checked:border-primary transition-all">
                                        {c}
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Resumo (Card)</label>
                        <textarea 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all resize-none outline-none" 
                            rows={2} 
                            value={formData.shortDescription}
                            onChange={(e) => setFormData({...formData, shortDescription: e.target.value})}
                        ></textarea>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Descrição Completa</label>
                        <textarea 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all resize-none outline-none" 
                            rows={4} 
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        ></textarea>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Duração (min)</label>
                            <input 
                                className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                type="number" 
                                value={formData.duration}
                                onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value)})}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Preço (R$)</label>
                            <input 
                                className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                type="text" 
                                value={formatCurrency(formData.price)}
                                onChange={handleCurrencyChange}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="px-6 py-5 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#1e1a14] flex justify-end gap-3">
                <button onClick={() => setDrawerOpen(false)} className="px-6 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">Cancelar</button>
                <button onClick={handleSave} disabled={uploading} className="px-6 py-2.5 rounded-lg bg-primary text-white font-bold text-sm hover:bg-[#b08d4d] shadow-md shadow-primary/20 transition-all flex items-center gap-2 disabled:opacity-70">
                    {uploading ? (
                        <>
                           <RefreshCw size={18} className="animate-spin" />
                           Salvando...
                        </>
                    ) : (
                        <>
                            <Check size={18} />
                            Salvar
                        </>
                    )}
                </button>
            </div>
        </aside>
    </div>
  );
};

export default AdminProcedures;