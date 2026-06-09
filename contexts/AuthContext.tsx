import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { SystemUser } from '../types';

interface AuthContextType {
  user: User | null;
  systemUser: SystemUser | null;
  loading: boolean;
  googleAccessToken: string | null;
  setGoogleAccessToken: (token: string | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  systemUser: null,
  loading: true,
  googleAccessToken: null,
  setGoogleAccessToken: () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [systemUser, setSystemUser] = useState<SystemUser | null>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Fetch SystemUser profile
        try {
            console.log("AuthContext: Fetching profile for UID:", currentUser.uid);
            const q = query(collection(db, 'users'), where('uid', '==', currentUser.uid));
            const snapshot = await getDocs(q);
            if (!snapshot.empty) {
                const docData = snapshot.docs[0].data();
                console.log("AuthContext: Profile Found:", docData);
                setSystemUser({ id: snapshot.docs[0].id, ...docData } as SystemUser);
            } else {
                console.warn("AuthContext: No profile found for UID:", currentUser.uid);
                setSystemUser(null);
            }
        } catch (error) {
            console.error("Error fetching system user:", error);
            setSystemUser(null);
        }
      } else {
        setSystemUser(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, systemUser, loading, googleAccessToken, setGoogleAccessToken, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
