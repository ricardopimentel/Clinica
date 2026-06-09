import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flower, ArrowRight, Lock, Mail, AlertCircle } from 'lucide-react';
import { IMAGES } from '../types';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';

const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/admin');
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.code === 'auth/invalid-login-credentials' || err.code === 'auth/invalid-email' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('Email ou senha incorretos.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Muitas tentativas. Tente novamente mais tarde.');
      } else {
        setError('Falha ao fazer login. Verifique suas credenciais.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-background-light">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-primary/10">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${IMAGES.hero}')` }}></div>
        <div className="absolute inset-0 bg-[#1e1a14]/60 mix-blend-multiply"></div>
        <div className="relative z-10 flex flex-col justify-between p-16 h-full text-white">
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <Flower size={40} className="text-primary" />
                    <span className="text-2xl font-serif font-bold tracking-tight">Instituto Hanna Pimentel</span>
                </div>
            </div>
            <div className="max-w-md">
                <blockquote className="text-3xl font-serif italic leading-relaxed mb-6">
                    "A beleza é a harmonia entre o corpo, a mente e a alma. Nosso papel é realçar o que há de melhor em cada um."
                </blockquote>
                <p className="font-medium text-white/80">— Portal Administrativo</p>
            </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="max-w-md w-full space-y-8 animate-fade-in-up">
            <div className="text-center lg:text-left">
                <div className="lg:hidden flex justify-center mb-6">
                    <div className="p-3 bg-primary/10 rounded-full text-primary">
                        <Flower size={40} />
                    </div>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 font-serif mb-3">Bem-vindo de volta</h2>
                <p className="text-gray-500">Insira suas credenciais para acessar o painel de gerenciamento da clínica.</p>
            </div>

            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 block" htmlFor="email">Email Corporativo</label>
                    <div className="relative">
                        <input 
                            id="email"
                            type="email" 
                            required
                            placeholder="nome@instituto.com.br"
                            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-gray-800"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <Mail className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="text-sm font-bold text-gray-700 block" htmlFor="password">Senha</label>
                        <a href="#" className="text-xs font-semibold text-primary hover:text-primary-dark transition-colors">Esqueceu a senha?</a>
                    </div>
                    <div className="relative">
                        <input 
                            id="password"
                            type="password" 
                            required
                            placeholder="••••••••"
                            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-gray-800"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Lock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    </div>
                </div>

                <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transform transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        <>
                            <span>Acessar Painel</span>
                            <ArrowRight size={20} />
                        </>
                    )}
                </button>
            </form>

            <div className="pt-6 border-t border-gray-100 text-center">
                <p className="text-sm text-gray-400">
                    Acesso restrito a funcionários autorizados.
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;