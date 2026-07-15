import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Client, BodyMeasurement } from '../types';
import { 
  ArrowLeft, 
  Scale, 
  Ruler, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  History, 
  User as UserIcon,
  Calendar,
  Activity,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

interface ClientProfileProps {
  client: Client;
  onBack: () => void;
  user: User;
}

export default function ClientProfile({ client, onBack, user }: ClientProfileProps) {
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'history' | 'progress'>('history');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMeasure, setNewMeasure] = useState({
    weight: 0,
    height: 0,
    waist: 0,
    hip: 0,
    abdomen: 0,
    thigh: 0,
    arm: 0,
    notes: ''
  });

  useEffect(() => {
    const q = query(
      collection(db, 'body_measurements'),
      where('clientId', '==', client.id),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BodyMeasurement));
      setMeasurements(docs);
      setLoading(false);
    });

    return unsubscribe;
  }, [client.id]);

  const handleAddMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'body_measurements'), {
        ...newMeasure,
        clientId: client.id,
        spaId: user.uid,
        date: new Date().toISOString()
      });
      setShowAddModal(false);
      setNewMeasure({
        weight: 0,
        height: 0,
        waist: 0,
        hip: 0,
        abdomen: 0,
        thigh: 0,
        arm: 0,
        notes: ''
      });
    } catch (error) {
      console.error("Error adding measurement:", error);
    }
  };

  const getProgress = (current: number, initial: number) => {
    const diff = current - initial;
    const percent = initial > 0 ? (diff / initial) * 100 : 0;
    return { diff, percent };
  };

  const initialMeasure = measurements[measurements.length - 1];
  const lastMeasure = measurements[0];

  const chartData = [...measurements].reverse().map(m => ({
    date: format(new Date(m.date), 'dd MMM', { locale: es }),
    peso: m.weight,
    cintura: m.waist,
    cadera: m.hip,
    abdomen: m.abdomen
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="p-3 hover:bg-[#F5F2ED] rounded-full transition-colors text-[#5A5A40]"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-4xl font-serif text-[#1a1a1a] mb-1">{client.fullName}</h1>
            <div className="flex items-center gap-4 text-sm text-[#5A5A40]/60">
              <span className="flex items-center gap-1"><UserIcon className="w-4 h-4" /> {client.documentId}</span>
              <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {client.birthDate}</span>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-[#5A5A40] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Nueva Medición
        </button>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-[#F5F2ED] rounded-2xl w-fit">
        <button 
          onClick={() => setActiveTab('info')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'info' ? 'bg-white text-[#5A5A40] shadow-sm' : 'text-[#5A5A40]/40 hover:text-[#5A5A40]'}`}
        >
          Información
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'history' ? 'bg-white text-[#5A5A40] shadow-sm' : 'text-[#5A5A40]/40 hover:text-[#5A5A40]'}`}
        >
          Historial
        </button>
        <button 
          onClick={() => setActiveTab('progress')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'progress' ? 'bg-white text-[#5A5A40] shadow-sm' : 'text-[#5A5A40]/40 hover:text-[#5A5A40]'}`}
        >
          Progreso Visual
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'info' && (
          <motion.div 
            key="info"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <div className="bg-white p-8 rounded-[32px] border border-[#1a1a1a]/5 space-y-6">
              <h3 className="text-lg font-serif font-bold text-[#1a1a1a]">Perfil Estético</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Tipo de Piel</p>
                  <p className="text-[#1a1a1a] font-medium capitalize">{client.skinType}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Problemas de Piel</p>
                  <div className="flex flex-wrap gap-2">
                    {client.skinProblems?.map(p => (
                      <span key={p} className="px-3 py-1 bg-[#F5F2ED] text-[#5A5A40] text-xs font-bold rounded-full">{p}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-[#1a1a1a]/5 space-y-6">
              <h3 className="text-lg font-serif font-bold text-[#1a1a1a]">Información Médica</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Grupo Sanguíneo</p>
                  <p className="text-[#1a1a1a] font-medium">{client.bloodType || 'No registrado'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Alergias</p>
                  <p className="text-[#1a1a1a] font-medium">{client.allergies || 'Ninguna'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-[#1a1a1a]/5 space-y-6">
              <h3 className="text-lg font-serif font-bold text-[#1a1a1a]">Observaciones</h3>
              <p className="text-[#5A5A40]/80 leading-relaxed">{client.observations || 'Sin observaciones adicionales.'}</p>
            </div>
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div 
            key="history"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* Quick Stats */}
            {lastMeasure && initialMeasure && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Peso', value: lastMeasure.weight, unit: 'kg', key: 'weight' },
                  { label: 'Cintura', value: lastMeasure.waist, unit: 'cm', key: 'waist' },
                  { label: 'Cadera', value: lastMeasure.hip, unit: 'cm', key: 'hip' },
                  { label: 'Abdomen', value: lastMeasure.abdomen, unit: 'cm', key: 'abdomen' }
                ].map(stat => {
                  const progress = getProgress(lastMeasure[stat.key as keyof BodyMeasurement] as number, initialMeasure[stat.key as keyof BodyMeasurement] as number);
                  return (
                    <div key={stat.label} className="bg-white p-6 rounded-[24px] border border-[#1a1a1a]/5">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-2">{stat.label}</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-[#1a1a1a]">{stat.value}</span>
                        <span className="text-sm text-[#5A5A40]/60">{stat.unit}</span>
                      </div>
                      <div className={`mt-2 flex items-center gap-1 text-xs font-bold ${progress.diff < 0 ? 'text-emerald-600' : progress.diff > 0 ? 'text-rose-600' : 'text-[#5A5A40]/40'}`}>
                        {progress.diff < 0 ? <TrendingDown className="w-3 h-3" /> : progress.diff > 0 ? <TrendingUp className="w-3 h-3" /> : null}
                        {progress.diff !== 0 && `${Math.abs(progress.diff).toFixed(1)} ${stat.unit} (${Math.abs(progress.percent).toFixed(1)}%)`}
                        {progress.diff === 0 && 'Sin cambios'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-[32px] border border-[#1a1a1a]/5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-[#F5F2ED]/30 text-[#5A5A40]/60 text-xs uppercase tracking-widest font-bold">
                      <th className="px-8 py-6">Fecha</th>
                      <th className="px-8 py-6">Peso</th>
                      <th className="px-8 py-6">Cintura</th>
                      <th className="px-8 py-6">Cadera</th>
                      <th className="px-8 py-6">Abdomen</th>
                      <th className="px-8 py-6">Muslo</th>
                      <th className="px-8 py-6">Brazo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a1a1a]/5">
                    {measurements.map((m) => (
                      <tr key={m.id} className="hover:bg-[#F5F2ED]/20 transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                            <Calendar className="w-4 h-4 text-[#5A5A40]/40" />
                            <span className="font-bold text-[#1a1a1a]">
                              {format(new Date(m.date), 'dd MMM, yyyy', { locale: es })}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.weight} kg</td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.waist} cm</td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.hip} cm</td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.abdomen} cm</td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.thigh} cm</td>
                        <td className="px-8 py-6 text-[#5A5A40]">{m.arm} cm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'progress' && (
          <motion.div 
            key="progress"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            <div className="bg-white p-8 rounded-[32px] border border-[#1a1a1a]/5">
              <h3 className="text-xl font-serif font-bold text-[#1a1a1a] mb-8">Evolución de Medidas</h3>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F2ED" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#5A5A40', fontSize: 12, fontWeight: 600 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#5A5A40', fontSize: 12, fontWeight: 600 }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        borderRadius: '16px', 
                        border: 'none', 
                        boxShadow: '0 10px 25px rgba(0,0,0,0.1)' 
                      }}
                    />
                    <Legend verticalAlign="top" height={36}/>
                    <Line 
                      type="monotone" 
                      dataKey="peso" 
                      stroke="#5A5A40" 
                      strokeWidth={3} 
                      dot={{ r: 6, fill: '#5A5A40', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 8 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="cintura" 
                      stroke="#4285F4" 
                      strokeWidth={3} 
                      dot={{ r: 6, fill: '#4285F4', strokeWidth: 2, stroke: '#fff' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="cadera" 
                      stroke="#34A853" 
                      strokeWidth={3} 
                      dot={{ r: 6, fill: '#34A853', strokeWidth: 2, stroke: '#fff' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Measurement Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-[32px] p-10 shadow-2xl"
            >
              <h2 className="text-3xl font-serif font-bold mb-8">Nueva Medición</h2>
              <form onSubmit={handleAddMeasurement} className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Peso (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.weight || ''}
                      onChange={e => setNewMeasure({...newMeasure, weight: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Cintura (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.waist || ''}
                      onChange={e => setNewMeasure({...newMeasure, waist: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Cadera (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.hip || ''}
                      onChange={e => setNewMeasure({...newMeasure, hip: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Abdomen (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.abdomen || ''}
                      onChange={e => setNewMeasure({...newMeasure, abdomen: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Muslo (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.thigh || ''}
                      onChange={e => setNewMeasure({...newMeasure, thigh: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Brazo (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newMeasure.arm || ''}
                      onChange={e => setNewMeasure({...newMeasure, arm: parseFloat(e.target.value) || 0})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Notas</label>
                  <textarea
                    value={newMeasure.notes}
                    onChange={e => setNewMeasure({...newMeasure, notes: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]/20 h-24 resize-none"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-4 rounded-full font-bold text-[#5A5A40] hover:bg-[#F5F2ED] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:shadow-lg transition-all"
                  >
                    Guardar Medición
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
