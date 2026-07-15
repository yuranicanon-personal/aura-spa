import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, Clock, Plus, X, User as UserIcon, Clipboard, CheckCircle, XCircle, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Appointment, Client, Treatment } from '../types';
import { cn } from '../lib/utils';

export default function Agenda({ user }: { user: User }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const initialFormState = {
    clientId: '',
    treatmentId: '',
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    duration: 60,
    professional: '',
    status: 'pendiente' as const,
    notes: ''
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    // Fetch appointments for the current spa
    const q = query(collection(db, 'appointments'), where('spaId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      setAppointments(docs);
      setLoading(false);
    });

    // Fetch clients and treatments for the dropdowns
    const fetchData = async () => {
      const clientsSnap = await getDocs(query(collection(db, 'clients'), where('spaId', '==', user.uid)));
      setClients(clientsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client)));

      const treatmentsSnap = await getDocs(query(collection(db, 'treatments'), where('spaId', '==', user.uid)));
      setTreatments(treatmentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Treatment)));
    };

    fetchData();
    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Basic conflict validation (simplified)
      const hasConflict = appointments.some(app => 
        app.date === formData.date && 
        app.time === formData.time && 
        app.status !== 'cancelada'
      );

      if (hasConflict) {
        alert("Ya existe una cita programada para esta hora.");
        return;
      }

      await addDoc(collection(db, 'appointments'), {
        ...formData,
        spaId: user.uid,
        createdAt: new Date().toISOString()
      });
      closeModal();
    } catch (error) {
      console.error("Error saving appointment:", error);
    }
  };

  const updateStatus = async (id: string, status: Appointment['status']) => {
    try {
      await updateDoc(doc(db, 'appointments', id), { status });
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setFormData(initialFormState);
  };

  const filteredAppointments = appointments.filter(app => app.date === selectedDate.toISOString().split('T')[0]);

  const getClientName = (id: string) => clients.find(c => c.id === id)?.fullName || 'Cliente desconocido';
  const getTreatmentName = (id: string) => treatments.find(t => t.id === id)?.name || 'Tratamiento desconocido';

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Agenda de Citas</h1>
          <p className="text-[#5A5A40]/60">Gestiona tus reservas y disponibilidad en tiempo real.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-[#5A5A40] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Nueva Cita
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Calendar Sidebar */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-serif font-bold text-xl">Calendario</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    const d = new Date(selectedDate);
                    d.setDate(d.getDate() - 1);
                    setSelectedDate(d);
                  }}
                  className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => {
                    const d = new Date(selectedDate);
                    d.setDate(d.getDate() + 1);
                    setSelectedDate(d);
                  }}
                  className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="text-center py-4 bg-[#F5F2ED] rounded-2xl mb-4">
              <div className="text-sm font-bold text-[#5A5A40] uppercase tracking-widest mb-1">
                {selectedDate.toLocaleDateString('es-ES', { weekday: 'long' })}
              </div>
              <div className="text-4xl font-serif font-bold text-[#1a1a1a]">
                {selectedDate.getDate()}
              </div>
              <div className="text-sm text-[#5A5A40]/60">
                {selectedDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#5A5A40]/40 uppercase tracking-widest px-2">Resumen del día</p>
              <div className="p-4 bg-emerald-50 rounded-2xl flex items-center justify-between">
                <span className="text-sm font-bold text-emerald-700">Confirmadas</span>
                <span className="text-xl font-serif font-bold text-emerald-700">
                  {filteredAppointments.filter(a => a.status === 'confirmada').length}
                </span>
              </div>
              <div className="p-4 bg-amber-50 rounded-2xl flex items-center justify-between">
                <span className="text-sm font-bold text-amber-700">Pendientes</span>
                <span className="text-xl font-serif font-bold text-amber-700">
                  {filteredAppointments.filter(a => a.status === 'pendiente').length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Appointments List */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="font-serif font-bold text-2xl px-2">Citas para hoy</h2>
          
          {loading ? (
            <div className="py-20 text-center">Cargando agenda...</div>
          ) : filteredAppointments.length === 0 ? (
            <div className="bg-white p-20 rounded-[32px] border border-dashed border-[#5A5A40]/20 text-center flex flex-col items-center gap-4">
              <CalendarIcon className="w-12 h-12 text-[#5A5A40]/20" />
              <p className="text-[#5A5A40]/40 italic">No hay citas programadas para este día.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAppointments.sort((a, b) => a.time.localeCompare(b.time)).map((app) => (
                <motion.div 
                  layout
                  key={app.id}
                  className={cn(
                    "bg-white p-6 rounded-[24px] shadow-sm border border-[#1a1a1a]/5 flex items-center gap-6 group hover:shadow-md transition-all",
                    app.status === 'cancelada' && "opacity-50"
                  )}
                >
                  <div className="text-center min-w-[80px] border-r border-[#1a1a1a]/5 pr-6">
                    <div className="text-lg font-bold text-[#1a1a1a]">{app.time}</div>
                    <div className="text-[10px] font-bold text-[#5A5A40]/40 uppercase">{app.duration} min</div>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <UserIcon className="w-4 h-4 text-[#5A5A40]/40" />
                      <h3 className="font-bold text-[#1a1a1a]">{getClientName(app.clientId)}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clipboard className="w-4 h-4 text-[#5A5A40]/40" />
                      <p className="text-sm text-[#5A5A40]/60">{getTreatmentName(app.treatmentId)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full",
                      app.status === 'confirmada' ? 'bg-emerald-50 text-emerald-600' : 
                      app.status === 'cancelada' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                    )}>
                      {app.status}
                    </div>
                    
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {app.status !== 'confirmada' && (
                        <button 
                          onClick={() => updateStatus(app.id, 'confirmada')}
                          className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-full transition-colors"
                          title="Confirmar"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      )}
                      {app.status !== 'cancelada' && (
                        <button 
                          onClick={() => updateStatus(app.id, 'cancelada')}
                          className="p-2 hover:bg-red-50 text-red-600 rounded-full transition-colors"
                          title="Cancelar"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-[32px] p-10 shadow-2xl my-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-serif font-bold">Nueva Cita</h2>
                <button onClick={closeModal} className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Cliente *</label>
                    <select 
                      required
                      value={formData.clientId}
                      onChange={e => setFormData({...formData, clientId: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    >
                      <option value="">Seleccionar cliente...</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.fullName} ({c.documentId})</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tratamiento *</label>
                    <select 
                      required
                      value={formData.treatmentId}
                      onChange={e => {
                        const t = treatments.find(tr => tr.id === e.target.value);
                        setFormData({
                          ...formData, 
                          treatmentId: e.target.value,
                          duration: t?.duration || 60
                        });
                      }}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    >
                      <option value="">Seleccionar tratamiento...</option>
                      {treatments.filter(t => t.isActive).map(t => (
                        <option key={t.id} value={t.id}>{t.name} ({t.duration} min)</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Fecha *</label>
                    <input 
                      required
                      type="date" 
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Hora *</label>
                    <input 
                      required
                      type="time" 
                      value={formData.time}
                      onChange={e => setFormData({...formData, time: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Duración (min)</label>
                    <input 
                      required
                      type="number" 
                      value={formData.duration}
                      onChange={e => setFormData({...formData, duration: Number(e.target.value)})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Profesional</label>
                    <input 
                      type="text" 
                      value={formData.professional}
                      onChange={e => setFormData({...formData, professional: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                      placeholder="Ej. Dra. García"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Notas adicionales</label>
                  <textarea 
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none h-24 resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={closeModal}
                    className="flex-1 py-4 rounded-full font-bold text-[#5A5A40] hover:bg-[#F5F2ED] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:shadow-lg transition-all"
                  >
                    Programar Cita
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
