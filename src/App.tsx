/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { 
  LayoutDashboard, 
  UserCircle, 
  Sparkles, 
  Activity, 
  Users, 
  ClipboardList,
  Calendar,
  Megaphone,
  LogOut,
  ChevronRight,
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { View } from './types';

// Components
import Dashboard from './components/Dashboard';
import FacialSimulator from './components/FacialSimulator';
import BodySimulator from './components/BodySimulator';
import ClientManagement from './components/ClientManagement';
import TreatmentCatalog from './components/TreatmentCatalog';
import Agenda from './components/Agenda';
import Campaigns from './components/Campaigns';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user document exists
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            email: user.email,
            displayName: user.displayName,
            role: 'user', // Default role
            createdAt: new Date().toISOString()
          });
        }
      }
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles className="w-12 h-12 text-[#5A5A40]" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[32px] p-12 shadow-xl text-center"
        >
          <div className="mb-8 flex justify-center">
            <div className="w-20 h-20 bg-[#5A5A40] rounded-full flex items-center justify-center">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-serif mb-4 text-[#1a1a1a]">AuraSpa AI</h1>
          <p className="text-[#5A5A40] mb-12 italic">Elevando la experiencia estética con inteligencia artificial.</p>
          
          <button 
            onClick={handleLogin}
            className="w-full bg-[#5A5A40] text-white rounded-full py-4 px-8 font-medium hover:bg-[#4A4A30] transition-colors flex items-center justify-center gap-3"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5 invert" alt="Google" />
            Ingresar con Google
          </button>
          
          <p className="mt-8 text-xs text-gray-400 uppercase tracking-widest">SaaS para Spas Pequeños</p>
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'facial', label: 'Simulador Facial', icon: Sparkles },
    { id: 'body', label: 'Simulador Corporal', icon: Activity },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'treatments', label: 'Tratamientos', icon: ClipboardList },
    { id: 'agenda', label: 'Agenda', icon: Calendar },
    { id: 'campaigns', label: 'Campañas', icon: Megaphone },
  ];

  return (
    <div className="min-h-screen bg-[#F5F2ED] flex">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-[#1a1a1a]/10 flex flex-col">
        <div className="p-8 border-bottom border-[#1a1a1a]/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#5A5A40] rounded-full flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-serif font-bold text-[#1a1a1a]">AuraSpa</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as View)}
              className={cn(
                "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-200",
                currentView === item.id 
                  ? "bg-[#5A5A40] text-white shadow-lg" 
                  : "text-[#5A5A40]/60 hover:bg-[#5A5A40]/5 hover:text-[#5A5A40]"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-[#1a1a1a]/10">
          <div className="flex items-center gap-4 mb-6">
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} 
              className="w-10 h-10 rounded-full border-2 border-[#5A5A40]/20"
              alt="Profile"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#1a1a1a] truncate">{user.displayName}</p>
              <p className="text-xs text-[#5A5A40]/60 truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentView === 'dashboard' && <Dashboard user={user} />}
            {currentView === 'facial' && <FacialSimulator user={user} />}
            {currentView === 'body' && <BodySimulator user={user} />}
            {currentView === 'clients' && <ClientManagement user={user} />}
            {currentView === 'treatments' && <TreatmentCatalog user={user} />}
            {currentView === 'agenda' && <Agenda user={user} />}
            {currentView === 'campaigns' && <Campaigns user={user} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
