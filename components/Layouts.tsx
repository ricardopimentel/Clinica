import React, { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { 
  Menu, X, Flower, Calendar, Instagram, Facebook, Linkedin, 
  MapPin, Phone, Mail, LayoutDashboard, Inbox, Syringe, Users, 
  Settings, Bell, HelpCircle, LogOut, Sparkles, ClipboardList, UserCog, MessageSquare, Wrench,
  Download, Smartphone
} from 'lucide-react';
import { IMAGES } from '../types';

import { useClinic } from '../contexts/ClinicContext';
import { useAuth } from '../contexts/AuthContext';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

// --- Public Layout ---

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { clinic, loading } = useClinic();
  const isProceduresPage = location.pathname === '/procedures';

  const [activeTab, setActiveTab] = useState('Home');
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const tabsRef = React.useRef<{ [key: string]: HTMLAnchorElement | null }>({});

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  React.useEffect(() => {
    const isDismissed = localStorage.getItem('pwa-install-dismissed');
    if (isDismissed) {
      setDismissedInstall(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      console.log('PWA was installed successfully');
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User prompt outcome: ${outcome}`);
    setDeferredPrompt(null);
  };

  const dismissBanner = () => {
    localStorage.setItem('pwa-install-dismissed', 'true');
    setDismissedInstall(true);
  };


  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'O Instituto', path: '/#institute' },
    { name: 'Tratamentos', path: '/#procedures' },
    { name: 'Profissionais', path: '/#professionals' },
    { name: 'Depoimentos', path: '/#testimonials' },
    { name: 'Resultados', path: '/#results' },
  ];

  const updateIndicator = () => {
    const currentTab = tabsRef.current[activeTab];
    if (currentTab) {
      setIndicatorStyle({
        left: currentTab.offsetLeft,
        width: currentTab.offsetWidth
      });
    }
  };

  React.useEffect(() => {
    updateIndicator();
    // Recalculate on window resize
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeTab]);

  // Scroll Spy to update activeTab
  React.useEffect(() => {
    const handleScroll = () => {
        // If not home or procedures page (conceptually), we might not spy
        // But logic below relies on home sections.
        if (location.pathname !== '/' && location.pathname !== '/procedures') return;

        const sections = navLinks.filter(l => l.path.includes('/#')).map(l => l.path.split('#')[1]);
        let currentSection = 'Home';

        // Check if at top
        if (window.scrollY < 100) {
            currentSection = 'Home';
        } else {
            for (const sectionId of sections) {
                const element = document.getElementById(sectionId);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    // Expanded detection range
                    if (rect.top <= 200 && rect.bottom >= 200) {
                        const link = navLinks.find(l => l.path.includes(sectionId));
                        if (link) currentSection = link.name;
                        break;
                    }
                }
            }
        }
        
        // Override for explicit page loads not handled by scroll spy immediately
        if (location.pathname === '/procedures') {
           if (activeTab !== 'Tratamentos') setActiveTab('Tratamentos');
           return;
        }

        if (activeTab !== currentSection) {
            setActiveTab(currentSection);
        }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTab, location.pathname]);

  // Set active tab on location change (Initial Load)
  React.useEffect(() => {
      if (location.pathname === '/procedures') {
          setActiveTab('Tratamentos');
      } else if (location.pathname === '/' && !location.hash) {
          setActiveTab('Home');
      }
  }, [location.pathname]);


  return (
    <div className="flex flex-col min-h-screen">
      {/* Header - Liquid Glass Style */}
      <header className="fixed top-0 left-0 z-50 w-full transition-all duration-300 backdrop-blur-lg border-b shadow-sm bg-[rgb(113_113_113_/_23%)] border-white/40 supports-[backdrop-filter]:bg-[rgb(113_113_113_/_23%)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 cursor-pointer group" onClick={() => setActiveTab('Home')}>
              {loading ? (
                 <>
                   <div className="h-10 w-10 rounded-full bg-black/5 animate-pulse"></div>
                   <div className="flex flex-col gap-1">
                      <div className="h-4 w-32 bg-black/5 animate-pulse rounded"></div>
                      <div className="h-2 w-20 bg-black/5 animate-pulse rounded"></div>
                   </div>
                 </>
              ) : (
                <>
                  {clinic?.logo ? (
                      <img src={clinic.logo} alt="Logo" className="h-10 w-auto object-contain" />
                  ) : (
                    <div className="text-primary group-hover:scale-105 transition-transform duration-300">
                        <Flower size={32} strokeWidth={1.5} />
                    </div>
                  )}
                  <div className="flex flex-col items-center">
                    <h2 className="text-base font-bold leading-tight tracking-tight font-serif uppercase text-[#181611] [text-shadow:_0_0_12px_rgb(255_255_255_/_60%)]">
                        {clinic?.name || 'Instituto'}
                    </h2>
                    <span className="text-[10px] uppercase tracking-[0.2em] font-medium text-primary [text-shadow:_0_1px_1px_rgba(0,0,0,0.2)]">Estética</span>
                  </div>
                </>
              )}
            </Link>

            {/* Desktop Nav - Sliding Indicator */}
            <div className="hidden md:flex items-center gap-8 relative">
              <nav className="flex relative p-1 rounded-full border border-white/10 transition-colors duration-300 bg-white/10">
                {/* Sliding Background Pill */}
                <div 
                    className="absolute top-1 bottom-1 bg-white/20 rounded-full transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) -z-10 shadow-sm"
                    style={{ left: indicatorStyle.left, width: indicatorStyle.width }}
                >
                     {/* Glossy overlay */}
                     <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent rounded-full opacity-50"></div>
                </div>

                {navLinks.map((link) => (
                  <Link 
                    key={link.name}
                    to={link.path} 
                    ref={el => tabsRef.current[link.name] = el}
                    onClick={(e) => {
                        setActiveTab(link.name);
                        // Manual smooth scroll
                        if (location.pathname === '/' && link.path.startsWith('/#')) {
                             const id = link.path.split('#')[1];
                             const element = document.getElementById(id);
                             if (element) {
                               element.scrollIntoView({ behavior: 'smooth' });
                             }
                        } else if (link.path === '/') {
                             window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                    }}
                    className={`relative px-5 py-2 text-sm font-medium leading-normal transition-all duration-300 rounded-full ${activeTab === link.name ? 'text-primary font-bold [text-shadow:_0_0_12px_rgb(0_0_0_/_30%)]' : 'text-[#181611] hover:text-primary [text-shadow:_0_0_12px_rgb(255_255_255_/_60%)]'}`}
                  >
                    {link.name}
                  </Link>
                ))}
              </nav>
              {deferredPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-primary hover:bg-primary-dark transition-all duration-300 rounded-full shadow-md hover:scale-105"
                  title="Instalar aplicativo da clínica"
                >
                  <Download size={14} />
                  <span>Instalar App</span>
                </button>
              )}
            </div>

            {/* Mobile Menu Icon */}
            <div className={`md:hidden ${isProceduresPage ? 'text-white' : 'text-[#181611]'}`}>
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                {mobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-20 left-0 w-full bg-white border-b border-gray-100 p-4 flex flex-col gap-4 shadow-lg text-[#181611]">
             {navLinks.map((link) => (
                <Link 
                  key={link.name}
                  to={link.path} 
                  className="text-base font-medium py-2 border-b border-gray-50 bg-transparent"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
              {deferredPrompt && (
                <button 
                  onClick={() => {
                    handleInstallClick();
                    setMobileMenuOpen(false);
                  }}
                  className="bg-[#1e1a14] hover:bg-black text-center text-white text-sm font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Download size={16} />
                  Instalar Aplicativo
                </button>
              )}
              <Link to="/procedures" className="bg-primary text-center text-white text-sm font-bold py-3 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
                Agendar Consulta
              </Link>
              <Link to="/admin" className="text-center text-gray-400 text-xs mt-2" onClick={() => setMobileMenuOpen(false)}>
                Área do Especialista
              </Link>
          </div>
        )}
      </header>

      <main className="flex-grow">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-[#1e1a14] text-white pt-20 pb-10 border-t border-white/5 relative z-10" id="contact">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-center gap-12 lg:gap-40 mb-16">
            <div className="flex flex-col gap-6">
              <h4 className="text-lg font-serif font-bold text-white/90">Menu</h4>
              <div className="flex flex-col gap-3">
                {navLinks.map(link => (
                  <Link key={link.name} to={link.path} className="text-gray-400 hover:text-primary transition-colors text-sm">{link.name}</Link>
                ))}
                <Link to="/admin/login" className="text-gray-400 hover:text-primary transition-colors text-sm">Área Administrativa</Link>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <h4 className="text-lg font-serif font-bold text-white/90">Contato</h4>
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <MapPin className="text-primary shrink-0 mt-1" size={20} />
                  <span className="text-gray-400 text-sm">{clinic?.address || 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="text-primary shrink-0" size={20} />
                  <span className="text-gray-400 text-sm">{clinic?.phone || '(11) 99999-9999'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="text-primary shrink-0" size={20} />
                  <span className="text-gray-400 text-sm">{clinic?.email || 'contato@institutohanna.com.br'}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-500 text-xs text-center md:text-left">© {new Date().getFullYear()} {clinic?.name || 'Instituto Hanna'}. Todos os direitos reservados.</p>
            <div className="flex items-center gap-6">
              {clinic?.instagram && (
                <a 
                  href={clinic.instagram.startsWith('http') ? clinic.instagram : `https://instagram.com/${clinic.instagram.startsWith('@') ? clinic.instagram.substring(1) : clinic.instagram}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-primary transition-colors"
                  title="Siga-nos no Instagram"
                >
                  <Instagram size={18} />
                </a>
              )}
              <a href="#" className="text-gray-500 hover:text-white text-xs transition-colors">Política de Privacidade</a>
              <a href="#" className="text-gray-500 hover:text-white text-xs transition-colors">Termos de Uso</a>
              <Link to="/admin/login" className="text-gray-600 hover:text-primary text-xs transition-colors">Área Restrita</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Schedule Button - Simple Style (Hidden on Procedures Page) */}
      {!isProceduresPage && (
        <Link 
            to="/procedures" 
            className="fixed bottom-8 right-8 z-50 group hover:-translate-y-1 transition-transform duration-300"
        >
            <div className="bg-primary/70 backdrop-blur-md border border-white/20 hover:bg-primary/80 text-white font-bold py-4 px-8 rounded-full flex items-center gap-3 transition-colors shadow-xl">
                <span className="uppercase tracking-widest text-xs">Agendar</span>
                <Calendar size={20} />
            </div>
        </Link>
      )}

      {/* Floating Install PWA Banner */}
      {deferredPrompt && !dismissedInstall && (
        <div className="fixed bottom-28 left-8 z-50 max-w-xs sm:max-w-sm bg-white/95 backdrop-blur border border-gray-100 rounded-2xl p-4 shadow-2xl flex flex-col gap-3 transition-all duration-300">
          <div className="flex justify-between items-start gap-3">
            <div className="flex gap-3">
              <div className="bg-primary/10 text-primary p-2 rounded-xl h-10 w-10 flex items-center justify-center shrink-0">
                <Smartphone size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900">Instale nosso Web App</h4>
                <p className="text-xs text-gray-500 mt-0.5">Acesse a clínica direto da tela inicial para agendamentos mais rápidos.</p>
              </div>
            </div>
            <button onClick={dismissBanner} className="text-gray-400 hover:text-gray-600 transition-colors shrink-0">
              <X size={16} />
            </button>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleInstallClick}
              className="bg-primary hover:bg-primary-dark text-white text-xs font-bold py-2 px-4 rounded-xl flex-1 transition-colors text-center"
            >
              Instalar
            </button>
            <button 
              onClick={dismissBanner}
              className="border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-medium py-2 px-4 rounded-xl transition-colors"
            >
              Agora não
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Admin Layout ---

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const { systemUser, logout } = useAuth(); // Get systemUser

  console.log("AdminLayout Render - Role:", systemUser?.role);

  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, roles: ['admin', 'recepcionista', 'profissional'] },
    { name: 'Solicitações', path: '/admin/requests', icon: Inbox, badge: true, roles: ['admin', 'recepcionista'] },
    { name: 'Agenda', path: '/admin/agenda', icon: Calendar, roles: ['admin', 'recepcionista', 'profissional'] },
    { name: 'Atendimentos', path: '/admin/attendance', icon: ClipboardList, roles: ['admin', 'profissional'] },
    { name: 'Procedimentos', path: '/admin/procedures', icon: Syringe, roles: ['admin'] },
    { name: 'Resultados', path: '/admin/results', icon: Sparkles, roles: ['admin'] },
    { name: 'Depoimentos', path: '/admin/testimonials', icon: MessageSquare, roles: ['admin'] },
    { name: 'Clientes', path: '/admin/clients', icon: Users, roles: ['admin', 'recepcionista'] },
    { name: 'Usuários', path: '/admin/users', icon: UserCog, roles: ['admin'] },
    { name: 'Profissionais', path: '/admin/professionals', icon: UserCog, roles: ['admin'] },
    { name: 'Configurações', path: '/admin/settings', icon: Settings, roles: ['admin'] },
  ];

  const handleLogout = async () => {
    try {
        await logout();
    } catch (error) {
        console.error("Logout error:", error);
    }
  };

  return (
    <div className="bg-background-light dark:bg-background-dark text-gray-900 dark:text-gray-100 h-screen flex overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-[#1e1a14] border-r border-gray-200 dark:border-gray-800 flex flex-col transform transition-transform duration-300 md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-20 flex items-center px-6 border-b border-gray-100 dark:border-gray-800">
           <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
               <Flower className="text-primary" size={20} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-bold leading-tight text-gray-900 dark:text-white">Instituto Hanna</h1>
              <p className="text-xs text-primary font-medium">Admin Panel</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-1">
           {(() => {
            const visibleItems = menuItems.filter(item => systemUser && item.roles && item.roles.includes(systemUser.role));
            
            if (visibleItems.length === 0) {
                 console.warn("AdminLayout: No menu items visible. Role:", systemUser?.role);
                 
                 const { user } = useAuth();

                 const fixProfile = async () => {
                     if (!user) return;
                     try {
                         console.log("Fixing profile for:", user.uid);
                         await setDoc(doc(db, 'users', user.uid), {
                             uid: user.uid,
                             name: user.displayName || user.email?.split('@')[0] || 'Admin',
                             email: user.email,
                             role: 'admin',
                             active: true,
                             createdAt: new Date().toISOString()
                         });
                         alert("Perfil de administrador restaurado! Recarregue a página.");
                         window.location.reload();
                     } catch (error) {
                         console.error("Error fixing profile:", error);
                         alert("Erro ao criar perfil. Verifique o console.");
                     }
                 };

                 return (
                     <div className="px-4 py-8 flex flex-col items-center gap-4 text-center">
                         <div className="p-3 bg-yellow-50 rounded-full text-yellow-600">
                             <UserCog size={24} />
                         </div>
                         <div>
                             <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Perfil incompleto</p>
                             <p className="text-xs text-gray-500 mt-1">Seu usuário não possui um papel definido ({systemUser?.role || 'Sem perfil'}).</p>
                         </div>
                         <button 
                             onClick={fixProfile}
                             className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary-dark transition-colors"
                         >
                             <Wrench size={16} />
                             <span>Reparar Perfil (Admin)</span>
                         </button>
                     </div>
                 );
            }

            return visibleItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.name}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group ${isActive ? 'bg-primary/10 text-primary' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
              >
                <Icon size={20} className={isActive ? 'fill-current' : 'text-gray-400 group-hover:text-primary'} />
                <span className={`text-sm font-medium ${isActive ? 'font-bold' : ''}`}>{item.name}</span>
              </Link>
            )
          });
          })()}
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3 px-2 mb-3">
             <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                 {systemUser?.name.charAt(0) || 'U'}
             </div>
             <div className="flex-1 min-w-0">
                 <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{systemUser?.name || 'Carregando...'}</p>
                 <p className="text-xs text-gray-500 capitalize">{systemUser?.role || 'Usuário'}</p>
             </div>
          </div>
          <Link 
            to="/admin/profile"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3 py-2 w-full text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 rounded-lg transition-colors mb-1"
          >
            <UserCog size={20} />
            <span>Meu Perfil</span>
          </Link>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 w-full text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors"
          >
            <LogOut size={20} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Mobile Header */}
        <header className="h-16 flex md:hidden items-center justify-between px-4 bg-white dark:bg-[#1e1a14] border-b border-gray-200 dark:border-gray-800 shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 text-gray-600 dark:text-gray-300">
            <Menu size={24} />
          </button>
          <span className="font-bold text-lg">Instituto Hanna</span>
          <div className="h-8 w-8 rounded-full bg-primary/20"></div>
        </header>
        
        <div className="flex-1 overflow-y-auto scroll-smooth">
             <Outlet />
        </div>
      </main>
      
      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)}></div>
      )}
    </div>
  );
};