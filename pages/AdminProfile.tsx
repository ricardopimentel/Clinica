import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { auth, googleProvider, db } from '../lib/firebase';
import { linkWithPopup, unlink, fetchSignInMethodsForEmail, User, GoogleAuthProvider } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { User as UserIcon, Mail, Calendar, CheckCircle, AlertCircle, Link as LinkIcon, Trash2 } from 'lucide-react';

const AdminProfile: React.FC = () => {
    const { systemUser, user, setGoogleAccessToken } = useAuth();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    const isGoogleConnected = user?.providerData.some(p => p.providerId === 'google.com');

    const handleLinkGoogle = async () => {
        if (!user) return;
        setLoading(true);
        setMessage(null);
        try {
            // Force re-consent to ensure we get the Calendar scope
            googleProvider.setCustomParameters({
                prompt: 'consent'
            });

            const result = await linkWithPopup(user, googleProvider);
            const credential = GoogleAuthProvider.credentialFromResult(result);
            const token = credential?.accessToken;
            if (token) {
                setGoogleAccessToken(token);
            }

            // Update status in Firestore
            await updateDoc(doc(db, 'users', user.uid), {
                googleCalendarConnected: true,
                googleEmail: result.user.providerData.find(p => p.providerId === 'google.com')?.email
            });

            setMessage({ type: 'success', text: 'Conta Google vinculada com sucesso! Agora podemos sincronizar sua agenda.' });
        } catch (error: any) {
            console.error("Link Error:", error);
            if (error.code === 'auth/credential-already-in-use') {
                setMessage({ type: 'error', text: 'Esta conta Google já está vinculada a outro usuário.' });
            } else {
                setMessage({ type: 'error', text: 'Erro ao vincular conta: ' + error.message });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleUnlinkGoogle = async () => {
        if (!user || !isGoogleConnected) return;
        if (!window.confirm("Tem certeza que deseja desvincular o Google Calendar?")) return;
        
        setLoading(true);
        setMessage(null);
        try {
            // Find the provider object
            const provider = user.providerData.find(p => p.providerId === 'google.com');
            if (provider) {
                await unlink(user, provider.providerId);
                
                await updateDoc(doc(db, 'users', user.uid), {
                    googleCalendarConnected: false,
                    googleEmail: null
                });

                setMessage({ type: 'success', text: 'Conta Google desvinculada.' });
            }
        } catch (error: any) {
             console.error("Unlink Error:", error);
             setMessage({ type: 'error', text: 'Erro ao desvincular: ' + error.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Meu Perfil</h2>
                <p className="text-gray-500 dark:text-gray-400">Gerencie suas informações e integrações.</p>
            </div>

            {message && (
                <div className={`p-4 rounded-lg flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                    <p>{message.text}</p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Personal Info */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <UserIcon className="text-primary" size={20} />
                        Dados Pessoais
                    </h3>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase">Nome</label>
                            <p className="font-medium text-gray-900 dark:text-white text-lg">{systemUser?.name || '---'}</p>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase">Email de Acesso</label>
                            <div className="flex items-center gap-2 mt-1">
                                <Mail size={16} className="text-gray-400" />
                                <p className="font-medium text-gray-900 dark:text-white">{systemUser?.email || '---'}</p>
                            </div>
                        </div>
                        <div>
                             <label className="text-xs font-bold text-gray-500 uppercase">Função</label>
                             <span className="inline-block mt-1 px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-full text-xs font-bold uppercase tracking-wider">
                                {systemUser?.role || 'Usuário'}
                             </span>
                        </div>
                    </div>
                </div>

                {/* Integrations */}
                <div className="bg-white dark:bg-[#1e1a14] p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <LinkIcon className="text-primary" size={20} />
                        Integrações
                    </h3>

                    <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-xl">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                                    <Calendar size={24} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 dark:text-white">Google Calendar</h4>
                                    <p className="text-xs text-gray-500">Sincronize seus agendamentos automaticamente.</p>
                                </div>
                            </div>
                            {isGoogleConnected ? (
                                <span className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                    <CheckCircle size={12} />
                                    Conectado
                                </span>
                            ) : (
                                <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                                    Desconectado
                                </span>
                            )}
                        </div>

                        {isGoogleConnected ? (
                            <div className="space-y-3">
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Sua conta está vinculada. 
                                    {/* Show linked email if possible */}
                                    {user?.providerData.find(p => p.providerId === 'google.com')?.email && (
                                        <span className="block font-medium text-gray-900 dark:text-white mt-1">
                                            {user.providerData.find(p => p.providerId === 'google.com')?.email}
                                        </span>
                                    )}
                                </p>
                                
                                <button 
                                    onClick={handleUnlinkGoogle}
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium"
                                >
                                    <Trash2 size={16} />
                                    Desvincular
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <p className="text-sm text-gray-500">
                                    Vincule sua conta Google para ativar a sincronização.
                                </p>
                                <button 
                                    onClick={handleLinkGoogle}
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-bold shadow-md shadow-blue-600/20"
                                >
                                    <Calendar size={18} />
                                    Conectar Google Calendar
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminProfile;
