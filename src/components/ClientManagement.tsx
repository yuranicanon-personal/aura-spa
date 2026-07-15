import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Plus, Search, Mail, Phone, MoreVertical, ExternalLink, Trash2, Edit2, X, Download, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { Client } from '../types';
import ClientProfile from './ClientProfile';

export default function ClientManagement({ user }: { user: User }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  const initialClientState = {
    fullName: '',
    documentId: '',
    phone: '',
    email: '',
    birthDate: '',
    skinType: 'mixta' as const,
    skinProblems: [] as string[],
    bloodType: '',
    allergies: '',
    medicalHistory: '',
    observations: '',
  };

  const initialMeasuresState = {
    weight: 0,
    height: 0,
    waist: 0,
    hip: 0,
    abdomen: 0,
    thigh: 0,
    arm: 0,
  };

  const [formData, setFormData] = useState(initialClientState);
  const [measuresData, setMeasuresData] = useState(initialMeasuresState);
  const [showMeasures, setShowMeasures] = useState(false);
  const [selectedClientForProfile, setSelectedClientForProfile] = useState<Client | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'clients'), where('spaId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
      setClients(docs);
      setFilteredClients(docs);
      setLoading(false);
    });
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    const term = searchTerm.toLowerCase();
    const filtered = clients.filter(c => 
      (c.fullName?.toLowerCase() || '').includes(term) ||
      (c.email?.toLowerCase() || '').includes(term) ||
      (c.documentId || '').includes(searchTerm)
    );
    setFilteredClients(filtered);
  }, [searchTerm, clients]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await updateDoc(doc(db, 'clients', editingClient.id), {
          ...formData,
        });
      } else {
        const clientRef = await addDoc(collection(db, 'clients'), {
          ...formData,
          spaId: user.uid,
          createdAt: new Date().toISOString()
        });

        // Create initial measurement if any value is provided
        const hasMeasures = (Object.values(measuresData) as number[]).some(v => v > 0);
        if (hasMeasures) {
          await addDoc(collection(db, 'body_measurements'), {
            ...measuresData,
            clientId: clientRef.id,
            spaId: user.uid,
            date: new Date().toISOString(),
            notes: 'Medidas iniciales'
          });
        }
      }
      closeModal();
    } catch (error) {
      console.error("Error saving client:", error);
      alert("Error al guardar el cliente. Revisa los permisos.");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Estás seguro de eliminar este cliente? Esta acción no se puede deshacer.")) {
      try {
        await deleteDoc(doc(db, 'clients', id));
      } catch (error) {
        console.error("Error deleting client:", error);
      }
    }
  };

  const openModal = (client?: Client) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        fullName: client.fullName,
        documentId: client.documentId,
        phone: client.phone,
        email: client.email,
        birthDate: client.birthDate,
        skinType: client.skinType,
        skinProblems: client.skinProblems || [],
        bloodType: client.bloodType || '',
        allergies: client.allergies || '',
        medicalHistory: client.medicalHistory || '',
        observations: client.observations || '',
      });
      setMeasuresData(initialMeasuresState);
      setShowMeasures(false);
    } else {
      setEditingClient(null);
      setFormData(initialClientState);
      setMeasuresData(initialMeasuresState);
      setShowMeasures(false);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClient(null);
    setFormData(initialClientState);
    setMeasuresData(initialMeasuresState);
    setShowMeasures(false);
  };

  const exportToCSV = () => {
    const headers = ["Nombre", "Documento", "Email", "Teléfono", "Tipo de Piel", "Alergias"];
    const rows = clients.map(c => [
      c.fullName,
      c.documentId,
      c.email,
      c.phone,
      c.skinType,
      c.allergies || ""
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "clientes_auraspa.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (selectedClientForProfile) {
    return (
      <ClientProfile 
        client={selectedClientForProfile} 
        onBack={() => setSelectedClientForProfile(null)} 
        user={user}
      />
    );
  }

  return (
    <div className="space-y-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Gestión de Clientes</h1>
          <p className="text-[#5A5A40]/60">Administra tu base de datos y seguimiento de progreso.</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={exportToCSV}
            className="px-6 py-4 rounded-full font-bold border border-[#5A5A40]/20 text-[#5A5A40] flex items-center gap-2 hover:bg-[#5A5A40]/5 transition-all"
          >
            <Download className="w-5 h-5" />
            Exportar CSV
          </button>
          <button 
            onClick={() => openModal()}
            className="bg-[#5A5A40] text-white px-8 py-4 rounded-full font-bold flex items-center gap-2 hover:shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />
            Nuevo Cliente
          </button>
        </div>
      </header>

      <div className="bg-white rounded-[32px] shadow-sm border border-[#1a1a1a]/5 overflow-hidden">
        <div className="p-8 border-b border-[#1a1a1a]/5 flex items-center justify-between">
          <div className="relative w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
            <input 
              type="text" 
              placeholder="Buscar por nombre, email o documento..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-3 bg-[#F5F2ED] rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#5A5A40]/20"
            />
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 text-sm font-medium text-[#5A5A40] hover:bg-[#F5F2ED] rounded-xl transition-colors flex items-center gap-2">
              <Filter className="w-4 h-4" /> Filtros
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#F5F2ED]/30 text-[#5A5A40]/60 text-xs uppercase tracking-widest font-bold">
                <th className="px-8 py-6">Cliente</th>
                <th className="px-8 py-6">Documento</th>
                <th className="px-8 py-6">Contacto</th>
                <th className="px-8 py-6">Piel</th>
                <th className="px-8 py-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]/5">
              {loading ? (
                <tr><td colSpan={5} className="px-8 py-20 text-center">Cargando...</td></tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-[#5A5A40]/40 italic">
                    No se encontraron clientes.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-[#F5F2ED]/20 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-[#5A5A40]/10 rounded-full flex items-center justify-center text-[#5A5A40] font-bold">
                          {client.fullName?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-bold text-[#1a1a1a]">{client.fullName}</p>
                          <p className="text-xs text-[#5A5A40]/60">{client.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-sm text-[#5A5A40]">{client.documentId}</td>
                    <td className="px-8 py-6 text-sm text-[#5A5A40]">{client.phone}</td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 bg-[#F5F2ED] text-[#5A5A40] text-xs font-bold rounded-full capitalize">
                        {client.skinType}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => setSelectedClientForProfile(client)}
                          className="p-2 hover:bg-indigo-50 rounded-lg transition-colors text-indigo-600"
                          title="Ver Perfil"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => openModal(client)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(client.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-6 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-4xl rounded-[32px] p-10 shadow-2xl my-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-serif font-bold">{editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}</h2>
                <button onClick={closeModal} className="p-2 hover:bg-[#F5F2ED] rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Basic Info */}
                  <div className="space-y-6">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#5A5A40]/60 border-b pb-2">Información Básica</h3>
                    <div>
                      <label className="block text-xs font-bold text-[#5A5A40] mb-2">Nombre Completo *</label>
                      <input 
                        required
                        type="text" 
                        value={formData.fullName}
                        onChange={e => setFormData({...formData, fullName: e.target.value})}
                        className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A5A40] mb-2">Documento / ID *</label>
                      <input 
                        required
                        type="text" 
                        value={formData.documentId}
                        onChange={e => setFormData({...formData, documentId: e.target.value})}
                        className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#5A5A40] mb-2">Email *</label>
                        <input 
                          required
                          type="email" 
                          value={formData.email}
                          onChange={e => setFormData({...formData, email: e.target.value})}
                          className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#5A5A40] mb-2">Teléfono *</label>
                        <input 
                          required
                          type="tel" 
                          value={formData.phone}
                          onChange={e => setFormData({...formData, phone: e.target.value})}
                          className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A5A40] mb-2">Fecha de Nacimiento</label>
                      <input 
                        type="date" 
                        value={formData.birthDate}
                        onChange={e => setFormData({...formData, birthDate: e.target.value})}
                        className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                      />
                    </div>
                  </div>

                  {/* Medical & Skin Info */}
                  <div className="space-y-6">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-[#5A5A40]/60 border-b pb-2">Perfil Estético y Médico</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tipo de Piel</label>
                        <select 
                          value={formData.skinType}
                          onChange={e => setFormData({...formData, skinType: e.target.value as any})}
                          className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                        >
                          <option value="seca">Seca</option>
                          <option value="grasa">Grasa</option>
                          <option value="mixta">Mixta</option>
                          <option value="sensible">Sensible</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#5A5A40] mb-2">Tipo de Sangre</label>
                        <input 
                          type="text" 
                          value={formData.bloodType}
                          onChange={e => setFormData({...formData, bloodType: e.target.value})}
                          className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A5A40] mb-2">Alergias</label>
                      <input 
                        type="text" 
                        value={formData.allergies}
                        onChange={e => setFormData({...formData, allergies: e.target.value})}
                        className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                        placeholder="Ninguna"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A5A40] mb-2">Historial Médico</label>
                      <textarea 
                        value={formData.medicalHistory}
                        onChange={e => setFormData({...formData, medicalHistory: e.target.value})}
                        className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none h-24 resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Initial Body Measurements (Only for new clients) */}
                {!editingClient && (
                  <div className="space-y-6">
                    <button
                      type="button"
                      onClick={() => setShowMeasures(!showMeasures)}
                      className="flex items-center justify-between w-full text-sm font-bold uppercase tracking-widest text-[#5A5A40]/60 border-b pb-2 hover:text-[#5A5A40] transition-colors"
                    >
                      <span>Medidas Corporales Iniciales (Opcional)</span>
                      {showMeasures ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                    
                    <AnimatePresence>
                      {showMeasures && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="grid grid-cols-2 md:grid-cols-4 gap-4 overflow-hidden"
                        >
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Peso (kg)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.weight || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, weight: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Estatura (cm)</label>
                            <input
                              type="number"
                              min="0"
                              value={measuresData.height || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, height: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Cintura (cm)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.waist || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, waist: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Cadera (cm)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.hip || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, hip: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Abdomen (cm)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.abdomen || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, abdomen: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Muslo (cm)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.thigh || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, thigh: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#5A5A40] mb-2">Brazo (cm)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={measuresData.arm || ''}
                              onChange={(e) => setMeasuresData({ ...measuresData, arm: parseFloat(e.target.value) || 0 })}
                              className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none"
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#5A5A40] mb-2">Observaciones Generales</label>
                  <textarea 
                    value={formData.observations}
                    onChange={e => setFormData({...formData, observations: e.target.value})}
                    className="w-full px-6 py-3 bg-[#F5F2ED] rounded-2xl focus:ring-2 focus:ring-[#5A5A40]/20 outline-none h-24 resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-8">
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
                    {editingClient ? 'Actualizar Cliente' : 'Guardar Cliente'}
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
