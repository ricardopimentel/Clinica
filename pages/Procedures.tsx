import React, { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle, Diamond, User, MessageCircle, Send, ChevronDown, Sun, SunMoon, Mail, Calendar, CreditCard, Search, X, Info, Clock } from 'lucide-react';
import { collection, getDocs, query, addDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Procedure, Professional, Client } from '../types';

import { validateCPF } from '../lib/validators';

const Procedures: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [filter, setFilter] = useState<'Facial' | 'Corporal'>('Facial');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination State
  const [visibleCount, setVisibleCount] = useState(6);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerTarget = React.useRef(null);

  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Booking Form State
  const [booking, setBooking] = useState({
    name: '',
    whatsapp: '',
    email: '',
    cpf: '',
    birthDate: '',
    procedureId: '',
    professionalId: '',
    period: '',
  });

  const [sending, setSending] = useState(false);
  
  // Smart Validation & Search State
  const [cpfChecked, setCpfChecked] = useState(false);
  const [checkingCpf, setCheckingCpf] = useState(false);
  const [isExistingClient, setIsExistingClient] = useState(false);
  const [showFields, setShowFields] = useState(false); // Controls visibility of personal fields
  const [searchResults, setSearchResults] = useState<Client[]>([]); // Stores matching clients
  const [showDropdown, setShowDropdown] = useState(false); // Controls dropdown visibility

  // Helper for masking
  const formatCPF = (value: string) => {
    return value
      .replace(/\D/g, '') // Remove non-digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})\d+?$/, '$1'); // Limits to 14 chars
  };

  // Search Logic (triggered on input change)
  const handleCpfChange = async (val: string) => {
    const masked = formatCPF(val);
    
    // Reset state on change
    setIsExistingClient(false);
    setBooking(prev => ({ 
        ...prev, 
        cpf: masked, 
        name: '', whatsapp: '', email: '', birthDate: '' 
    }));

    const clean = masked.replace(/\D/g, '');
    
    // Clear state if empty
    if (clean.length === 0) {
        setSearchResults([]);
        setShowDropdown(false);
        setShowFields(false);
        return;
    }

    // Search if length > 3 (Partial or Full)
    if (clean.length > 2) {
        setCheckingCpf(true);
        try {
            const clientsRef = collection(db, 'clients');
            const q = query(clientsRef, 
                where('cpf', '>=', masked), 
                where('cpf', '<=', masked + '\uf8ff')
            );
            
            const snapshot = await getDocs(q);
            const matches: Client[] = [];
            snapshot.forEach(doc => matches.push({ id: doc.id, ...doc.data() } as Client));
            
            setSearchResults(matches.slice(0, 5)); 
            setShowDropdown(matches.length > 0);

            if (masked.length === 14 && matches.length === 0) {
                setShowFields(true);
            } else {
                 setShowFields(false);
            }

        } catch (error) {
            console.error("Search error", error);
        } finally {
            setCheckingCpf(false);
        }
    } else {
        setSearchResults([]);
        setShowDropdown(false);
        setShowFields(false);
    }
  };

  const selectClient = (client: Client) => {
      setBooking(prev => ({
          ...prev,
          cpf: client.cpf || '',
          name: client.name,
          whatsapp: client.phone,
          email: client.email,
          birthDate: client.birthDate || ''
      }));
      setIsExistingClient(true);
      setShowFields(false); 
      setShowDropdown(false);
      setSearchResults([]);
  };

  useEffect(() => {
    const fetchProcedures = async () => {
      try {
        const q = query(collection(db, 'procedures'));
        const snip = await getDocs(q);
        const list = snip.docs.map(d => ({ id: d.id, ...d.data() } as Procedure));
        setProcedures(list);

        const profQ = query(collection(db, 'professionals'));
        const profSnip = await getDocs(profQ);
        const profList = profSnip.docs.map(d => ({ id: d.id, ...d.data() } as Professional));
        setProfessionals(profList);
      } catch (e) {
        console.error("Failed to load data", e);
      } finally {
        setLoading(false);
      }
    };
    fetchProcedures();
  }, []);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!booking.procedureId || !booking.cpf) {
        alert("Preencha o CPF e o Procedimento.");
        return;
    }

    // Safety check: Must match existing or be new (showFields)
    if (!isExistingClient && !showFields) {
        alert("Por favor, selecione seu cadastro na lista ou preencha seus dados.");
        return;
    }

    // If new client, validate all fields
    if (showFields) {
        if (!booking.name || !booking.whatsapp || !booking.email) {
            alert("Preencha os dados pessoais.");
            return;
        }
    }

    if (!validateCPF(booking.cpf)) {
        alert("CPF inválido.");
        return;
    }

    setSending(true);
    try {
        let clientId = '';
        const procedureName = procedures.find(p => p.id === booking.procedureId)?.title || 'Desconhecido';
        const professionalName = professionals.find(p => p.id === booking.professionalId)?.name || 'Qualquer Profissional';
        
        // 1. Check if client exists (using masked CPF)
        const clientsRef = collection(db, 'clients');
        const q = query(clientsRef, where("cpf", "==", booking.cpf));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            // Client exists
            clientId = querySnapshot.docs[0].id;
            
            // Check Duplicate
            const appointmentsRef = collection(db, 'appointments');
            const dupQuery = query(
                appointmentsRef, 
                where("clientId", "==", clientId),
                where("status", "==", "Pendente"),
                where("procedure", "==", procedureName),
                where("professional", "==", professionalName)
            );
            const dupSnapshot = await getDocs(dupQuery);

            if (!dupSnapshot.empty) {
                alert("Já recebemos sua solicitação de agendamento, entraremos em contato em breve para confirmar uma data e horário.");
                setSending(false);
                return;
            }

        } else {
            // New Client
             if (showFields) {
                 // Create ONLY if fields are shown/filled
                const newClientRef = await addDoc(clientsRef, {
                    name: booking.name,
                    email: booking.email,
                    phone: booking.whatsapp,
                    cpf: booking.cpf, 
                    birthDate: booking.birthDate,
                    createdAt: new Date().toISOString(),
                    description: 'Cadastrado automaticamente via agendamento online.'
                });
                clientId = newClientRef.id;
             } else {
                 // Should not happen if logic is correct
                 alert("Erro: Cliente não encontrado e dados não preenchidos.");
                 setSending(false);
                 return;
             }
        }

        // 2. Create Appointment
        await addDoc(collection(db, 'appointments'), {
            clientId,
            clientName: booking.name,
            whatsapp: booking.whatsapp,
            procedure: procedureName,
            professional: professionalName,
            period: booking.period === 'morning' ? 'Manhã' : 'Tarde',
            date: new Date().toLocaleDateString(),
            status: 'Pendente',
            clientInitials: booking.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
        });

        alert("Recebemos sua solicitação de agendamento, entraremos em contato em breve para confirmar uma data e horário.");
        setBooking({ name: '', whatsapp: '', email: '', cpf: '', birthDate: '', procedureId: '', professionalId: '', period: '' });
        setShowFields(false);
        setIsExistingClient(false);
    } catch (e) {
        console.error("Error booking ", e);
        alert("Erro ao enviar solicitação.");
    } finally {
        setSending(false);
    }
  };

  const filteredProcedures = procedures.filter(p => {
    if (showSearch && searchQuery.trim().length > 0) {
        return p.title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return p.category === filter;
  });

  // Reset pagination on filter change
  useEffect(() => {
    setVisibleCount(6);
  }, [filter, searchQuery, showSearch]);

  const displayedProcedures = filteredProcedures.slice(0, visibleCount);
  const hasMoreItems = visibleCount < filteredProcedures.length;

  console.log("Pagination:", { visibleCount, total: filteredProcedures.length, displayed: displayedProcedures.length, hasMoreItems, loadingMore });

  const observer = React.useRef<IntersectionObserver | null>(null);
  
  const lastElementRef = React.useCallback((node: HTMLDivElement) => {
    if (loadingMore) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasMoreItems) {
            console.log("Observer - increasing count");
            setLoadingMore(true);
            setTimeout(() => {
                setVisibleCount(prev => prev + 6);
                setLoadingMore(false);
            }, 800);
        }
    }, { rootMargin: '100px' });

    if (node) observer.current.observe(node);
  }, [loadingMore, hasMoreItems]);

  return (
    <div className="w-full">
        {/* Parallax Background Wrapper */}
        <div className="relative">
             {/* Background Image - Fixed for Parallax */}
             <div className="fixed inset-0 z-0">
                <img 
                    src="https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?ixlib=rb-1.2.1&auto=format&fit=crop&w=2000&q=80" 
                    alt="Background" 
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"></div>
             </div>

            {/* Header Section */}
            <section className="pt-24 pb-16 px-4 text-center relative z-10">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-4xl md:text-5xl font-light text-white mb-4 tracking-tight">
                        Nossos <span className="font-bold italic text-primary font-serif">Procedimentos</span>
                    </h1>
                    <p className="text-gray-200 text-lg mb-10 max-w-2xl mx-auto font-medium">
                        Tecnologia avançada e protocolos exclusivos desenvolvidos para realçar sua beleza natural com sofisticação.
                    </p>
                    
            {/* Filter Tabs / Search Toggle */}
            <div className="relative flex justify-center items-center gap-4 mb-8 max-w-[600px] mx-auto">
                
                {/* Search Bar (Conditional) */}
                {showSearch ? (
                    <div className="flex-1 bg-white/10 backdrop-blur-md p-1.5 rounded-full shadow-inner border border-white/20 flex items-center animate-in fade-in zoom-in duration-300">
                        <Search className="text-white/70 ml-4 mr-2" size={20} />
                        <input 
                            autoFocus
                            type="text" 
                            placeholder="Buscar procedimento..." 
                            className="bg-transparent border-none outline-none text-white placeholder-white/50 w-full h-10 pr-4"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                ) : (
                    /* Tabs (Conditional) */
                    <div className="relative flex-1 inline-flex bg-white/10 backdrop-blur-md p-1.5 rounded-full shadow-inner border border-white/20 animate-in fade-in zoom-in duration-300">
                        {/* Sliding Indicator */}
                        <div 
                            className="absolute top-1.5 bottom-1.5 rounded-full bg-white/20 backdrop-blur-sm shadow-sm transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1)"
                            style={{
                                left: '6px',
                                width: 'calc(50% - 4px)',
                                transform: `translateX(${filter === 'Facial' ? '0%' : '100%'})`
                            }}
                        >
                            {/* Shine Effect */}
                            <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/30 to-transparent rounded-t-full"></div>
                        </div>

                        <button 
                            onClick={() => setFilter('Facial')}
                            className={`relative z-10 w-1/2 py-3 rounded-full text-sm font-bold transition-colors duration-300 ${filter === 'Facial' ? 'text-white' : 'text-gray-300 hover:text-white'}`}
                        >
                            Facial
                        </button>
                        <button 
                            onClick={() => setFilter('Corporal')}
                            className={`relative z-10 w-1/2 py-3 rounded-full text-sm font-bold transition-colors duration-300 ${filter === 'Corporal' ? 'text-white' : 'text-gray-300 hover:text-white'}`}
                        >
                            Corporal
                        </button>
                    </div>
                )}

                {/* Toggle Button */}
                <button 
                    onClick={() => {
                        if (showSearch) {
                            setShowSearch(false);
                            setSearchQuery('');
                        } else {
                            setShowSearch(true);
                        }
                    }}
                    className="h-14 w-14 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white/20 hover:scale-105 transition-all shadow-lg"
                    title={showSearch ? "Fechar Busca" : "Buscar Procedimento"}
                >
                    {showSearch ? <X size={24} /> : <Search size={24} />}
                </button>

            </div>
        </div>
    </section>

            {/* Procedures Grid */}
            <section className="px-4 md:px-8 pb-24 max-w-7xl mx-auto relative z-10">
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : (

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {displayedProcedures.length > 0 ? (
                            displayedProcedures.map((proc) => (
                                <div key={proc.id} className="group h-[420px] bg-transparent perspective-1000 cursor-pointer">
                                    <div className={`relative w-full h-full duration-700 transform-style-3d transition-all ${expandedId === proc.id ? 'rotate-y-180' : ''}`}>
                                        
                                        {/* Front Face */}
                                        <div className="absolute w-full h-full bg-white/10 backdrop-blur-md rounded-2xl overflow-hidden border border-white/20 hover:shadow-2xl hover:bg-white/20 backface-hidden flex flex-col">
                                            <div className="h-48 overflow-hidden relative shrink-0">
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                                <img 
                                                    src={proc.image} 
                                                    alt={proc.title} 
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                                                />
                                                <span className="absolute top-4 right-4 z-20 bg-black/40 backdrop-blur-md text-[10px] font-bold tracking-wider px-3 py-1 rounded-full uppercase text-white border border-white/20 shadow-sm">
                                                    {proc.category}
                                                </span>
                                            </div>
                                            <div className="p-4 relative flex flex-col flex-1">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="text-lg font-bold text-white font-serif pr-8 leading-tight">{proc.title}</h3>
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setExpandedId(proc.id);
                                                        }}
                                                        className="absolute top-4 right-4 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-all z-20"
                                                        title="Ver detalhes"
                                                    >
                                                        <Info size={20} />
                                                    </button>
                                                </div>
                                                <p className="text-gray-200 text-sm leading-relaxed mb-4 min-h-[40px] font-medium opacity-90 line-clamp-3">
                                                    {proc.shortDescription || proc.description}
                                                </p>
                                                <div className="mt-auto">
                                                    <button 
                                                        className="flex items-center text-primary text-sm font-bold group-hover:gap-2 gap-1 transition-all uppercase tracking-widest hover:text-white"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            document.getElementById('booking-section')?.scrollIntoView({ behavior: 'smooth' });
                                                            setBooking(prev => ({ ...prev, procedureId: proc.id }));
                                                        }}
                                                    >
                                                        Agendar este
                                                        <ArrowRight size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Back Face */}
                                        <div className="absolute w-full h-full bg-[#1e1a14] rounded-2xl overflow-hidden border border-primary/30 p-6 flex flex-col rotate-y-180 backface-hidden shadow-2xl">
                                            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                                                <h4 className="text-primary font-serif font-bold text-xl">{proc.title}</h4>
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setExpandedId(null);
                                                    }}
                                                    className="text-white/50 hover:text-white p-1 hover:bg-white/10 rounded-full transition-colors"
                                                    title="Voltar"
                                                >
                                                    <X size={24} />
                                                </button>
                                            </div>
                                            
                                            <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                                <p className="text-gray-300 text-sm leading-relaxed mb-6 font-light whitespace-pre-line">
                                                    {proc.description}
                                                </p>
                                                
                                                <div className="space-y-3">
                                                    <div className="flex items-center gap-3 text-white/90 text-sm font-medium bg-white/5 p-3 rounded-xl border border-white/5">
                                                        <Clock size={18} className="text-primary" />
                                                        <span>Duração média: <span className="text-white font-bold">{proc.duration} min</span></span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-white/10">
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        document.getElementById('booking-section')?.scrollIntoView({ behavior: 'smooth' });
                                                        setBooking(prev => ({ ...prev, procedureId: proc.id }));
                                                    }}
                                                    className="w-full bg-primary hover:bg-white hover:text-primary text-white font-bold py-3 rounded-full transition-all text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                                                >
                                                    Agendar Agora
                                                    <ArrowRight size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full text-center py-10 text-gray-300">
                                Nenhum procedimento encontrado nesta categoria.
                            </div>
                        )}
                        
                        {/* Sentinel / Load More Spinner inside Grid */}
                        {(hasMoreItems || loadingMore) && (
                            <div ref={lastElementRef} className="flex justify-center py-12 col-span-full w-full">
                                 <div className="flex flex-col items-center gap-3 animate-pulse">
                                    <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    <span className="text-xs uppercase tracking-widest text-white/70">Carregando mais...</span>
                                 </div>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </div>

        {/* Booking Section */}
        <section className="bg-white border-t border-[#f1eeea] py-20 relative z-10" id="booking-section">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-center">
                    {/* Left Side: Context */}
                    <div className="lg:w-1/2">
                        <span className="text-primary font-bold tracking-widest text-xs uppercase mb-2 block">Agendamento</span>
                        <h2 className="text-3xl md:text-4xl font-serif font-light text-[#181611] mb-6">
                            Pronta para realçar sua <br/><span className="font-bold">beleza única?</span>
                        </h2>
                        <p className="text-gray-500 text-lg mb-8 leading-relaxed">
                            Preencha o formulário ao lado e nossa equipe entrará em contato via WhatsApp para confirmar a disponibilidade e esclarecer suas dúvidas.
                        </p>
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-12 h-12 rounded-full bg-[#fbfaf9] flex items-center justify-center text-primary">
                                <CheckCircle size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-sm">Profissionais Certificados</h4>
                                <p className="text-gray-500 text-sm">Equipe altamente qualificada</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-[#fbfaf9] flex items-center justify-center text-primary">
                                <Diamond size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-sm">Produtos Premium</h4>
                                <p className="text-gray-500 text-sm">Utilizamos as melhores marcas globais</p>
                            </div>
                        </div>
                    </div>

                  {/* Right Side: Form */}
                    <div className="lg:w-1/2 w-full">
                        <div className="bg-[#fbfaf9] p-8 md:p-10 rounded-2xl shadow-sm border border-[#f1eeea] relative overflow-hidden">
                            <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
                            <div className="relative z-10">
                                <h3 className="text-xl font-bold mb-6 text-[#181611]">Solicitação de Agendamento</h3>
                                <form onSubmit={handleBookingSubmit} className="flex flex-col gap-5">
                                    {/* CPF First - Controls flow */}
                                    <div className="space-y-1 relative">
                                        <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="cpf">CPF (Pesquise seu cadastro)</label>
                                        <div className="relative">
                                            <input 
                                                className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] placeholder-gray-400 focus:ring-2 focus:ring-primary/20 shadow-sm outline-none" 
                                                id="cpf" 
                                                type="text" 
                                                placeholder="000.000.000-00" 
                                                maxLength={14}
                                                required
                                                value={booking.cpf}
                                                onChange={(e) => handleCpfChange(e.target.value)}
                                                autoComplete="off"
                                            />
                                            {checkingCpf ? (
                                                <div className="absolute right-3 top-3 w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                                            ) : (
                                                <CreditCard className="absolute right-3 top-3 text-gray-400" size={18} />
                                            )}
                                        </div>

                                        {/* Dropdown Results */}
                                        {showDropdown && searchResults.length > 0 && (
                                            <div className="absolute z-50 w-full mt-1 bg-white border border-gray-100 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                                {searchResults.map((client) => (
                                                    <div 
                                                        key={client.id}
                                                        onClick={() => selectClient(client)}
                                                        className="px-4 py-3 hover:bg-stone-50 cursor-pointer border-b border-gray-50 last:border-0"
                                                    >
                                                        <div className="font-bold text-sm text-[#181611]">{client.name}</div>
                                                        <div className="text-xs text-gray-500">CPF: {client.cpf}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {isExistingClient && !showFields && (
                                             <div className="mt-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg flex items-center gap-2">
                                                 <CheckCircle size={14} />
                                                 <span>Cliente identificado: <b>{booking.name}</b></span>
                                             </div>
                                        )}
                                    </div>

                                    {/* Personal Fields - Only show if NEW client */}
                                    {showFields && (
                                        <div className="space-y-5 animate-in fade-in slide-in-from-top-4 duration-500">
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="name">Nome Completo</label>
                                                <div className="relative">
                                                    <input 
                                                        className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] placeholder-gray-400 focus:ring-2 focus:ring-primary/20 shadow-sm outline-none"
                                                        id="name" 
                                                        type="text" 
                                                        placeholder="Ex: Ana Silva" 
                                                        required={showFields}
                                                        value={booking.name}
                                                        onChange={(e) => setBooking({...booking, name: e.target.value})}
                                                    />
                                                    <User className="absolute right-3 top-3 text-gray-400" size={18} />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="birthDate">Nascimento</label>
                                                    <div className="relative">
                                                        <input 
                                                            className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] placeholder-gray-400 focus:ring-2 focus:ring-primary/20 shadow-sm outline-none"
                                                            id="birthDate" 
                                                            type="date" 
                                                            required={showFields}
                                                            value={booking.birthDate}
                                                            onChange={(e) => setBooking({...booking, birthDate: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="whatsapp">WhatsApp</label>
                                                    <div className="relative">
                                                        <input 
                                                            className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] placeholder-gray-400 focus:ring-2 focus:ring-primary/20 shadow-sm outline-none"
                                                            id="whatsapp" 
                                                            type="tel" 
                                                            placeholder="(00) 00000-0000" 
                                                            required={showFields}
                                                            value={booking.whatsapp}
                                                            onChange={(e) => setBooking({...booking, whatsapp: e.target.value})}
                                                        />
                                                        <MessageCircle className="absolute right-3 top-3 text-gray-400" size={18} />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="email">E-mail</label>
                                                <div className="relative">
                                                    <input 
                                                        className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] placeholder-gray-400 focus:ring-2 focus:ring-primary/20 shadow-sm outline-none"
                                                        id="email" 
                                                        type="email" 
                                                        placeholder="email@exemplo.com" 
                                                        required={showFields}
                                                        value={booking.email}
                                                        onChange={(e) => setBooking({...booking, email: e.target.value})}
                                                    />
                                                    <Mail className="absolute right-3 top-3 text-gray-400" size={18} />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-1 mt-2">
                                        <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="procedure">Procedimento de Interesse</label>
                                        <div className="relative">
                                            <select 
                                                className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] focus:ring-2 focus:ring-primary/20 shadow-sm appearance-none outline-none"
                                                id="procedure" 
                                                required
                                                value={booking.procedureId}
                                                onChange={(e) => setBooking({...booking, procedureId: e.target.value})}
                                            >
                                                <option value="" disabled>Selecione uma opção...</option>
                                                {procedures.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-3 top-3 text-gray-400 pointer-events-none" size={18} />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-[#181611] uppercase tracking-wide" htmlFor="professional">Profissional de Preferência</label>
                                        <div className="relative">
                                            <select 
                                                className="w-full bg-white border-none rounded-lg py-3 px-4 text-[#181611] focus:ring-2 focus:ring-primary/20 shadow-sm appearance-none outline-none"
                                                id="professional" 
                                                value={booking.professionalId}
                                                onChange={(e) => setBooking({...booking, professionalId: e.target.value})}
                                            >
                                                <option value="">Qualquer Profissional</option>
                                                {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-3 top-3 text-gray-400 pointer-events-none" size={18} />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <span className="text-xs font-bold text-[#181611] uppercase tracking-wide block">Período Preferencial</span>
                                        <div className="flex gap-3">
                                            <label className="cursor-pointer">
                                                <input 
                                                    type="radio" 
                                                    name="period" 
                                                    value="morning" 
                                                    className="peer sr-only" 
                                                    checked={booking.period === 'morning'}
                                                    onChange={() => setBooking({...booking, period: 'morning'})}
                                                />
                                                <div className="px-4 py-2 rounded-lg bg-white border border-transparent text-sm font-medium text-gray-500 hover:bg-stone-50 peer-checked:bg-primary peer-checked:text-white peer-checked:shadow-md transition-all flex items-center gap-2">
                                                    <Sun size={16} />
                                                    Manhã
                                                </div>
                                            </label>
                                            <label className="cursor-pointer">
                                                <input 
                                                    type="radio" 
                                                    name="period" 
                                                    value="afternoon" 
                                                    className="peer sr-only" 
                                                    checked={booking.period === 'afternoon'}
                                                    onChange={() => setBooking({...booking, period: 'afternoon'})}
                                                />
                                                <div className="px-4 py-2 rounded-lg bg-white border border-transparent text-sm font-medium text-gray-500 hover:bg-stone-50 peer-checked:bg-primary peer-checked:text-white peer-checked:shadow-md transition-all flex items-center gap-2">
                                                    <SunMoon size={16} />
                                                    Tarde
                                                </div>
                                            </label>
                                        </div>
                                    </div>

                                    <button 
                                        type="submit" 
                                        disabled={sending}
                                        className="mt-4 w-full bg-primary hover:bg-white hover:text-primary transition-all duration-300 text-white text-base font-bold h-14 px-8 rounded-full shadow-xl hover:shadow-2xl hover:-translate-y-1 flex items-center justify-center gap-3 disabled:opacity-70 disabled:hover:bg-primary disabled:hover:text-white disabled:cursor-not-allowed"
                                    >
                                        {sending ? 'Enviando...' : 'Solicitar Contato'}
                                        {!sending && <Send size={20} />}
                                    </button>
                                    <p className="text-[10px] text-center text-gray-400 mt-2">
                                        Ao enviar, você concorda com nossa política de privacidade.
                                    </p>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </div>
  );
};

export default Procedures;