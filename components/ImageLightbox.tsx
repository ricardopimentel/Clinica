import React, { useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import { Transformation } from '../types';

interface ImageLightboxProps {
  isOpen: boolean;
  transformations: Transformation[];
  currentIndex: number;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  setIndex: (index: number) => void;
  totalItems?: number;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  isOpen,
  transformations,
  currentIndex,
  onClose,
  onNext,
  onPrev,
  setIndex,
  totalItems
}) => {
  // Prevent scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          onPrev();
          break;
        case 'ArrowRight':
          onNext();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onNext, onPrev]);

  if (!isOpen) return null;

  const currentItem = transformations[currentIndex];

  if (!currentItem) return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 text-white">Carregando...</div>;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur-md animate-in fade-in duration-200">
      
      {/* Close Button */}
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
      >
        <X size={24} />
      </button>

      {/* Navigation - Left */}
      <button 
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        className="absolute left-4 md:left-8 z-40 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md group"
      >
        <ChevronLeft size={32} className="group-hover:-translate-x-1 transition-transform" />
      </button>

      {/* Navigation - Right */}
      <button 
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        className="absolute right-4 md:right-8 z-40 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md group"
      >
        <ChevronRight size={32} className="group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Main Content Container */}
      <div className="w-full h-full flex flex-col md:flex-row max-w-[1600px] mx-auto p-4 md:p-10 gap-8">
        
        {/* Image Area */}
        <div className="flex-1 flex items-center justify-center relative h-[60vh] md:h-full">
           <img 
             src={currentItem.imageAfter} 
             alt={currentItem.patientName} 
             className="max-h-full max-w-full object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
           />
           <div className="absolute top-4 left-4 bg-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-lg">
             Resultado Final
           </div>
        </div>

        {/* Info Area */}
        <div className="w-full md:w-[400px] flex flex-col justify-center text-white p-6 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10">
          
          <span className="text-primary font-bold tracking-widest text-sm uppercase mb-2">Detalhes do Caso</span>
          <h2 className="text-3xl font-serif font-bold mb-1">{currentItem.patientName}</h2>
          <p className="text-lg text-gray-300 mb-6 font-medium">{currentItem.procedure}</p>

          <div className="w-16 h-1 bg-gradient-to-r from-primary to-transparent mb-8"></div>

          <p className="text-gray-300 text-base leading-relaxed mb-8 italic">
            "{currentItem.description}"
          </p>

          <div className="flex flex-wrap gap-2 mt-auto">
             {currentItem.tags.map(tag => (
               <span key={tag} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-wider text-white/80">
                 <Tag size={12} />
                 {tag}
               </span>
             ))}
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-center text-xs text-gray-500 font-mono">
            <span>ID: {currentItem.id.slice(0, 8)}</span>
            <span>{currentIndex + 1} / {totalItems || transformations.length}</span>
          </div>

        </div>

      </div>

      {/* Dots Indicator (Mobile/Bottom) */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 md:hidden">
        {transformations.map((_, idx) => (
          <div 
            key={idx}
            onClick={() => setIndex(idx)}
            className={`w-2 h-2 rounded-full transition-all ${idx === currentIndex ? 'bg-primary w-4' : 'bg-gray-600'}`}
          ></div>
        ))}
      </div>

    </div>
  );
};
