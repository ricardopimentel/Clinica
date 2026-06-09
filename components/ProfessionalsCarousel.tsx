import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Instagram, ExternalLink } from 'lucide-react';
import { Professional, IMAGES } from '../types';

interface ProfessionalsCarouselProps {
  professionals: Professional[];
}

export const ProfessionalsCarousel: React.FC<ProfessionalsCarouselProps> = ({ professionals }) => {
  const [startIndex, setStartIndex] = useState(0);
  const [visibleItems, setVisibleItems] = useState(3);

  // Responsive logic to determine how many items to show based on window width
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setVisibleItems(1);
      } else if (window.innerWidth < 1024) {
        setVisibleItems(2);
      } else {
        setVisibleItems(3);
      }
    };

    handleResize(); // Initial check
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const maxIndex = Math.max(0, professionals.length - visibleItems);

  const next = () => {
    setStartIndex((prev) => Math.min(prev + 1, maxIndex));
  };

  const prev = () => {
    setStartIndex((prev) => Math.max(prev - 1, 0));
  };

  return (
    <div className="relative w-full">
      {/* Container */}
      <div className="overflow-hidden px-1"> {/* Padding to avoid shadow clipping */}
        <div 
          className="flex transition-transform duration-500 ease-out"
          style={{ 
            transform: `translateX(-${startIndex * (100 / visibleItems)}%)`,
            // Container width needs to accommodate all items if we were just flexing them.
            // But with the "flex basis" approach below, we just slide the whole rail.
            width: `${(professionals.length / visibleItems) * 100}%`
          }}
        >
          {professionals.map((prof) => (
             <div 
                key={prof.id} 
                className="px-4" // Gutter
                style={{ width: `${100 / professionals.length}%` }} 
             >
                <div className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 group overflow-hidden flex flex-col items-center border border-gray-100 h-full relative hover:-translate-y-2">
                  {/* Image Area - No Grayscale */}
                  <div className="w-full aspect-[3/4] overflow-hidden relative">
                    <img 
                        src={prof.image || IMAGES.doctor} 
                        alt={prof.name} 
                        className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700" 
                    />
                    {/* Gradient Overlay for text readability if needed, but text is below now? User said "info visible". */}
                    {/* User asked for info to be visible ALWAYS. Usually this means below the image or overlay at bottom. 
                        Let's put it below the image as a standard card, which is cleaner.
                    */}
                  </div>
                  
                  {/* Content Area - Always Visible */}
                  <div className="p-6 text-center w-full bg-white flex flex-col flex-1 relative z-10">
                     <h3 className="text-xl font-bold text-[#181611] mb-1 font-serif">{prof.name}</h3>
                     <p className="text-primary font-medium text-xs tracking-widest uppercase mb-4">{prof.role}</p>
                     <p className="text-gray-500 text-sm leading-relaxed mb-6 line-clamp-4 flex-1">{prof.description}</p>
                     
                     {/* Social Actions - Always visible or nice touch on hover? 
                         User said "change effect on hover". 
                         Let's keep social buttons always visible for usability. */}
                     <div className="flex justify-center gap-4 mt-auto">
                        {prof.instagram && (
                        <a 
                            href={prof.instagram.startsWith('http') ? prof.instagram : `https://instagram.com/${prof.instagram.startsWith('@') ? prof.instagram.substring(1) : prof.instagram}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-2 rounded-full bg-gray-50 hover:bg-primary/10 text-gray-500 hover:text-primary transition-colors"
                            title="Instagram"
                        >
                            <Instagram size={18} />
                        </a>
                        )}
                        {prof.lattes && (
                        <a 
                            href={prof.lattes} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-2 rounded-full bg-gray-50 hover:bg-primary/10 text-gray-500 hover:text-primary transition-colors flex items-center gap-1 px-3"
                            title="Currículo Lattes"
                        >
                            <ExternalLink size={18} />
                            <span className="text-xs font-bold uppercase tracking-tighter">Lattes</span>
                        </a>
                        )}
                    </div>
                  </div>
                </div>
             </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      {professionals.length > visibleItems && (
        <>
            <button 
                onClick={prev}
                disabled={startIndex === 0}
                className={`absolute left-0 top-1/2 -translate-y-1/2 -ml-4 md:-ml-6 w-10 h-10 md:w-12 md:h-12 bg-white rounded-full shadow-lg flex items-center justify-center transition-all z-20 ${
                    startIndex === 0 ? 'opacity-50 cursor-not-allowed text-gray-300' : 'text-gray-600 hover:text-primary hover:scale-110'
                }`}
            >
                <ChevronLeft size={24} />
            </button>
            <button 
                onClick={next}
                disabled={startIndex >= maxIndex}
                className={`absolute right-0 top-1/2 -translate-y-1/2 -mr-4 md:-mr-6 w-10 h-10 md:w-12 md:h-12 bg-white rounded-full shadow-lg flex items-center justify-center transition-all z-20 ${
                    startIndex >= maxIndex ? 'opacity-50 cursor-not-allowed text-gray-300' : 'text-gray-600 hover:text-primary hover:scale-110'
                }`}
            >
                <ChevronRight size={24} />
            </button>
        </>
      )}
    </div>
  );
};
