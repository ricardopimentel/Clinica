import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Edit2, Trash2, X, Save, Star, Check, User, MessageSquare, Upload 
} from 'lucide-react';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Testimonial } from '../types';
import { compressImage } from '../lib/imageUtils';

const AdminTestimonials: React.FC = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    content: '',
    rating: 5,
    image: '',
    active: true
  });

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    try {
      const q = query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Testimonial[];
      setTestimonials(list);
    } catch (error) {
      console.error("Error fetching testimonials:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await compressImage(file, 400, 0.7); // 400px width is enough for avatars
      setFormData(prev => ({ ...prev, image: base64 }));
    } catch (error) {
      console.error("Error compressing image:", error);
      alert("Erro ao processar imagem.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Edit
        const ref = doc(db, 'testimonials', editingId);
        await updateDoc(ref, { 
          ...formData,
           rating: Number(formData.rating)
        });
      } else {
        // Create
        await addDoc(collection(db, 'testimonials'), {
          ...formData,
          rating: Number(formData.rating),
          createdAt: new Date().toISOString()
        });
      }
      setIsDrawerOpen(false);
      fetchTestimonials();
      resetForm();
    } catch (error) {
      console.error("Error saving testimonial:", error);
      alert("Erro ao salvar depoimento");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este depoimento?')) {
      try {
        await deleteDoc(doc(db, 'testimonials', id));
        fetchTestimonials();
      } catch (error) {
        console.error("Error deleting:", error);
      }
    }
  };

  const handleEdit = (t: Testimonial) => {
    setEditingId(t.id);
    setFormData({
      name: t.name,
      role: t.role,
      content: t.content,
      rating: t.rating,
      image: t.image || '',
      active: t.active
    });
    setIsDrawerOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: '',
      role: '',
      content: '',
      rating: 5,
      image: '',
      active: true
    });
  };

  const filteredTestimonials = testimonials.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-center md:text-left text-[#181611]">Depoimentos</h1>
          <p className="text-gray-500 text-sm text-center md:text-left">Gerencie as avaliações dos clientes</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsDrawerOpen(true); }}
          className="bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-lg flex items-center gap-2 transition-colors shadow-sm font-medium"
        >
          <Plus size={20} />
          <span>Novo Depoimento</span>
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4 mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
         <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text"
              placeholder="Buscar por nome ou profissão..." 
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-20 text-gray-500">Carregando...</div>
        ) : filteredTestimonials.length > 0 ? (
          filteredTestimonials.map(t => (
            <div key={t.id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col relative h-full">
               <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center border border-gray-100">
                        {t.image ? (
                            <img src={t.image} alt={t.name} className="w-full h-full object-cover" />
                        ) : (
                            <User size={24} className="text-gray-400" />
                        )}
                    </div>
                    <div>
                        <h3 className="font-bold text-[#181611]">{t.name}</h3>
                        <p className="text-xs text-primary font-medium uppercase tracking-wide">{t.role}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                     <button onClick={() => handleEdit(t)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit2 size={16} />
                     </button>
                     <button onClick={() => handleDelete(t.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 size={16} />
                     </button>
                  </div>
               </div>
               
               <div className="mb-4 flex-1">
                 <div className="flex gap-1 mb-2">
                    {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} className={i < t.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
                    ))}
                 </div>
                 <p className="text-gray-600 text-sm italic leading-relaxed line-clamp-4">"{t.content}"</p>
               </div>

               <div className="mt-auto pt-4 border-t border-gray-50 flex justify-between items-center text-xs text-gray-400">
                    <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                    <span className={`px-2 py-1 rounded-full font-bold ${t.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {t.active ? 'Ativo' : 'Inativo'}
                    </span>
               </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-20 text-gray-400 bg-gray-50/50 rounded-xl border-2 border-dashed border-gray-200">
            <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
            <p>Nenhum depoimento encontrado.</p>
          </div>
        )}
      </div>

      {/* Drawer Form */}
      <div className={`fixed inset-y-0 right-0 w-full sm:w-[500px] bg-white shadow-2xl transform transition-transform duration-300 z-50 ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
         <div className="h-full flex flex-col">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
               <h2 className="text-xl font-bold text-[#181611]">
                 {editingId ? 'Editar Depoimento' : 'Novo Depoimento'}
               </h2>
               <button onClick={() => setIsDrawerOpen(false)} className="text-gray-400 hover:text-gray-600">
                 <X size={24} />
               </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Paciente</label>
                    <input 
                      required
                      type="text" 
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Profissão / Cargo (Opcional)</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      value={formData.role}
                      onChange={e => setFormData({...formData, role: e.target.value})}
                      placeholder="Ex: Advogada, Empresária..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Conteúdo do Depoimento</label>
                    <textarea 
                      required
                      rows={5}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                      value={formData.content}
                      onChange={e => setFormData({...formData, content: e.target.value})}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Avaliação (1-5)</label>
                        <div className="relative">
                            <select 
                                className="w-full px-4 py-2 border border-gray-200 rounded-lg appearance-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                value={formData.rating}
                                onChange={e => setFormData({...formData, rating: Number(e.target.value)})}
                            >
                                <option value="5">5 Estrelas</option>
                                <option value="4">4 Estrelas</option>
                                <option value="3">3 Estrelas</option>
                                <option value="2">2 Estrelas</option>
                                <option value="1">1 Estrela</option>
                            </select>
                            <Star size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none fill-current" />
                        </div>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                        <select 
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            value={formData.active ? 'true' : 'false'}
                            onChange={e => setFormData({...formData, active: e.target.value === 'true'})}
                        >
                            <option value="true">Ativo</option>
                            <option value="false">Inativo</option>
                        </select>
                     </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Foto do Paciente</label>
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-200">
                             {formData.image ? (
                                 <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                             ) : (
                                 <div className="w-full h-full flex items-center justify-center">
                                      <User size={32} className="text-gray-400" />
                                 </div>
                             )}
                        </div>
                        <label className="flex-1 cursor-pointer group">
                             <div className="flex items-center gap-2 px-4 py-2 border border-dashed border-gray-300 rounded-lg group-hover:bg-primary/5 group-hover:border-primary/50 transition-colors">
                                 <Upload size={20} className="text-gray-400 group-hover:text-primary" />
                                 <span className="text-sm text-gray-500 group-hover:text-primary">Carregar foto</span>
                             </div>
                             <input 
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                             />
                        </label>
                        {formData.image && (
                            <button 
                                type="button"
                                onClick={() => setFormData({...formData, image: ''})}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                title="Remover foto"
                            >
                                <X size={20} />
                            </button>
                        )}
                    </div>
                </div>
            </form>

            <div className="p-6 border-t border-gray-100 bg-gray-50/50">
                <button 
                  onClick={handleSave}
                  className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <Save size={20} />
                  <span>Salvar Depoimento</span>
                </button>
            </div>
         </div>
      </div>

       {/* Overlay */}
       {isDrawerOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminTestimonials;
