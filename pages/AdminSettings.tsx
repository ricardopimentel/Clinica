import React, { useState, useEffect } from 'react';
import { Save, CloudUpload, Lock, Globe, Phone, MapPin, Mail, Instagram, AlignLeft, RefreshCw, Check, Image as ImageIcon } from 'lucide-react';
import { ClinicInfo } from '../types';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImage } from '../lib/imageUtils';

const AdminSettings: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    
    // Image Files
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [heroFile, setHeroFile] = useState<File | null>(null);
    const [philosophyFile, setPhilosophyFile] = useState<File | null>(null);

    // Image Previews
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [heroPreview, setHeroPreview] = useState<string | null>(null);
    const [philosophyPreview, setPhilosophyPreview] = useState<string | null>(null);
    
    const [formData, setFormData] = useState<ClinicInfo>({
        name: '',
        logo: '',
        heroImage: '',
        philosophyImage: '',
        phone: '',
        address: '',
        email: '',
        instagram: '',
        description: ''
    });

    useEffect(() => {
        fetchSettings();
    }, []);

    // Effect to create previews when files are selected
    useEffect(() => {
        if (logoFile) {
            const url = URL.createObjectURL(logoFile);
            setLogoPreview(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [logoFile]);

    useEffect(() => {
        if (heroFile) {
            const url = URL.createObjectURL(heroFile);
            setHeroPreview(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [heroFile]);

    useEffect(() => {
        if (philosophyFile) {
            const url = URL.createObjectURL(philosophyFile);
            setPhilosophyPreview(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [philosophyFile]);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const docRef = doc(db, 'settings', 'clinic');
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data() as ClinicInfo;
                setFormData(data);
                setLogoPreview(data.logo);
                setHeroPreview(data.heroImage || null);
                setPhilosophyPreview(data.philosophyImage || null);
            } else {
                 // Default values
                 setFormData({
                    name: 'Instituto Hanna Pimentel',
                    logo: '',
                    heroImage: '',
                    philosophyImage: '',
                    phone: '(11) 99999-9999',
                    address: 'Av. Paulista, 1000 - São Paulo',
                    email: 'contato@institutohanna.com',
                    instagram: '@drhannapimentel',
                    description: 'Excelência em medicina estética e bem-estar.'
                 });
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setFile: React.Dispatch<React.SetStateAction<File | null>>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            let logoUrl = formData.logo;
            let heroUrl = formData.heroImage || '';
            let philosophyUrl = formData.philosophyImage || '';

            if (logoFile) {
                logoUrl = await compressImage(logoFile, 400, 0.8);
            }
            if (heroFile) {
                heroUrl = await compressImage(heroFile, 1200, 0.8); // Larger size for Hero
            }
            if (philosophyFile) {
                philosophyUrl = await compressImage(philosophyFile, 800, 0.8);
            }

            const dataToSave: ClinicInfo = {
                ...formData,
                logo: logoUrl,
                heroImage: heroUrl,
                philosophyImage: philosophyUrl
            };

            await setDoc(doc(db, 'settings', 'clinic'), dataToSave);
            setFormData(dataToSave);
            alert("Configurações salvas com sucesso!");
        } catch (error) {
            console.error("Error saving:", error);
            alert("Erro ao salvar configurações.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="flex justify-center items-center h-full"><div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div></div>;

    return (
        <div className="p-6 md:p-8 lg:p-12 max-w-4xl mx-auto pb-24">
            <div className="mb-8 text-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Configurações da Clínica</h1>
                <p className="text-gray-500 dark:text-gray-400">Gerencie as informações e imagens principais do site.</p>
            </div>

            <div className="flex flex-col gap-8">
                {/* Images Section */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <ImageIcon size={20} className="text-primary" />
                        Imagens do Site
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Logo */}
                        <div className="flex flex-col items-center gap-3">
                            <span className="text-sm font-bold text-gray-500">Logotipo</span>
                            <div 
                                className="relative w-32 h-32 bg-gray-50 dark:bg-white/5 rounded-full border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group"
                                onClick={() => document.getElementById('logo-upload')?.click()}
                            >
                                {logoPreview ? <img src={logoPreview} className="w-full h-full object-cover" /> : <CloudUpload size={24} className="text-gray-400" />}
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">Alterar</div>
                            </div>
                            <input id="logo-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, setLogoFile)} />
                        </div>

                        {/* Hero Image */}
                        <div className="flex flex-col items-center gap-3 md:col-span-2">
                            <span className="text-sm font-bold text-gray-500">Banner Principal (Hero)</span>
                            <div 
                                className="relative w-full h-32 bg-gray-50 dark:bg-white/5 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group"
                                onClick={() => document.getElementById('hero-upload')?.click()}
                            >
                                {heroPreview ? <img src={heroPreview} className="w-full h-full object-cover" /> : <CloudUpload size={24} className="text-gray-400" />}
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">Alterar Banner</div>
                            </div>
                            <input id="hero-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, setHeroFile)} />
                        </div>

                         {/* Philosophy Image */}
                         <div className="flex flex-col items-center gap-3 md:col-span-3">
                            <span className="text-sm font-bold text-gray-500">Imagem "O Instituto"</span>
                            <div 
                                className="relative w-full h-48 md:h-64 bg-gray-50 dark:bg-white/5 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-primary/50 transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden group"
                                onClick={() => document.getElementById('phil-upload')?.click()}
                            >
                                {philosophyPreview ? <img src={philosophyPreview} className="w-full h-full object-contain bg-black/5" /> : <CloudUpload size={24} className="text-gray-400" />}
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">Alterar Imagem</div>
                            </div>
                             <p className="text-xs text-gray-400">Recomendado: Imagem vertical ou quadrada.</p>
                            <input id="phil-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, setPhilosophyFile)} />
                        </div>
                    </div>
                </div>

                {/* Primary Info */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <Globe size={20} className="text-primary" />
                        Informações Gerais
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Nome da Clínica</label>
                            <input 
                                className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                type="text" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                            />
                        </div>
                         <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Instagram (Link ou @user)</label>
                            <div className="relative">
                                <Instagram className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input 
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                    type="text" 
                                    value={formData.instagram}
                                    onChange={(e) => setFormData({...formData, instagram: e.target.value})}
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                         <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Descrição / Sobre</label>
                         <div className="relative">
                            <textarea 
                                className="w-full px-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all resize-none outline-none min-h-[120px]" 
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                            ></textarea>
                         </div>
                    </div>
                </div>

                {/* Contact Info */}
                 <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <Phone size={20} className="text-primary" />
                        Contato
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Telefone</label>
                            <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input 
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                    type="text" 
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                />
                            </div>
                        </div>
                         <div>
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Email</label>
                             <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input 
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                    type="text" 
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                />
                            </div>
                        </div>
                         <div className="md:col-span-2">
                            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">Endereço</label>
                             <div className="relative">
                                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input 
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 text-gray-900 dark:text-white transition-all outline-none" 
                                    type="text" 
                                    value={formData.address}
                                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                                />
                            </div>
                        </div>
                    </div>
                </div>


                <div className="flex justify-end">
                    <button 
                        onClick={handleSave} 
                        disabled={saving}
                        className="flex items-center gap-2 bg-primary hover:bg-[#b08d4d] text-white px-8 py-3 rounded-lg font-bold text-base transition-all shadow-lg hover:shadow-primary/40 disabled:opacity-70"
                    >
                        {saving ? (
                            <>
                                <RefreshCw size={20} className="animate-spin" />
                                Salvando...
                            </>
                        ) : (
                            <>
                                <Save size={20} />
                                Salvar Alterações
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdminSettings;
