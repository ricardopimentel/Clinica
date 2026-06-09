import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Shield, User, Mail, CheckCircle, XCircle } from 'lucide-react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SystemUser, Professional } from '../types';

const AdminUsers: React.FC = () => {
    const [users, setUsers] = useState<SystemUser[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
    const [formData, setFormData] = useState<Partial<SystemUser>>({
        name: '',
        email: '',

        role: 'recepcionista',
        professionalId: '',
        active: true
    });

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, 'users'), orderBy('name'));
            const snapshot = await getDocs(q);
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SystemUser));
            setUsers(data);
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfessionals = async () => {
        try {
            const q = query(collection(db, 'professionals'), orderBy('name'));
            const snapshot = await getDocs(q);
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Professional));
            setProfessionals(data);
        } catch (error) {
            console.error("Error fetching professionals:", error);
        }
    };

    useEffect(() => {

        fetchUsers();
        fetchProfessionals();
    }, []);

    const filteredUsers = users.filter(user => 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (editingUser) {
                await updateDoc(doc(db, 'users', editingUser.id), {
                    ...formData
                });
                alert("Usuário atualizado com sucesso!");
            } else {
                // Create user in Firebase Auth using a secondary app instance
                // This prevents logging out the current admin
                const { initializeApp, deleteApp } = await import("firebase/app");
                const { getAuth, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } = await import("firebase/auth");
                const { firebaseConfig } = await import("../lib/firebase");

                // Initialize secondary app
                const secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
                const secondaryAuth = getAuth(secondaryApp);
                secondaryAuth.languageCode = 'pt'; // Force Portuguese

                try {
                    // Generate a random temporary password
                    const tempPassword = Math.random().toString(36).slice(-8) + "Aa1!";
                    
                    // Create the user
                    console.log("Creating user for:", formData.email);
                    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, formData.email!, tempPassword);
                    const newUser = userCredential.user;
                    console.log("User created:", newUser.uid);

                    // Send password reset email (acts as invite/set password)
                    console.log("Sending reset email to:", formData.email);
                    await sendPasswordResetEmail(secondaryAuth, formData.email!);
                    console.log("Email sent successfully");

                    // Create Firestore record
                    await addDoc(collection(db, 'users'), {
                        ...formData,
                        uid: newUser.uid, // Link with Auth UID
                        createdAt: new Date().toISOString()
                    });

                    // Sign out and cleanup
                    await signOut(secondaryAuth);
                    await deleteApp(secondaryApp);

                    alert(`Usuário criado com sucesso! Verifique a pasta de SPAM. Um e-mail foi enviado para ${formData.email}.`);
                } catch (authError: any) {
                    console.error("Auth Error Detail:", authError);
                    if (authError.code === 'auth/email-already-in-use') {
                        throw new Error("Este email já está em uso por outro usuário.");
                    }
                    if (authError.code === 'auth/operation-not-allowed') {
                        throw new Error("O provedor de Email/Senha não está habilitado no Firebase Console.");
                    }
                    throw new Error(`Erro na autenticação: ${authError.message}`);
                }
            }
            setIsModalOpen(false);
            setEditingUser(null);
            resetForm();
            fetchUsers();
        } catch (error: any) {
            console.error("Error saving user:", error);
            alert(error.message || "Erro ao salvar usuário.");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm("Tem certeza que deseja excluir este usuário?")) {
            try {
                await deleteDoc(doc(db, 'users', id));
                setUsers(prev => prev.filter(u => u.id !== id));
            } catch (error) {
                console.error("Error deleting user:", error);
                alert("Erro ao excluir usuário.");
            }
        }
    };

    const openEdit = (user: SystemUser) => {
        setEditingUser(user);
        setFormData({
            name: user.name,
            email: user.email,
            role: user.role,
            professionalId: user.professionalId || '',
            active: user.active
        });
        setIsModalOpen(true);
    };

    const openNew = () => {
        setEditingUser(null);
        resetForm();
        setIsModalOpen(true);
    };

    const resetForm = () => {
        setFormData({
            name: '',
            email: '',
            role: 'recepcionista',
            professionalId: '',
            active: true
        });
    };

    return (
        <div className="p-4 md:p-8 lg:px-12 lg:py-10 flex flex-col gap-6">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-center md:text-left">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">Usuários do Sistema</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        Gerencie quem tem acesso ao painel administrativo.
                    </p>
                </div>
                <button 
                    onClick={openNew}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-bold shadow-md"
                >
                    <Plus size={20} />
                    Novo Usuário
                </button>
            </div>

            {/* Search */}
            <div className="bg-white dark:bg-[#1e1a14] p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
                <div className="relative">
                    <Search size={20} className="absolute left-3 top-3 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por nome ou email..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                    />
                </div>
            </div>

            {/* Users List */}
            <div className="bg-white dark:bg-[#1e1a14] rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Usuário</th>
                                <th className="px-6 py-4">Função</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {loading ? (
                                <tr><td colSpan={4} className="p-8 text-center text-gray-500">Carregando...</td></tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr><td colSpan={4} className="p-8 text-center text-gray-500">Nenhum usuário encontrado.</td></tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500">
                                                    <User size={20} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-gray-900 dark:text-white">{user.name}</p>
                                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                                        <Mail size={12} />
                                                        {user.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                user.role === 'admin' 
                                                ? 'bg-purple-50 text-purple-700 border-purple-100' 
                                                : user.role === 'recepcionista'
                                                ? 'bg-blue-50 text-blue-700 border-blue-100'
                                                : 'bg-green-50 text-green-700 border-green-100'
                                            }`}>
                                                <Shield size={10} />
                                                {user.role === 'admin' ? 'Administrador' : user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {user.active ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
                                                    <CheckCircle size={14} /> Ativo
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500">
                                                    <XCircle size={14} /> Inativo
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button 
                                                    onClick={() => openEdit(user)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Editar"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(user.id)}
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

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-[#1e1a14] w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-fade-in-up">
                        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-white/5">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <XCircle size={24} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome Completo</label>
                                <input 
                                    type="text" 
                                    required
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                    className="w-full px-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                                <input 
                                    type="email" 
                                    required
                                    value={formData.email}
                                    onChange={e => setFormData({...formData, email: e.target.value})}
                                    className="w-full px-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Função</label>
                                <select 
                                    value={formData.role}
                                    onChange={e => setFormData({...formData, role: e.target.value as any})}
                                    className="w-full px-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                                >
                                    <option value="recepcionista">Recepcionista</option>
                                    <option value="profissional">Profissional</option>
                                    <option value="admin">Administrador</option>
                                </select>
                            </div>

                            {formData.role === 'profissional' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vincular Profissional</label>
                                    <select 
                                        value={formData.professionalId}
                                        onChange={e => setFormData({...formData, professionalId: e.target.value})}
                                        className="w-full px-3 py-2 border rounded-lg dark:bg-black/20 dark:border-gray-700 outline-none"
                                        required
                                    >
                                        <option value="">Selecione um profissional...</option>
                                        {professionals.map(pro => (
                                            <option key={pro.id} value={pro.id}>{pro.name}</option>
                                        ))}
                                    </select>
                                    <p className="text-xs text-gray-500 mt-1">Isso permitirá que o usuário veja apenas seus próprios dados.</p>
                                </div>
                            )}

                            <div className="pt-2">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input 
                                        type="checkbox"
                                        checked={formData.active}
                                        onChange={e => setFormData({...formData, active: e.target.checked})}
                                        className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                                    />
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usuário Ativo</span>
                                </label>
                            </div>

                            {!editingUser && (
                                <div className="p-3 bg-yellow-50 text-yellow-800 text-xs rounded-lg flex items-start gap-2">
                                    <CheckCircle size={14} className="mt-0.5 shrink-0" />
                                    <span>
                                        O cadastro de senha deve ser feito separadamente ou no primeiro acesso (dependendo da configuração de autenticação).
                                    </span>
                                </div>
                            )}

                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                    Salvar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
};

export default AdminUsers;
