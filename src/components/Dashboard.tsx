import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  Sparkles,
  ArrowUpRight,
  Clock,
  ClipboardList,
  Megaphone
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function Dashboard({ user }: { user: User }) {
  const [stats, setStats] = useState({
    clients: 0,
    appointments: 0,
    treatments: 0,
    campaigns: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const qClients = query(collection(db, 'clients'), where('spaId', '==', user.uid));
        const qAppointments = query(collection(db, 'appointments'), where('spaId', '==', user.uid));
        const qTreatments = query(collection(db, 'treatments'), where('spaId', '==', user.uid));
        const qCampaigns = query(collection(db, 'campaigns'), where('spaId', '==', user.uid));

        const fetchCount = async (q: any) => {
          try {
            const snap = await getDocs(q);
            return snap.size;
          } catch (e) {
            console.error("Error fetching count:", e);
            return 0;
          }
        };

        const [clients, appointments, treatments, campaigns] = await Promise.all([
          fetchCount(qClients),
          fetchCount(qAppointments),
          fetchCount(qTreatments),
          fetchCount(qCampaigns)
        ]);

        setStats({
          clients,
          appointments,
          treatments,
          campaigns
        });
        setLoading(false);
      } catch (error) {
        console.error("Error fetching stats:", error);
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  const cards = [
    { label: 'Clientes Totales', value: stats.clients, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Citas Programadas', value: stats.appointments, icon: Calendar, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Servicios Activos', value: stats.treatments, icon: ClipboardList, color: 'bg-amber-50 text-amber-600' },
    { label: 'Campañas Corriendo', value: stats.campaigns, icon: Megaphone, color: 'bg-purple-50 text-purple-600' },
  ];

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Bienvenido, {user.displayName?.split(' ')[0]}</h1>
        <p className="text-[#5A5A40]/60">Aquí tienes un resumen de tu spa para hoy.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5 flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-medium text-[#5A5A40]/60 mb-1">{card.label}</p>
              <p className="text-3xl font-bold text-[#1a1a1a]">{loading ? '...' : card.value}</p>
            </div>
            <div className={cn("p-4 rounded-2xl", card.color)}>
              <card.icon className="w-6 h-6" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity Placeholder */}
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-serif font-bold text-[#1a1a1a]">Actividad Reciente</h2>
            <button className="text-sm text-[#5A5A40] hover:underline flex items-center gap-1">
              Ver todo <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-6">
            <p className="text-[#5A5A40]/40 italic text-center py-10">Consulta los módulos correspondientes para ver la actividad detallada.</p>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-[#5A5A40] p-8 rounded-[32px] shadow-xl text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-serif font-bold mb-4">AuraSpa Insights</h2>
            <p className="text-white/80 mb-8 leading-relaxed">
              "Basado en tus últimos análisis faciales, el 40% de tus clientes nuevos podrían beneficiarse de un tratamiento de Hidratación Glow este mes."
            </p>
            <button className="bg-white text-[#5A5A40] px-8 py-3 rounded-full font-bold text-sm hover:bg-white/90 transition-colors">
              Ver Recomendaciones
            </button>
          </div>
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
        </div>
      </div>
    </div>
  );
}
