import React, { useState, useEffect } from 'react';
import { Search, Edit2, Trash2, CloudUpload, Plus, Check, X, User, ExternalLink } from 'lucide-react';
import { Professional } from '../types';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImage } from '../lib/imageUtils';

const AdminProfessionals: React.FC = () => {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState<Omit<Professional, 'id'>>({
      name: '',
      image: '',
      description: '',
      instagram: '',
      lattes: '',
      phone: '',
      email: '',
      role: ''
  });

  const collectionRef = collection(db, 'professionals');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (imageFile) {
        const objectUrl = URL.createObjectURL(imageFile);
        setImagePreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }
  }, [imageFile]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = query(collectionRef);
      const querySnapshot = await getDocs(q);
      const list: Professional[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Professional));
      setProfessionals(list);
    } catch (error) {
      console.error("Error fetching professionals:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (prof: Professional) => {
    setEditingId(prof.id);
    setFormData({
        name: prof.name,
        image: prof.image,
        description: prof.description,
        instagram: prof.instagram,
        lattes: prof.lattes || '',
        phone: prof.phone,
        email: prof.email,
        role: prof.role || ''
    });
    setImagePreview(prof.image);
    setImageFile(null);
    setDrawerOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este profissional?')) {
        try {
            await deleteDoc(doc(db, 'professionals', id));
            setProfessionals(professionals.filter(p => p.id !== id));
        } catch (error) {
            console.error("Error deleting:", error);
            alert("Erro ao excluir.");
        }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
        name: '',
        image: '',
        description: '',
        instagram: '',
        lattes: '',
        phone: '',
        email: '',
        role: ''
    });
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
        let imageUrl = formData.image;

        if (imageFile) {
            imageUrl = await compressImage(imageFile, 800, 0.8);
        }

        const dataToSave = {
            ...formData,
            image: imageUrl || '' // Ensure string
        };

        if (editingId) {
            await updateDoc(doc(db, 'professionals', editingId), dataToSave);
            setProfessionals(professionals.map(p => p.id === editingId ? { ...dataToSave, id: editingId } : p));
        } else {
            const docRef = await addDoc(collectionRef, dataToSave);
            setProfessionals([...professionals, { ...dataToSave, id: docRef.id }]);
        }
        setDrawerOpen(false);
        resetForm();
    } catch (error) {
        console.error("Error saving:", error);
        alert("Erro ao salvar.");
    } finally {
        setUploading(false);
    }
  };

  const filteredList = professionals.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background-light dark:bg-background-dark">
      {/* Header */}
      <div className="flex-none p-6 md:p-8 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-[#1e1a14] z-10">
         <div className="flex flex-col items-center justify-center text-center max-w-7xl mx-auto">
             <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profissionais</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Gerencie a equipe da clínica.</p>
             </div>
             
             <div className="mt-6 flex flex-col md:flex-row items-center gap-3">
                 <div className="relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                     <input 
                         type="text" 
                         placeholder="Buscar por nome..." 
                         className="pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-white/5 text-sm focus:border-primary focus:ring-0 outline-none w-full md:w-64 transition-all"
                         value={searchTerm}
                         onChange={(e) => setSearchTerm(e.target.value)}
                     />
                 </div>
                 <button 
                    onClick={() => { resetForm(); setDrawerOpen(true); }}
                    className="flex items-center gap-2 bg-primary hover:bg-[#b08d4d] text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-all shadow-md hover:shadow-lg"
                 >
                     <Plus size={18} />
                     <span>Novo Profissional</span>
                 </button>
             </div>
         </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
         <div className="max-w-7xl mx-auto">
             {loading ? (
                 <div className="flex justify-center py-20">
                     <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                 </div>
             ) : filteredList.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {filteredList.map((prof) => (
                         <div key={prof.id} className="bg-white dark:bg-[#1e1a14] rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden group hover:shadow-md transition-all">
                             <div className="p-6 flex flex-col items-center text-center gap-4">
                                 <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-white/5 overflow-hidden">
                                     {prof.image ? (
                                         <img src={prof.image} alt={prof.name} className="w-full h-full object-cover" />
                                     ) : (
                                         <div className="w-full h-full flex items-center justify-center text-gray-400">
                                            <User size={32} />
                                         </div>
                                     )}
                                 </div>
                                 <div>
                                     <h3 className="font-bold text-gray-900 dark:text-white text-lg">{prof.name}</h3>
                                     <p className="text-primary text-sm font-medium">{prof.role}</p>
                                 </div>
                                 <p className="text-sm text-gray-500 line-clamp-2">{prof.description}</p>
                             </div>
                             <div className="bg-gray-50 dark:bg-white/5 px-6 py-3 flex items-center justify-between">
                                  <div className="flex gap-3">
                                      {prof.instagram && <a href={prof.instagram} target="_blank" className="text-gray-400 hover:text-pink-500 transition-colors"><User size={16} /></a>}
                                      {prof.lattes && <a href={prof.lattes} target="_blank" className="text-gray-400 hover:text-primary transition-colors"><ExternalLink size={16} /></a>}
                                  </div>
                                 <div className="flex items-center gap-2">
                                     <button onClick={() => handleEdit(prof)} className="p-2 text-gray-500 hover:text-primary hover:bg-white dark:hover:bg-white/10 rounded-lg transition-colors">
                                         <Edit2 size={16} />
                                     </button>
                                     <button onClick={() => handleDelete(prof.id)} className="p-2 text-gray-500 hover:text-red-500 hover:bg-white dark:hover:bg-white/10 rounded-lg transition-colors">
                                         <Trash2 size={16} />
                                     </button>
                                 </div>
                             </div>
                         </div>
                     ))}
                 </div>
             ) : (
                 <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                     <User size={48} className="mb-4 opacity-50" />
                     <p className="text-lg font-medium">Nenhum profissional encontrado</p>
                 </div>
             )}
         </div>
      </div>

       {/* Drawer */}
       <div className={`fixed inset-y-0 right-0 w-full md:w-[500px] bg-white dark:bg-[#1e1a14] shadow-2xl transform transition-transform duration-300 z-50 overflow-y-auto ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="p-6 md:p-8 flex flex-col gap-8 h-full">
              <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold font-serif text-gray-900 dark:text-white">
                      {editingId ? 'Editar Profissional' : 'Novo Profissional'}
                  </h2>
                  <button onClick={() => setDrawerOpen(false)} className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                      <X size={24} />
                  </button>
              </div>

              <form onSubmit={handleSave} className="flex-1 flex flex-col gap-6">
                   {/* Image Upload */}
                   <div className="flex flex-col gap-3">
                      <label className="text-sm font-bold text-gray-500 uppercase tracking-wide">Foto do Perfil</label>
                      <div className="flex items-center gap-6">
                            <div 
                                className="relative w-24 h-24 bg-gray-50 dark:bg-white/5 rounded-full border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group shrink-0"
                                onClick={() => document.getElementById('prof-image-upload')?.click()}
                            >
                                {imagePreview ? (
                                    <img src={imagePreview} className="w-full h-full object-cover" />
                                ) : (
                                    <CloudUpload size={20} className="text-gray-400" />
                                )}
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">Alterar</div>
                            </div>
                            <input 
                                id="prof-image-upload" 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        setImageFile(e.target.files[0]);
                                    }
                                }} 
                            />
                            <div className="text-xs text-gray-400">Recomendado: Foto de rosto, quadrada ou 3:4.</div>
                      </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Nome Completo</label>
                          <input 
                              required
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              value={formData.name}
                              onChange={e => setFormData({...formData, name: e.target.value})}
                          />
                      </div>
                      <div className="col-span-2">
                           <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Cargo / Especialidade</label>
                           <input 
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              placeholder="Ex: Dermatologista, Esteticista..."
                              value={formData.role}
                              onChange={e => setFormData({...formData, role: e.target.value})}
                          />
                      </div>
                      <div className="col-span-2">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Descrição</label>
                          <textarea 
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none h-32 resize-none" 
                              value={formData.description}
                              onChange={e => setFormData({...formData, description: e.target.value})}
                          />
                      </div>
                      
                      <div className="col-span-1">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Telefone</label>
                          <input 
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              value={formData.phone}
                              onChange={e => setFormData({...formData, phone: e.target.value})}
                          />
                      </div>
                       <div className="col-span-1">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Instagram</label>
                          <input 
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              placeholder="Link ou @user"
                              value={formData.instagram}
                              onChange={e => setFormData({...formData, instagram: e.target.value})}
                          />
                      </div>
                      <div className="col-span-1">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Link do Lattes</label>
                          <input 
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              placeholder="https://lattes.cnpq.br/..."
                              value={formData.lattes}
                              onChange={e => setFormData({...formData, lattes: e.target.value})}
                          />
                      </div>
                      <div className="col-span-2">
                          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Email</label>
                          <input 
                              type="email"
                              className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary outline-none" 
                              value={formData.email}
                              onChange={e => setFormData({...formData, email: e.target.value})}
                          />
                      </div>
                  </div>

                  <div className="pt-4 mt-auto">
                      <button 
                          type="submit" 
                          disabled={uploading}
                          className="w-full bg-primary hover:bg-[#b08d4d] text-white font-bold py-4 rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                      >
                          {uploading ? 'Salvando...' : (
                              <>
                                  <Check size={20} />
                                  Salvar Profissional
                              </>
                          )}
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

export default AdminProfessionals;
