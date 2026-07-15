import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { ClipboardList, Plus, Tag, DollarSign, Clock, X, Edit2, Trash2, AlertCircle } from 'lucide-react';
import { Treatment } from '../types';
import { cn } from '../lib/utils';

export default function TreatmentCatalog({ user }: { user: User }) {
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null);

  const initialFormState = {
    name: '',
    type: 'facial' as const,
    description: '',
    duration: 30,
    price: 0,
    recommendedSessions: 1,
    expectedResults: '',
    contraindications: '',
    isActive: true
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    const q = query(collection(db, 'treatments'), where('spaId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Treatment));
      setTreatments(docs);
      setLoading(false);
    });
    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTreatment) {
        await updateDoc(doc(db, 'treatments', editingTreatment.id), {
          ...formData,
        });
      } else {
        await addDoc(collection(db, 'treatments'), {
          ...formData,
          spaId: user.uid,
        });
      }
      closeModal();
    } catch (error) {
      console.error("Error saving treatment:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Estás seguro de eliminar este tratamiento?")) {
      try {
        await deleteDoc(doc(db, 'treatments', id));
      } catch (error) {
        console.error("Error deleting treatment:", error);
      }
    }
  };

  const toggleActive = async (treatment: Treatment) => {
    try {
      await updateDoc(doc(db, 'treatments', treatment.id), {
        isActive: !treatment.isActive
      });
    } catch (error) {
      console.error("Error toggling status:", error);
    }
  };

  const openModal = (treatment?: Treatment) => {
    if (treatment) {
      setEditingTreatment(treatment);
      setFormData({
        name: treatment.name,
        type: treatment.type,
        description: treatment.description,
        duration: treatment.duration,
        price: treatment.price,
        recommendedSessions: treatment.recommendedSessions || 1,
        expectedResults: treatment.expectedResults || '',
        contraindications: treatment.contraindications || '',
        isActive: treatment.isActive
      });
    } else {
      setEditingTreatment(null);
      setFormData(initialFormState);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTreatment(null);
    setFormData(initialFormState);
  };

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Catálogo de Tratamientos</h1>
          <p className="text-[#5A5A40]/60">Define tus servicios y precios para las recomendaciones automáticas.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-[#5A5A40] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Añadir Servicio
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {loading ? (
          <div className="col-span-full py-20 text-center">Cargando catálogo...</div>
        ) : treatments.length === 0 ? (
          <div className="col-span-full py-20 text-center text-[#5A5A40]/40 italic">
            No tienes tratamientos registrados aún.
          </div>
        ) : (
          treatments.map((t) => (
            <div 
              key={t.id} 
              className={cn(
                "bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5 hover:shadow-md transition-all relative group",
                !t.isActive && "opacity-60 grayscale"
              )}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-[#F5F2ED] rounded-2xl">
                  <ClipboardList className="w-6 h-6 text-[#5A5A40]" />
                </div>
                <div className="flex gap-2">
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full",
                    t.type === 'facial' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                  )}>
                    {t.type}
                  </span>
                  <button 
                    onClick={() => toggleActive(t)}
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full",
                      t.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'
                    )}
                  >
                    {t.isActive ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
              </div>

              <h3 className="text-xl font-serif font-bold text-[#1a1a1a] mb-2">{t.name}</h3>
              <p className="text-sm text-[#5A5A40]/60 mb-6 line-clamp-2">{t.description}</p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="flex items-center gap-2 text-sm text-[#5A5A40]">
                  <Clock className="w-4 h-4" /> {t.duration} min
                </div>
                <div className="flex items-center gap-2 text-sm text-[#5A5A40] font-bold">
                  <DollarSign className="w-4 h-4" /> {t.price} USD
                </div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => openModal(t)}
                  className="flex-1 py-3 border border-[#5A5A40]/20 rounded-xl text-sm font-bold text-[#5A5A40] hover:bg-[#F5F2ED] transition-colors flex items-center justify-center gap-2"
                >
                  <Edit2 className="w-4 h-4" /> Editar
                </button>
                <button 
                  onClick={() => handleDelete(t.id)}
                  className="p-3 border border-red-100 rounded-xl text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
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
                <h2 className="text-2xl font-serif font-bold">{editingTreatment ? 'Editar Tratamiento' : 'Nuevo Tratamiento'}</h2>
                <button onClick={closeModal} className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Nombre del Tratamiento *</label>
                    <input 
                      required
                      type="text" 
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tipo *</label>
                    <select 
                      value={formData.type}
                      onChange={e => setFormData({...formData, type: e.target.value as any})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    >
                      <option value="facial">Facial</option>
                      <option value="body">Corporal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Precio (USD) *</label>
                    <input 
                      required
                      type="number" 
                      value={formData.price}
                      onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Duración (min) *</label>
                    <input 
                      required
                      type="number" 
                      value={formData.duration}
                      onChange={e => setFormData({...formData, duration: Number(e.target.value)})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Sesiones Recomendadas</label>
                    <input 
                      type="number" 
                      value={formData.recommendedSessions}
                      onChange={e => setFormData({...formData, recommendedSessions: Number(e.target.value)})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Descripción</label>
                  <textarea 
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none h-24 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Contraindicaciones</label>
                  <textarea 
                    value={formData.contraindications}
                    onChange={e => setFormData({...formData, contraindications: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none h-20 resize-none"
                    placeholder="Ej. Embarazo, marcapasos..."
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
                    {editingTreatment ? 'Actualizar' : 'Guardar'}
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
