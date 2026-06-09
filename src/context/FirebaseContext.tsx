import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  query,
  where
} from 'firebase/firestore';
import { 
  auth, 
  db, 
  signInWithGoogle, 
  logout as firebaseLogout, 
  handleFirestoreError,
  OperationType 
} from '../firebase';
import { BillingEntry } from '../types';

interface FirebaseContextType {
  user: User | null;
  loading: boolean;
  entries: BillingEntry[];
  isDemoMode: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  setDemoMode: (active: boolean) => void;
  addEntry: (entry: Omit<BillingEntry, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateEntry: (id: string, entry: Partial<Omit<BillingEntry, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase deve ser usado dentro de um FirebaseProvider');
  }
  return context;
};

// Key for storage of demo entries
const LOCAL_STORAGE_KEY = 'faturamento_demo_entries';

// Initial preseeded records to make the demo look beautiful immediately
const INITIAL_DEMO_ENTRIES: BillingEntry[] = [
  {
    id: "demo-1",
    plate: "EUF9G29",
    date: new Date().toISOString().split('T')[0],
    amount: 1450.00,
    description: "Frete de grãos para Porto de Santos",
    percurso: "Santos x São Paulo",
    cte: "250122",
    createdBy: "demo-user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "demo-2",
    plate: "GIN3I96",
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // yesterday
    amount: 980.50,
    description: "Entrega expressa de e-commerce",
    percurso: "Campinas x Valinhos",
    cte: "250123",
    createdBy: "demo-user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "demo-3",
    plate: "GJM6A43",
    date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    amount: 2200.00,
    description: "Carga química fechada para Campinas",
    percurso: "Santos x Campinas",
    cte: "250124",
    createdBy: "demo-user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "demo-4",
    plate: "ITG4152",
    date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
    amount: 650.00,
    description: "Distribuição local de farináceos",
    percurso: "Porto Alegre x Canoas",
    cte: "250125",
    createdBy: "demo-user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "demo-5",
    plate: "RDU8H11",
    date: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
    amount: 3100.00,
    description: "Frete interestadual SP x RJ",
    percurso: "São Paulo x Rio de Janeiro",
    cte: "250126",
    createdBy: "demo-user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [entries, setEntries] = useState<BillingEntry[]>([]);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [demoEntries, setDemoEntries] = useState<BillingEntry[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_DEMO_ENTRIES;
      }
    }
    return INITIAL_DEMO_ENTRIES;
  });

  // Keep demo entries synced with local storage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(demoEntries));
  }, [demoEntries]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setIsDemoMode(false); // Disable demo mode once logged in
      } else {
        // If not logged in, put in demo mode automatically so the app is immediately usable
        setIsDemoMode(true);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore sync
  useEffect(() => {
    if (loading) return;

    if (user && !isDemoMode) {
      const q = query(
        collection(db, 'billing_entries'),
        where('createdBy', '==', user.uid)
      );

      const pathName = 'billing_entries';
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetched: BillingEntry[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetched.push({
            id: docSnap.id,
            plate: data.plate,
            date: data.date,
            amount: data.amount,
            description: data.description || '',
            category: data.category || '',
            percurso: data.percurso || '',
            cte: data.cte || '',
            createdBy: data.createdBy,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt
          });
        });
        setEntries(fetched);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, pathName);
      });

      return () => unsubscribe();
    } else {
      // In demo mode or offline, use loaded local storage data
      setEntries(demoEntries);
    }
  }, [user, isDemoMode, loading, demoEntries]);

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithGoogle();
    } catch (err) {
      console.error("Falha ao entrar com Google", err);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await firebaseLogout();
      setIsDemoMode(true);
    } catch (err) {
      console.error("Falha ao sair", err);
    } finally {
      setLoading(false);
    }
  };

  const setDemoMode = (active: boolean) => {
    if (active && user) {
      // Ignore if user is logged in
      return;
    }
    setIsDemoMode(active);
  };

  const addEntry = async (entry: Omit<BillingEntry, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>) => {
    if (user && !isDemoMode) {
      const pathName = 'billing_entries';
      try {
        await addDoc(collection(db, pathName), {
          ...entry,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathName);
      }
    } else {
      // Add local state
      const newEntry: BillingEntry = {
        ...entry,
        id: `demo-${Date.now()}`,
        createdBy: 'demo-user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setDemoEntries(prev => [newEntry, ...prev]);
    }
  };

  const updateEntry = async (
    id: string, 
    entry: Partial<Omit<BillingEntry, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (user && !isDemoMode) {
      const pathName = `billing_entries/${id}`;
      try {
        await updateDoc(doc(db, 'billing_entries', id), {
          ...entry,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathName);
      }
    } else {
      // Update local state
      setDemoEntries(prev => prev.map(e => {
        if (e.id === id) {
          return {
            ...e,
            ...entry,
            updatedAt: new Date().toISOString()
          };
        }
        return e;
      }));
    }
  };

  const deleteEntry = async (id: string) => {
    if (user && !isDemoMode) {
      const pathName = `billing_entries/${id}`;
      try {
        await deleteDoc(doc(db, 'billing_entries', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathName);
      }
    } else {
      // Delete local state
      setDemoEntries(prev => prev.filter(e => e.id !== id));
    }
  };

  return (
    <FirebaseContext.Provider value={{
      user,
      loading,
      entries,
      isDemoMode,
      loginWithGoogle,
      logout,
      setDemoMode,
      addEntry,
      updateEntry,
      deleteEntry
    }}>
      {children}
    </FirebaseContext.Provider>
  );
};
