import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Megaphone, Plus, X, Edit2, Trash2, Calendar, Tag, Percent, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Campaign, Treatment } from '../types';
import { cn } from '../lib/utils';

export default function Campaigns({ user }: { user: User }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const initialFormState = {
    name: '',
    description: '',
    treatmentIds: [] as string[],
    discountType: 'percentage' as const,
    discountValue: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    isActive: true
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    const q = query(collection(db, 'campaigns'), where('spaId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Campaign));
      setCampaigns(docs);
      setLoading(false);
    });

    const fetchTreatments = async () => {
      const q = query(collection(db, 'treatments'), where('spaId', '==', user.uid));
      const snap = await getDocs(q);
      setTreatments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Treatment)));
    };

    fetchTreatments();
    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCampaign) {
        await updateDoc(doc(db, 'campaigns', editingCampaign.id), {
          ...formData,
        });
      } else {
        await addDoc(collection(db, 'campaigns'), {
          ...formData,
          spaId: user.uid,
          createdAt: new Date().toISOString()
        });
      }
      closeModal();
    } catch (error) {
      console.error("Error saving campaign:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Estás seguro de eliminar esta campaña?")) {
      try {
        await deleteDoc(doc(db, 'campaigns', id));
      } catch (error) {
        console.error("Error deleting campaign:", error);
      }
    }
  };

  const toggleActive = async (campaign: Campaign) => {
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), {
        isActive: !campaign.isActive
      });
    } catch (error) {
      console.error("Error toggling status:", error);
    }
  };

  const openModal = (campaign?: Campaign) => {
    if (campaign) {
      setEditingCampaign(campaign);
      setFormData({
        name: campaign.name,
        description: campaign.description,
        treatmentIds: campaign.treatmentIds,
        discountType: campaign.discountType,
        discountValue: campaign.discountValue,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        isActive: campaign.isActive
      });
    } else {
      setEditingCampaign(null);
      setFormData(initialFormState);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCampaign(null);
    setFormData(initialFormState);
  };

  const getTreatmentNames = (ids: string[]) => {
    return ids.map(id => treatments.find(t => t.id === id)?.name).filter(Boolean).join(', ');
  };

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Campañas de Marketing</h1>
          <p className="text-[#5A5A40]/60">Crea promociones y atrae más clientes a tu spa.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-[#5A5A40] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Nueva Campaña
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {loading ? (
          <div className="col-span-full py-20 text-center">Cargando campañas...</div>
        ) : campaigns.length === 0 ? (
          <div className="col-span-full py-20 text-center text-[#5A5A40]/40 italic">
            No tienes campañas activas. ¡Crea una para empezar!
          </div>
        ) : (
          campaigns.map((c) => (
            <div 
              key={c.id} 
              className={cn(
                "bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5 hover:shadow-md transition-all relative group overflow-hidden",
                !c.isActive && "opacity-60 grayscale"
              )}
            >
              {/* Discount Badge */}
              <div className="absolute top-0 right-0 bg-[#5A5A40] text-white px-6 py-2 rounded-bl-3xl font-bold flex items-center gap-1">
                {c.discountType === 'percentage' ? `${c.discountValue}%` : `$${c.discountValue}`} OFF
              </div>

              <div className="flex items-start gap-6 mb-8">
                <div className="p-4 bg-[#F5F2ED] rounded-2xl">
                  <Megaphone className="w-8 h-8 text-[#5A5A40]" />
                </div>
                <div>
                  <h3 className="text-2xl font-serif font-bold text-[#1a1a1a] mb-1">{c.name}</h3>
                  <div className="flex items-center gap-4 text-sm text-[#5A5A40]/60">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" /> {c.startDate} al {c.endDate}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-[#5A5A40]/60 mb-6 line-clamp-2">{c.description}</p>

              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-2 text-sm">
                  <Tag className="w-4 h-4 text-[#5A5A40]/40" />
                  <span className="font-bold text-[#5A5A40]">Tratamientos:</span>
                  <span className="text-[#5A5A40]/60">{getTreatmentNames(c.treatmentIds) || 'Todos'}</span>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => toggleActive(c)}
                  className={cn(
                    "flex-1 py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2",
                    c.isActive ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  )}
                >
                  {c.isActive ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {c.isActive ? 'Activa' : 'Inactiva'}
                </button>
                <button 
                  onClick={() => openModal(c)}
                  className="p-3 border border-[#5A5A40]/20 rounded-xl text-[#5A5A40] hover:bg-[#F5F2ED] transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleDelete(c.id)}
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
                <h2 className="text-2xl font-serif font-bold">{editingCampaign ? 'Editar Campaña' : 'Nueva Campaña'}</h2>
                <button onClick={closeModal} className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Nombre de la Campaña *</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    placeholder="Ej. Promo Verano 2024"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Descripción</label>
                  <textarea 
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none h-24 resize-none"
                    placeholder="Detalles de la promoción..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tipo de Descuento</label>
                    <select 
                      value={formData.discountType}
                      onChange={e => setFormData({...formData, discountType: e.target.value as any})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    >
                      <option value="percentage">Porcentaje (%)</option>
                      <option value="fixed">Monto Fijo ($)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Valor del Descuento *</label>
                    <input 
                      required
                      type="number" 
                      value={formData.discountValue}
                      onChange={e => setFormData({...formData, discountValue: Number(e.target.value)})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Fecha Inicio *</label>
                    <input 
                      required
                      type="date" 
                      value={formData.startDate}
                      onChange={e => setFormData({...formData, startDate: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5A5A40] mb-2">Fecha Fin *</label>
                    <input 
                      required
                      type="date" 
                      value={formData.endDate}
                      onChange={e => setFormData({...formData, endDate: e.target.value})}
                      className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tratamientos Aplicables</label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-4 bg-[#F5F2ED] rounded-2xl">
                    {treatments.map(t => (
                      <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-white/50 p-2 rounded-lg transition-colors">
                        <input 
                          type="checkbox"
                          checked={formData.treatmentIds.includes(t.id)}
                          onChange={e => {
                            const ids = e.target.checked 
                              ? [...formData.treatmentIds, t.id]
                              : formData.treatmentIds.filter(id => id !== t.id);
                            setFormData({...formData, treatmentIds: ids});
                          }}
                          className="rounded text-[#5A5A40]"
                        />
                        {t.name}
                      </label>
                    ))}
                  </div>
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
                    {editingCampaign ? 'Actualizar Campaña' : 'Crear Campaña'}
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
