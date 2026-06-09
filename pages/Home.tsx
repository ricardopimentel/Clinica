import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowRight as ArrowRightAlt, Lock, Star, User, Instagram, ChevronLeft, ChevronRight, Info, Clock, X, ExternalLink } from 'lucide-react';
import { IMAGES, Procedure, Transformation, Professional } from '../types';
import { collection, getDocs, limit, query, startAfter, DocumentData, getCountFromServer } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { TestimonialsCarousel } from '../components/TestimonialsCarousel';
import { ProfessionalsCarousel } from '../components/ProfessionalsCarousel';
import { ImageLightbox } from '../components/ImageLightbox';
import { useClinic } from '../contexts/ClinicContext';

const Home: React.FC = () => {
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [transformations, setTransformations] = useState<Transformation[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollY, setScrollY] = useState(0);
  const { clinic, loading: clinicLoading } = useClinic();
  
  // Lightbox State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Pagination State (Transformations)
  const [lastDoc, setLastDoc] = useState<DocumentData | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // Pagination State (Procedures)
  const [lastProcDoc, setLastProcDoc] = useState<DocumentData | null>(null);
  const [loadingMoreProcedures, setLoadingMoreProcedures] = useState(false);
  const [hasMoreProcedures, setHasMoreProcedures] = useState(true);

  // Total Counts
  const [totalTransformations, setTotalTransformations] = useState(0);

  // Pagination State (Professionals)
  const [lastProfDoc, setLastProfDoc] = useState<DocumentData | null>(null);
  const [loadingMoreProf, setLoadingMoreProf] = useState(false);
  const [hasMoreProf, setHasMoreProf] = useState(true);

  const resultsRef = useRef<HTMLDivElement>(null);
  const proceduresRef = useRef<HTMLDivElement>(null);
  const professionalsRef = useRef<HTMLDivElement>(null);

  // --- Procedures Helpers ---
  const fetchMoreProcedures = async () => {
    if (!lastProcDoc || loadingMoreProcedures || !hasMoreProcedures) return;

    setLoadingMoreProcedures(true);
    try {
        const nextQuery = query(
            collection(db, 'procedures'), 
            startAfter(lastProcDoc),
            limit(3)
        );
        const nextSnap = await getDocs(nextQuery);
        
        if (!nextSnap.empty) {
            const nextList = nextSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Procedure));
            setProcedures(prev => [...prev, ...nextList]);
            setLastProcDoc(nextSnap.docs[nextSnap.docs.length - 1]);
        } else {
            setHasMoreProcedures(false);
        }
    } catch (error) {
        console.error("Error fetching more procedures:", error);
    } finally {
        setLoadingMoreProcedures(false);
    }
  };

  const scrollProcedures = (direction: 'left' | 'right') => {
    if (proceduresRef.current) {
        const scrollAmount = 350;
        proceduresRef.current.scrollBy({
            left: direction === 'left' ? -scrollAmount : scrollAmount,
            behavior: 'smooth'
        });
    }
  };
  const handleScrollProceduresRight = () => {
      scrollProcedures('right');
      if (hasMoreProcedures) {
          fetchMoreProcedures();
      }
  };

  // --- Professionals Helpers ---
  const fetchMoreProfessionals = async () => {
    if (!lastProfDoc || loadingMoreProf || !hasMoreProf) return false;

    setLoadingMoreProf(true);
    try {
        const nextQuery = query(
            collection(db, 'professionals'), 
            startAfter(lastProfDoc),
            limit(3)
        );
        const nextSnap = await getDocs(nextQuery);
        
        if (!nextSnap.empty) {
            const nextList = nextSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Professional));
            setProfessionals(prev => [...prev, ...nextList]);
            setLastProfDoc(nextSnap.docs[nextSnap.docs.length - 1]);
            return true;
        } else {
            setHasMoreProf(false);
            return false;
        }
    } catch (error) {
        console.error("Error fetching more professionals:", error);
        return false;
    } finally {
        setLoadingMoreProf(false);
    }
  };

  const scrollProfessionals = (direction: 'left' | 'right') => {
    if (professionalsRef.current) {
        const scrollAmount = 350;
        professionalsRef.current.scrollBy({
            left: direction === 'left' ? -scrollAmount : scrollAmount,
            behavior: 'smooth'
        });
    }
  };

  const handleScrollProfessionalsRight = () => {
      scrollProfessionals('right');
      if (hasMoreProf) {
          fetchMoreProfessionals();
      }
  };

  const handleLightboxNext = async () => {
    if (currentImageIndex < transformations.length - 1) {
        setCurrentImageIndex(prev => prev + 1);
    } else if (hasMore) {
        // Load more items if we are at the end
        const added = await fetchMoreResults();
        if (added) {
             setCurrentImageIndex(prev => prev + 1);
        } else {
             // If failed to add (end of list), loop back
             setCurrentImageIndex(0);
        }
    } else {
        // Loop back to start
        setCurrentImageIndex(0);
    }
  };


  // --- Results Helpers ---
  const fetchMoreResults = async () => {
    if (!lastDoc || loadingMore || !hasMore) return false;

    setLoadingMore(true);
    try {
        const nextQuery = query(
            collection(db, 'transformations'), 
            startAfter(lastDoc),
            limit(3)
        );
        const nextSnap = await getDocs(nextQuery);
        
        if (!nextSnap.empty) {
            const nextList = nextSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transformation));
            setTransformations(prev => [...prev, ...nextList]);
            setLastDoc(nextSnap.docs[nextSnap.docs.length - 1]);
            return true;
        } else {
            setHasMore(false);
            return false;
        }
    } catch (error) {
        console.error("Error fetching more results:", error);
        return false;
    } finally {
        setLoadingMore(false);
    }
    return false;
  };

  const handleScrollRight = () => {
      scrollResults('right');
      // Trigger fetch more when scrolling right, if available
      if (hasMore) {
          fetchMoreResults();
      }
  };

  const scrollResults = (direction: 'left' | 'right') => {
    if (resultsRef.current) {
        const scrollAmount = 350;
        resultsRef.current.scrollBy({
            left: direction === 'left' ? -scrollAmount : scrollAmount,
            behavior: 'smooth'
        });
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      console.log('Fetching Home data...');
      try {
        // Fetch Initial Procedures (limit 3)
        const proceduresQuery = query(collection(db, 'procedures'), limit(3));
        const procSnap = await getDocs(proceduresQuery);
        const procList = procSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Procedure));
        setProcedures(procList);
        setLastProcDoc(procSnap.docs[procSnap.docs.length - 1] || null);
        if (procSnap.empty || procSnap.docs.length < 3) setHasMoreProcedures(false);

        // Fetch Initial Transformations (limit 3)
        const transQuery = query(collection(db, 'transformations'), limit(3));
        const transSnap = await getDocs(transQuery);
        const transList = transSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transformation));
        setTransformations(transList);
        setLastDoc(transSnap.docs[transSnap.docs.length - 1] || null);
        if (transSnap.empty || transSnap.docs.length < 3) setHasMore(false);

        // Fetch Professionals
        const profQuery = query(collection(db, 'professionals'), limit(3)); // Initial limit
        const profSnap = await getDocs(profQuery);
        const profList = profSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Professional));
        setProfessionals(profList);
        setLastProfDoc(profSnap.docs[profSnap.docs.length - 1] || null);
        if (profSnap.empty || profSnap.docs.length < 3) setHasMoreProf(false);

        // Fetch Total Transformations Count
        try {
            const coll = collection(db, 'transformations');
            const snapshot = await getCountFromServer(coll);
            setTotalTransformations(snapshot.data().count);
        } catch (err) {
            console.error("Error fetching count:", err);
        }

      } catch (error) {
        console.error("Error fetching home data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="flex flex-col w-full overflow-hidden">
      {/* 
        Hero Section with Parallax 
        Background stays fixed or moves slower than content
      */}
      <section className="relative w-full h-[700px] lg:h-[800px] flex items-center justify-center overflow-hidden">
        <div 
            className={`absolute inset-0 w-full h-[120%] bg-cover bg-center bg-no-repeat transition-transform duration-75 ease-linear will-change-transform ${clinicLoading ? 'bg-black/90 animate-pulse' : ''}`}
            style={{ 
                backgroundImage: clinicLoading ? 'none' : `url('${clinic?.heroImage || IMAGES.hero}')`,
                transform: `translateY(${scrollY * 0.5}px)` 
            }}
        >
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent"></div>
        <div className="absolute inset-0 bg-black/10"></div>
        
        <div className="relative z-10 max-w-[1280px] w-full px-4 sm:px-6 lg:px-8 text-white h-full flex flex-col justify-center">
          <div className="max-w-3xl flex flex-col gap-8 animate-fade-in-up md:pl-8 border-l-4 border-primary/80 pl-6 backdrop-blur-[2px]">
            <div>
                 <span className="text-primary font-bold tracking-[0.2em] uppercase text-sm md:text-base mb-2 block text-shadow-sm">Medicina Estética Avançada</span>
                 <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold leading-none tracking-tight font-serif drop-shadow-lg text-white">
                  Realce sua <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 italic font-light">beleza</span> <br/>
                  natural.
                </h1>
            </div>
            
            <p className="text-lg md:text-xl font-light text-gray-200 max-w-xl leading-relaxed drop-shadow-md">
              Protocolos exclusivos e personalizados para revelar a sua melhor versão com elegância e sofisticação.
            </p>
            
            <div className="pt-6 flex flex-col sm:flex-row gap-5">
              <Link to="/procedures" className="bg-primary hover:bg-white hover:text-primary transition-all duration-300 text-white text-base font-bold h-14 px-8 rounded-full shadow-xl hover:shadow-2xl hover:-translate-y-1 flex items-center justify-center gap-3 w-fit">
                <span>Agendar Consulta</span>
                <ArrowRight size={20} />
              </Link>
              
              <Link to="/admin/login" className="bg-white/10 hover:bg-white/20 border border-white/30 backdrop-blur-md text-white transition-all duration-300 text-base font-medium h-14 px-8 rounded-full flex items-center justify-center gap-3 w-fit">
                <span>Área Administrativa</span>
                <User size={18} />
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce text-white/70 flex flex-col items-center gap-2">
            <span className="text-xs uppercase tracking-widest text-shadow-sm">Descubra</span>
            <div className="w-[1px] h-12 bg-gradient-to-b from-transparent via-white to-transparent"></div>
        </div>
      </section>
      
      {/* About Section */}
      <section id="institute" className="w-full bg-[#FAF5F5] py-24 lg:py-32 relative">
        <div className="absolute top-0 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row gap-16 lg:gap-24 items-center">
            {/* Image Grid - More Modern */}
            <div className="w-full lg:w-1/2 relative">
              <div className="relative z-10 w-[85%] lg:w-[65%] xl:w-[75%] aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl">
               {clinicLoading ? (
                  <div className="w-full h-full bg-gray-200 animate-pulse"></div>
               ) : (
                  <img src={clinic?.philosophyImage || IMAGES.doctor} className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" alt="Dra. Hanna" />
               )}
              </div>
              <div className="absolute -bottom-6 -left-6 w-full h-full border-2 border-primary/20 rounded-2xl z-0"></div>
            </div>

            {/* Text */}
            <div className="w-full lg:w-1/2 flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                <span className="text-primary font-bold tracking-widest uppercase text-sm">O Instituto</span>
                <h2 className="text-4xl md:text-5xl font-bold text-[#181611] leading-tight font-serif min-h-[3rem]">
                  {clinicLoading ? (
                      <div className="h-12 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                  ) : (
                      clinic?.name || 'Excelência em Estética'
                  )}
                </h2>
                <div className="w-24 h-1.5 bg-primary rounded-full"></div>
              </div>
              
              <div className="flex flex-col gap-6 text-gray-600 text-lg leading-relaxed font-light">
                {clinicLoading ? (
                    <>
                        <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
                        <div className="h-4 w-5/6 bg-gray-200 animate-pulse rounded"></div>
                        <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
                    </>
                ) : (
                    <p className="whitespace-pre-line">
                        {clinic?.description || "Acreditamos que a beleza está na harmonia e na naturalidade. Nossa clínica oferece um ambiente acolhedor e tecnologias de ponta para cuidar de você com a atenção que merece."}
                    </p>
                )}
              </div>


            </div>
          </div>
          </div>
      </section>

      {/* 
        Services Section - Glassmorphism 
      */}
      <section className="w-full bg-[url('https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?ixlib=rb-1.2.1&auto=format&fit=crop&w=2000&q=80')] bg-cover bg-fixed relative py-24 lg:py-32" id="procedures">
        <div className="absolute inset-0 bg-white/30 backdrop-blur-sm"></div>
        
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <span className="text-primary font-bold tracking-widest text-sm uppercase mb-3 block">Procedimentos Exclusivos</span>
            <h2 className="text-4xl md:text-5xl font-bold text-[#181611] font-serif mb-6">Tratamentos Premium</h2>
            <div className="w-20 h-1 bg-primary mx-auto mb-6"></div>
            <p className="text-gray-600 text-lg">Tecnologia de ponta e protocolos autorais para resultados surpreendentes.</p>
          </div>

          {/* Carousel Container */}
          <div className="relative group/carousel">
                
                {/* Navigation Buttons */}
                {!loading && (procedures.length > 3 || hasMoreProcedures) && (
                    <>
                        <button 
                            onClick={() => scrollProcedures('left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md text-[#181611] p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -ml-4 shadow-lg"
                        >
                            <ChevronLeft size={24} />
                        </button>
                        <button 
                            onClick={handleScrollProceduresRight}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md text-[#181611] p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -mr-4 shadow-lg"
                        >
                            <ChevronRight size={24} />
                        </button>
                    </>
                )}

                <div 
                    ref={proceduresRef}
                    onScroll={() => {
                        if (proceduresRef.current) {
                            const { scrollLeft, scrollWidth, clientWidth } = proceduresRef.current;
                            if (scrollLeft + clientWidth >= scrollWidth - 100) {
                                fetchMoreProcedures();
                            }
                        }
                    }}
                    className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']"
                >
                    {loading ? (
                        <div className="w-full flex justify-center py-10">
                            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                        </div>
                    ) : procedures.length > 0 ? (
                        procedures.map((proc) => (
                            <div key={proc.id} className="group h-[400px] bg-transparent perspective-1000 cursor-pointer w-[85vw] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)] shrink-0 snap-center">
                                <div className={`relative w-full h-full duration-700 transform-style-3d transition-all ${expandedId === proc.id ? 'rotate-y-180' : ''}`}>
                                    
                                    {/* Front Face */}
                                    <div className="absolute w-full h-full bg-white/20 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/20 shadow-lg hover:shadow-2xl hover:bg-white/30 backface-hidden flex flex-col">
                                        <div className="h-48 overflow-hidden relative shrink-0">
                                            <div className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" 
                                                style={{ backgroundImage: `url('${proc.image}')` }}></div>
                                            <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                        </div>
                                        
                                        <div className="p-6 relative flex flex-col flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-xl font-serif font-bold text-[#181611] mb-3 pr-8 leading-tight">{proc.title}</h3>
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setExpandedId(proc.id);
                                                    }}
                                                    className="absolute top-6 right-6 p-2 text-gray-500 hover:text-primary hover:bg-white/50 rounded-full transition-all z-20"
                                                    title="Ver detalhes"
                                                >
                                                    <Info size={20} />
                                                </button>
                                            </div>

                                            <p className="text-gray-700 mb-6 font-light leading-relaxed line-clamp-3 group-hover:text-gray-900 transition-colors">
                                                {proc.shortDescription}
                                            </p>
                                            
                                            <div className="mt-auto">
                                                <Link to="/procedures" className="inline-flex items-center gap-2 text-sm font-bold text-primary tracking-widest uppercase group-hover:gap-4 transition-all">
                                                    <span>Saiba Mais</span>
                                                    <ArrowRight size={16} />
                                                </Link>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Back Face */}
                                    <div className="absolute w-full h-full bg-[#1e1a14] rounded-2xl overflow-hidden border border-primary/30 p-6 flex flex-col rotate-y-180 backface-hidden shadow-2xl text-left">
                                        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
                                            <h4 className="text-primary font-serif font-bold text-xl">{proc.title}</h4>
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setExpandedId(null);
                                                }}
                                                className="text-white/50 hover:text-white p-1 hover:bg-white/10 rounded-full transition-colors"
                                            >
                                                <X size={24} />
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                            <p className="text-gray-300 text-sm leading-relaxed mb-6 font-light whitespace-pre-line">
                                                {proc.description}
                                            </p>
                                            <div className="flex items-center gap-3 text-white/90 text-sm font-medium bg-white/5 p-3 rounded-xl border border-white/5">
                                                <Clock size={18} className="text-primary" />
                                                <span>Duração: <span className="text-white font-bold">{proc.duration} min</span></span>
                                            </div>
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-white/10">
                                            <Link to="/procedures" className="w-full bg-primary hover:bg-white hover:text-primary text-white font-bold py-3 rounded-full transition-all text-sm uppercase tracking-wider flex items-center justify-center gap-2">
                                                Ver Detalhes
                                                <ArrowRight size={16} />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="w-full text-center text-gray-500 italic">
                            Nenhum procedimento cadastrado.
                        </div>
                    )}
                    {loadingMoreProcedures && (
                         <div className="flex items-center justify-center min-w-[100px] snap-center">
                             <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                         </div>
                    )}
                </div>
          </div>
          
          <div className="mt-12 text-center">
            <Link to="/procedures" className="bg-primary hover:bg-primary-dark text-white font-bold py-4 px-10 rounded-full shadow-lg hover:shadow-xl transition-all inline-flex items-center gap-2">
                Ver Todos os Procedimentos
                <ArrowRight size={20} />
            </Link>
          </div>
          

        </div>
      </section>

      {/* Professionals Section */}
      {professionals.length > 0 && (
        <section id="professionals" className="py-24 bg-[#FAF5F5]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center justify-between mb-16 gap-8">
                <div className="max-w-xl">
                    <span className="text-primary font-bold tracking-widest text-sm uppercase mb-3 block">Corpo Clínico</span>
                    <h2 className="text-4xl font-bold text-[#181611] font-serif">Especialistas Dedicados</h2>
                </div>
                <div className="hidden md:block w-32 h-[1px] bg-gray-300"></div>
            </div>

            {/* Professionals Carousel - Inline */}
            <div className="relative group/carousel">
                {/* Navigation Buttons */}
                {!loading && (professionals.length > 3 || hasMoreProf) && (
                    <>
                        <button 
                            onClick={() => scrollProfessionals('left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white shadow-lg text-[#181611] p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -ml-4"
                        >
                            <ChevronLeft size={24} />
                        </button>
                        <button 
                            onClick={handleScrollProfessionalsRight}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white shadow-lg text-[#181611] p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -mr-4"
                        >
                            <ChevronRight size={24} />
                        </button>
                    </>
                )}

                <div 
                    ref={professionalsRef}
                    onScroll={() => {
                        if (professionalsRef.current) {
                            const { scrollLeft, scrollWidth, clientWidth } = professionalsRef.current;
                            if (scrollLeft + clientWidth >= scrollWidth - 100) {
                                fetchMoreProfessionals();
                            }
                        }
                    }}
                    className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none'] py-4 pl-4"
                >
                    {professionals.map((prof) => (
                        <div key={prof.id} className="relative w-[70vw] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)] shrink-0 snap-center flex flex-col items-center text-center group cursor-pointer">
                            {/* Circular Image */}
                            <div className="w-40 h-40 md:w-48 md:h-48 rounded-full overflow-hidden mb-6 border-4 border-white shadow-lg group-hover:shadow-2xl group-hover:scale-105 transition-all duration-300 relative">
                                <img 
                                    src={prof.image || IMAGES.doctor} 
                                    alt={prof.name} 
                                    className="w-full h-full object-cover"
                                />
                                {/* Linkedin/Details overlay on hover could go here, keeping it simple for now */}
                            </div>
                            
                            <h3 className="text-xl font-bold text-[#181611] font-serif mb-1">{prof.name}</h3>
                            <p className="text-primary text-xs font-bold uppercase tracking-wider mb-3">{prof.role}</p>
                            <p className="text-gray-500 text-sm leading-relaxed line-clamp-3 px-4">
                                {prof.description}
                            </p> 
                            
                            {/* Social Icons Row */}
                            <div className="flex gap-3 mt-4 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                                {prof.instagram && (
                                    <a 
                                        href={prof.instagram.startsWith('http') ? prof.instagram : `https://instagram.com/${prof.instagram.startsWith('@') ? prof.instagram.substring(1) : prof.instagram}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 bg-white rounded-full text-gray-400 hover:text-primary shadow-sm hover:shadow-md transition-all"
                                        title="Instagram"
                                    >
                                        <Instagram size={16} />
                                    </a>
                                )}
                                {prof.lattes && (
                                    <a 
                                        href={prof.lattes} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 bg-white rounded-full text-gray-400 hover:text-primary shadow-sm hover:shadow-md transition-all flex items-center gap-1"
                                        title="Currículo Lattes"
                                    >
                                        <ExternalLink size={16} />
                                        <span className="text-[10px] font-bold uppercase tracking-tighter">Lattes</span>
                                    </a>
                                )}
                            </div>
                        </div>
                    ))}
                    {loadingMoreProf && (
                            <div className="flex items-center justify-center min-w-[100px] snap-center">
                                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                            </div>
                    )}
                </div>
            </div>
          </div>
        </section>
      )}

      {/* 
        NEW: Testimonials Section 
      */}
      <section className="py-24 bg-white relative overflow-hidden" id="testimonials">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-100 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2"></div>
        
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center mb-16">
                <span className="text-primary font-bold tracking-widest text-sm uppercase mb-3 block">Depoimentos</span>
                <h2 className="text-4xl md:text-5xl font-bold text-[#181611] font-serif mb-6">O que dizem nossos pacientes</h2> 
                <div className="w-16 h-1 bg-gradient-to-r from-primary to-orange-300 mx-auto rounded-full"></div>
            </div>
            
            <TestimonialsCarousel />
        </div>
      </section>

      {/* Results Section */}
      <section className="w-full bg-[#1e1a14] py-24 text-white relative isolate" id="results">
         {/* Background Pattern */}
         <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(#b08d4d 1px, transparent 1px)`, backgroundSize: '30px 30px' }}></div>

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-16 gap-8">
                <div className="max-w-2xl">
                    <span className="text-primary font-bold tracking-widest uppercase text-sm mb-2 block">Transformações</span>
                    <h2 className="text-4xl md:text-5xl font-bold leading-tight font-serif text-white">
                        Antes & Depois
                    </h2>
                </div>

            </div>

            {/* Carousel Container */}
            <div className="relative group/carousel">
                
                {/* Navigation Buttons */}
                {!loading && (transformations.length > 3 || hasMore) && (
                    <>
                        <button 
                            onClick={() => scrollResults('left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -ml-4"
                        >
                            <ChevronLeft size={24} />
                        </button>
                        <button 
                            onClick={handleScrollRight}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white p-3 rounded-full opacity-100 lg:opacity-0 lg:group-hover/carousel:opacity-100 transition-opacity disabled:opacity-0 -mr-4"
                        >
                            <ChevronRight size={24} />
                        </button>
                    </>
                )}

                <div 
                    ref={resultsRef}
                    onScroll={() => {
                        if (resultsRef.current) {
                            const { scrollLeft, scrollWidth, clientWidth } = resultsRef.current;
                            if (scrollLeft + clientWidth >= scrollWidth - 100) {
                                fetchMoreResults();
                            }
                        }
                    }}
                    className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']"
                >
                    {loading ? (
                        <div className="w-full flex justify-center py-10">
                            <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                        </div>
                    ) : transformations.length > 0 ? (
                        transformations.map((result, index) => (
                            <div 
                                key={result.id} 
                                onClick={() => {
                                    setCurrentImageIndex(index);
                                    setLightboxOpen(true);
                                }}
                                className="group relative rounded-xl overflow-hidden shadow-2xl bg-black/50 border border-white/10 cursor-pointer w-[85vw] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)] shrink-0 snap-center"
                            >
                                <div className="aspect-[4/5] overflow-hidden relative">
                                        <img 
                                        src={result.imageAfter} 
                                        alt={`Resultado de ${result.patientName}`} 
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" 
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
                                    <div className="absolute top-4 right-4 bg-primary/90 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full backdrop-blur-sm">
                                        Resultado Real
                                    </div>
                                    <div className="absolute bottom-0 left-0 p-6 w-full group-hover:-translate-y-2 transition-transform duration-300">
                                        <div className="flex gap-2 mb-3 flex-wrap">
                                            {result.tags.map(tag => (
                                                <span key={tag} className="text-[9px] font-bold uppercase tracking-wider text-white/80 border border-white/20 px-2 py-0.5 rounded-full">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                        <h3 className="text-xl font-serif font-bold mb-1">{result.patientName}</h3>
                                        <p className="text-primary font-medium text-sm mb-3">{result.procedure}</p>
                                        <p className="text-gray-400 text-sm leading-relaxed line-clamp-2 bg-black/60 p-3 rounded-lg backdrop-blur-md border border-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                                            "{result.description}"
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="w-full text-center text-gray-500 italic">
                            Nenhum resultado cadastrado.
                        </div>
                    )}
                    {loadingMore && (
                         <div className="flex items-center justify-center min-w-[100px] snap-center">
                             <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                         </div>
                    )}
                </div>
            </div>
        </div>
      </section>
      

      
      {/* Lightbox Gallery */}
      <ImageLightbox 
        isOpen={lightboxOpen}
        transformations={transformations}
        currentIndex={currentImageIndex}
        onClose={() => setLightboxOpen(false)}
        onNext={handleLightboxNext}
        onPrev={() => setCurrentImageIndex((prev) => (prev - 1 + transformations.length) % transformations.length)}
        setIndex={setCurrentImageIndex}
        totalItems={totalTransformations}
      />

    </div>
  );
};

export default Home;