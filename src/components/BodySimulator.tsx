import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { motion } from 'motion/react';
import { Camera, Activity, Sparkles, Loader2, Info, CheckCircle2, User as UserIcon } from 'lucide-react';
import { simulateTreatment } from '../services/gemini';
import { cn } from '../lib/utils';
import { collection, query, where, onSnapshot, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Client, BodyMeasurement } from '../types';

export default function BodySimulator({ user }: { user: User }) {
  const [image, setImage] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<string | null>(null);
  const [selectedSessions, setSelectedSessions] = useState(4);
  const [treatmentType, setTreatmentType] = useState('Reducción Abdominal');
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [latestMeasurement, setLatestMeasurement] = useState<BodyMeasurement | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'clients'), where('spaId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client)));
    });
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    if (!selectedClientId) {
      setLatestMeasurement(null);
      return;
    }

    const fetchLatest = async () => {
      const q = query(
        collection(db, 'body_measurements'),
        where('clientId', '==', selectedClientId),
        orderBy('date', 'desc'),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        setLatestMeasurement({ id: snap.docs[0].id, ...snap.docs[0].data() } as BodyMeasurement);
      } else {
        setLatestMeasurement(null);
      }
    };

    fetchLatest();
  }, [selectedClientId]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setSimulation(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startSimulation = async () => {
    if (!image) return;
    setSimulating(true);
    try {
      const result = await simulateTreatment(
        image, 
        treatmentType, 
        selectedSessions, 
        Math.ceil(selectedSessions / 4),
        latestMeasurement || undefined
      );
      setSimulation(result);
    } catch (error) {
      console.error("Simulation failed:", error);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Simulador Corporal</h1>
          <p className="text-[#5A5A40]/60">Proyecta moldeamiento y reducción corporal de forma realista.</p>
        </div>
      </header>

      {!image ? (
        <div className="aspect-video bg-white border-2 border-dashed border-[#5A5A40]/20 rounded-[40px] flex flex-col items-center justify-center cursor-pointer hover:bg-[#5A5A40]/5 transition-colors group">
          <label className="flex flex-col items-center cursor-pointer">
            <div className="w-20 h-20 bg-[#F5F2ED] rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Activity className="w-8 h-8 text-[#5A5A40]" />
            </div>
            <p className="text-xl font-serif text-[#1a1a1a] mb-2">Sube foto de zona a tratar</p>
            <p className="text-[#5A5A40]/60">Abdomen, piernas o espalda.</p>
            <input type="file" onChange={handleImageUpload} accept="image/*" className="hidden" />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-8">
            <div className="relative aspect-[3/4] bg-black rounded-[32px] overflow-hidden shadow-2xl">
              <img src={image} className="w-full h-full object-cover" alt="Original" />
              <div className="absolute top-6 left-6 bg-black/40 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest">
                Estado Actual
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5 space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#5A5A40]/60 mb-3">Cliente (Opcional)</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                  <select 
                    value={selectedClientId}
                    onChange={e => setSelectedClientId(e.target.value)}
                    className="w-full pl-12 pr-6 py-4 bg-[#F5F2ED] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5A5A40]/20 font-medium appearance-none"
                  >
                    <option value="">Seleccionar cliente...</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.fullName}</option>
                    ))}
                  </select>
                </div>
                {latestMeasurement && (
                  <p className="mt-2 text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Medidas encontradas ({latestMeasurement.weight}kg, {latestMeasurement.waist}cm cintura)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#5A5A40]/60 mb-3">Tipo de Tratamiento</label>
                <select 
                  value={treatmentType}
                  onChange={e => setTreatmentType(e.target.value)}
                  className="w-full px-6 py-4 bg-[#F5F2ED] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5A5A40]/20 font-medium"
                >
                  <option>Reducción Abdominal</option>
                  <option>Moldeamiento de Piernas</option>
                  <option>Tonificación de Espalda</option>
                  <option>Cavitación Progresiva</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#5A5A40]/60 mb-3">Proyección de Sesiones</label>
                <div className="flex gap-4">
                  {[4, 8, 12].map(s => (
                    <button
                      key={s}
                      onClick={() => setSelectedSessions(s)}
                      className={cn(
                        "flex-1 py-3 rounded-2xl text-sm font-bold transition-all",
                        selectedSessions === s 
                          ? "bg-[#5A5A40] text-white shadow-md" 
                          : "bg-[#F5F2ED] text-[#5A5A40]/60 hover:bg-[#5A5A40]/10"
                      )}
                    >
                      {s} Sesiones
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={startSimulation}
                disabled={simulating}
                className="w-full bg-[#5A5A40] text-white py-5 rounded-full font-bold flex items-center justify-center gap-3 hover:shadow-xl transition-all disabled:opacity-50"
              >
                {simulating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                Generar Proyección Corporal
              </button>
            </div>
          </div>

          <div className="space-y-8">
            {simulation ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="relative aspect-[3/4] bg-black rounded-[32px] overflow-hidden shadow-2xl">
                  <img src={simulation} className="w-full h-full object-cover" alt="Simulation" />
                  <div className="absolute top-6 left-6 bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest">
                    Proyección {selectedSessions} Sesiones
                  </div>
                </div>
                <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 flex gap-4">
                  <Info className="w-6 h-6 text-emerald-600 shrink-0" />
                  <p className="text-sm text-emerald-800 leading-relaxed">
                    Esta simulación es una proyección visual basada en resultados promedio. 
                    Los resultados reales pueden variar según el metabolismo y constancia del cliente.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="aspect-[3/4] bg-[#F5F2ED] rounded-[32px] border-2 border-dashed border-[#5A5A40]/10 flex flex-col items-center justify-center text-[#5A5A40]/40">
                <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                <p className="italic">La proyección aparecerá aquí</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
