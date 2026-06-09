import React, { createContext, useContext, useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ClinicInfo } from '../types';

interface ClinicContextType {
  clinic: ClinicInfo | null;
  loading: boolean;
  refreshClinic: () => Promise<void>;
}

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clinic, setClinic] = useState<ClinicInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchClinic = async () => {
    try {
      const docRef = doc(db, 'settings', 'clinic');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setClinic(docSnap.data() as ClinicInfo);
      } else {
        // Fallback defaults if nothing is saved yet
        setClinic({
             name: 'Instituto Hanna Pimentel',
             logo: '',
             phone: '(11) 99999-9999',
             address: 'Av. Paulista, 1000 - São Paulo',
             email: 'contato@institutohanna.com',
             instagram: '@drhannapimentel',
             description: 'Conheça a filosofia de naturalidade e sofisticação da Dra. Hanna Pimentel. Unimos tecnologia de ponta com um olhar artístico para revelar a sua melhor versão, sem perder a sua essência.'
        });
      }
    } catch (error) {
      console.error("Error fetching clinic info:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinic();
  }, []);

  return (
    <ClinicContext.Provider value={{ clinic, loading, refreshClinic: fetchClinic }}>
      {children}
    </ClinicContext.Provider>
  );
};

export const useClinic = () => {
  const context = useContext(ClinicContext);
  if (context === undefined) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return context;
};
