import React, { useState, useEffect } from 'react';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Testimonial } from '../types';

export const TestimonialsCarousel: React.FC = () => {
  const [current, setCurrent] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        // Fetch active testimonials, ordered by newest first
        // Fetch active testimonials
        // Note: Removed orderBy from query to avoid need for composite index. Sorting client-side.
        const q = query(
            collection(db, 'testimonials'), 
            where('active', '==', true),
            limit(10)
        );
        
        const querySnapshot = await getDocs(q);
        const list = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Testimonial[];
        
        // Sort by newest first
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        
        setTestimonials(list);
      } catch (error) {
        console.error("Error fetching testimonials:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTestimonials();
  }, []);

  useEffect(() => {
    if (!autoplay || testimonials.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [autoplay, testimonials.length]);

  const next = () => {
    setAutoplay(false);
    setCurrent((prev) => (prev + 1) % testimonials.length);
  };

  const prev = () => {
    setAutoplay(false);
    setCurrent((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  if (loading) {
     return <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div></div>;
  }

  if (testimonials.length === 0) {
      return (
          <div className="text-center py-10 bg-gray-50 rounded-2xl border border-gray-100">
              <Quote className="mx-auto text-gray-300 mb-2" size={32} />
              <p className="text-gray-500 italic">Em breve, novos depoimentos.</p>
          </div>
      );
  }

  return (
    <div className="relative w-full max-w-4xl mx-auto px-4">
      <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
        <div 
          className="flex transition-transform duration-500 ease-out" 
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {testimonials.map((item) => (
            <div key={item.id} className="w-full flex-shrink-0 p-8 md:p-12 flex flex-col md:flex-row items-center gap-8 bg-white">
              <div className="relative">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-primary/20 bg-gray-100 flex items-center justify-center">
                  {item.image ? (
                     <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                     <span className="text-xl font-bold text-primary/50">{item.name.charAt(0)}</span>
                  )}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-primary text-white p-2 rounded-full">
                  <Quote size={16} fill="currentColor" />
                </div>
              </div>
              
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-1 mb-4 text-yellow-400">
                  {[...Array(item.rating)].map((_, i) => (
                    <Star key={i} size={18} fill="currentColor" />
                  ))}
                </div>
                <p className="text-gray-600 italic text-lg mb-6 leading-relaxed">"{item.content}"</p>
                <div>
                  <h4 className="font-bold text-lg text-gray-900">{item.name}</h4>
                  <p className="text-primary text-sm font-medium uppercase tracking-wide">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {testimonials.length > 1 && (
        <>
            {/* Controls */}
            <button 
                onClick={prev}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 md:-translate-x-full w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-600 hover:text-primary transition-colors z-10"
            >
                <ChevronLeft size={24} />
            </button>
            <button 
                onClick={next}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 md:translate-x-full w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-600 hover:text-primary transition-colors z-10"
            >
                <ChevronRight size={24} />
            </button>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-6">
                {testimonials.map((_, i) => (
                <button
                    key={i}
                    onClick={() => {
                        setAutoplay(false);
                        setCurrent(i);
                    }}
                    className={`w-3 h-3 rounded-full transition-all ${
                        current === i ? 'bg-primary w-8' : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                />
                ))}
            </div>
        </>
      )}
    </div>
  );
};
