import React, { useState, useEffect } from 'react';
import { Search, Edit2, Trash2, CloudUpload, Plus, Check, X, Camera, RefreshCw } from 'lucide-react';
import { TRANSFORMATIONS } from '../data';
import { Transformation } from '../types';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImage } from '../lib/imageUtils';

const AdminResults: React.FC = () => {
  const [results, setResults] = useState<Transformation[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState<Omit<Transformation, 'id'>>({
      patientName: '',
      procedure: '',
      date: '',
      description: '',
      imageAfter: '',
      tags: []
  });
  const [tagsInput, setTagsInput] = useState('');

  const collectionRef = collection(db, 'transformations');

  useEffect(() => {
    fetchResults();
  }, []);

  useEffect(() => {
    if (imageFile) {
        const objectUrl = URL.createObjectURL(imageFile);
        setImagePreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }
  }, [imageFile]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const q = query(collectionRef);
      const querySnapshot = await getDocs(q);
      const list: Transformation[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Transformation));
      setResults(list);
    } catch (error) {
      console.error("Error fetching results:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    if (!window.confirm("Isso adicionará os dados de exemplo ao banco de dados. Continuar?")) return;
    setLoading(true);
    try {
      for (const item of TRANSFORMATIONS) {
        const { id, ...data } = item;
        await addDoc(collectionRef, data);
      }
      await fetchResults();
      alert("Sucesso!");
    } catch (error) {
       console.error(error);
       alert("Erro ao popular.");
    } finally {
        setLoading(false);
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Excluir este resultado?")) return;
    try {
      await deleteDoc(doc(db, 'transformations', id));
      setResults(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error(error);
      alert("Erro ao excluir.");
    }
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
        patientName: '',
        procedure: '',
        date: '',
        description: '',
        imageAfter: '',
        tags: []
    });
    setTagsInput('');
    setImageFile(null);
    setImagePreview(null);
    setDrawerOpen(true);
  };

  const handleEdit = (item: Transformation) => {
    setEditingId(item.id);
    setFormData({
        patientName: item.patientName,
        procedure: item.procedure,
        date: item.date,
        description: item.description,
        imageAfter: item.imageAfter,
        tags: item.tags
    });
    setTagsInput(item.tags.join(', '));
    setImageFile(null);
    setImagePreview(item.imageAfter);
    setDrawerOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        setImageFile(e.target.files[0]);
    }
  };

  const handleSave = async () => {
    setUploading(true);
    try {
      const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);
      
      let imageUrl = formData.imageAfter;

      if (imageFile) {
        // Compress and convert to Base64
        imageUrl = await compressImage(imageFile);
      }

      const dataToSave = { 
          ...formData, 
          imageAfter: imageUrl,
          tags 
      };

      if (editingId) {
        await updateDoc(doc(db, 'transformations', editingId), dataToSave);
        setResults(prev => prev.map(r => r.id === editingId ? { ...r, ...dataToSave } : r));
      } else {
        const ref = await addDoc(collectionRef, dataToSave);
        setResults(prev => [...prev, { id: ref.id, ...dataToSave } as Transformation]);
      }
      setDrawerOpen(false);
    } catch (error: any) {
        console.error(error);
        alert("Erro ao salvar: " + (error.message || error));
    } finally {
        setUploading(false);
    }
  };

  const filteredResults = results.filter(t => 
    t.patientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.procedure.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-hidden relative h-full flex flex-col">
       <div className="p-6 md:p-8 lg:p-12 overflow-y-auto flex-1">
            <div className="max-w-7xl mx-auto space-y-8 pb-20">
                {/* Header */}
                {/* Header */}
                <div className="flex flex-col items-center justify-center text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Resultados & Transformações</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-base max-w-2xl">
                        Gerencie o portfólio de casos de sucesso exibidos na página inicial.
                    </p>
                    <div className="mt-6 flex gap-3">
                         {results.length === 0 && !loading && (
                            <button onClick={handleSeed} className="flex items-center justify-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-3 rounded-lg font-bold text-sm transition-all shrink-0">
                                <RefreshCw size={20} />
                                <span>Popular</span>
                            </button>
                        )}
                        <button onClick={handleCreate} className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-5 py-3 rounded-lg font-bold text-sm shadow-md transition-colors shrink-0">
                            <Plus size={20} />
                            <span>Adicionar Novo Resultado</span>
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white dark:bg-[#1e1a14] p-2 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input 
                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#252525] border-none rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary/20 outline-none" 
                            placeholder="Buscar por paciente ou procedimento..." 
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Grid */}
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
                        {filteredResults.map((result) => (
                            <div key={result.id} className="group bg-white dark:bg-[#1e1a14] rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden hover:shadow-lg transition-all duration-300">
                                <div className="relative aspect-[4/3] bg-gray-100 dark:bg-white/5">
                                    <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${result.imageAfter}')` }}></div>
                                    <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleEdit(result)} className="bg-white/90 p-2 rounded-full text-gray-700 hover:text-primary shadow-sm hover:bg-white transition-colors" title="Editar">
                                            <Edit2 size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(result.id)} className="bg-white/90 p-2 rounded-full text-gray-700 hover:text-red-500 shadow-sm hover:bg-white transition-colors" title="Excluir">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    <div className="absolute bottom-3 left-3 flex gap-1 flex-wrap">
                                        {result.tags.map(tag => (
                                            <span key={tag} className="text-[10px] font-bold bg-black/60 text-white backdrop-blur-md px-2 py-0.5 rounded-full">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="p-5">
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">{result.patientName}</h3>
                                        <span className="text-xs text-gray-400 font-mono bg-gray-50 dark:bg-white/5 px-2 py-1 rounded">{result.date}</span>
                                    </div>
                                    <p className="text-primary font-medium text-sm mb-3">{result.procedure}</p>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm line-clamp-3">"{result.description}"</p>
                                </div>
                            </div>
                        ))}
                        
                        {/* Add Placeholder */}
                        <button onClick={handleCreate} className="flex flex-col items-center justify-center bg-gray-50 dark:bg-[#1e1a14] rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-primary/50 dark:hover:border-primary/50 transition-all duration-300 min-h-[300px] group">
                            <div className="p-4 rounded-full bg-white dark:bg-white/5 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                                <Camera size={28} className="text-gray-400 group-hover:text-primary transition-colors" />
                            </div>
                            <span className="font-bold text-gray-600 dark:text-gray-300 group-hover:text-primary transition-colors">Adicionar Novo Caso</span>
                        </button>
                    </div>
                )}
            </div>
       </div>

       {/* Drawer Overlay */}
       {drawerOpen && (
            <div className="absolute inset-0 bg-black/20 z-20 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)}></div>
       )}

       {/* Edit/Add Drawer */}
       <aside className={`w-full md:w-[480px] bg-white dark:bg-[#1e1a14] border-l border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col h-full transform transition-transform duration-300 z-30 absolute right-0 top-0 ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-[#1e1a14]">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{editingId ? 'Editar Resultado' : 'Novo Resultado'}</h3>
                <button onClick={() => setDrawerOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                    <X size={24} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Foto do Resultado</label>
                    <div 
                        className="relative w-full aspect-[4/3] bg-gray-50 dark:bg-white/5 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group"
                        onClick={() => document.getElementById('result-image-upload')?.click()}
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
                            id="result-image-upload" 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleImageChange}
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Nome do Paciente</label>
                        <input 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                            type="text" 
                            placeholder="Ex: Ana Silva" 
                            value={formData.patientName}
                            onChange={(e) => setFormData({...formData, patientName: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Procedimento Realizado</label>
                        <input 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                            type="text" 
                            placeholder="Ex: Harmonização Facial" 
                            value={formData.procedure}
                            onChange={(e) => setFormData({...formData, procedure: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Data</label>
                        <input 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                            type="text" 
                            placeholder="Ex: Out 2023" 
                            value={formData.date}
                            onChange={(e) => setFormData({...formData, date: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Depoimento / Descrição</label>
                        <textarea 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all resize-none outline-none" 
                            rows={4} 
                            placeholder="Descreva o resultado obtido..."
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        ></textarea>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Tags (Separadas por vírgula)</label>
                        <input 
                            className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                            type="text" 
                            placeholder="Ex: Facial, Rejuvenescimento" 
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="px-6 py-5 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#1e1a14] flex justify-end gap-3">
                <button onClick={() => setDrawerOpen(false)} className="px-6 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">Cancelar</button>
                <button onClick={handleSave} disabled={uploading} className="px-6 py-2.5 rounded-lg bg-primary text-white font-bold text-sm hover:bg-primary-dark shadow-md transition-all flex items-center gap-2 disabled:opacity-70">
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

export default AdminResults;