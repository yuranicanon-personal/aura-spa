import React, { useState, useRef } from 'react';
import { User } from 'firebase/auth';
import { motion } from 'motion/react';
import { Camera, Upload, Sparkles, ChevronRight, Loader2, CheckCircle2, Info } from 'lucide-react';
import { analyzeFacialImage, simulateTreatment } from '../services/gemini';
import { cn } from '../lib/utils';

export default function FacialSimulator({ user }: { user: User }) {
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<string | null>(null);
  const [selectedSessions, setSelectedSessions] = useState(1);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setAnalysis(null);
        setSimulation(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    if (!image) return;
    setAnalyzing(true);
    try {
      const result = await analyzeFacialImage(image);
      setAnalysis(result);
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  const startSimulation = async () => {
    if (!image) return;
    setSimulating(true);
    try {
      const result = await simulateTreatment(image, "Facial Glow & Texture Improvement", selectedSessions);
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
          <h1 className="text-4xl font-serif text-[#1a1a1a] mb-2">Simulador Facial</h1>
          <p className="text-[#5A5A40]/60">Analiza y proyecta resultados faciales con precisión IA.</p>
        </div>
        {image && (
          <button 
            onClick={() => { setImage(null); setAnalysis(null); setSimulation(null); }}
            className="text-sm text-red-500 hover:underline"
          >
            Cambiar Imagen
          </button>
        )}
      </header>

      {!image ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="aspect-video bg-white border-2 border-dashed border-[#5A5A40]/20 rounded-[40px] flex flex-col items-center justify-center cursor-pointer hover:bg-[#5A5A40]/5 transition-colors group"
        >
          <div className="w-20 h-20 bg-[#F5F2ED] rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Camera className="w-8 h-8 text-[#5A5A40]" />
          </div>
          <p className="text-xl font-serif text-[#1a1a1a] mb-2">Captura o sube una foto</p>
          <p className="text-[#5A5A40]/60">Asegúrate de tener buena iluminación frontal.</p>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Left: Original & Controls */}
          <div className="space-y-8">
            <div className="relative aspect-[3/4] bg-black rounded-[32px] overflow-hidden shadow-2xl">
              <img src={image} className="w-full h-full object-cover" alt="Original" />
              <div className="absolute top-6 left-6 bg-black/40 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest">
                Original
              </div>
            </div>

            {!analysis && !analyzing && (
              <button 
                onClick={startAnalysis}
                className="w-full bg-[#5A5A40] text-white py-5 rounded-full font-bold flex items-center justify-center gap-3 hover:shadow-xl transition-all"
              >
                <Sparkles className="w-5 h-5" />
                Iniciar Análisis de Piel
              </button>
            )}

            {analyzing && (
              <div className="flex items-center justify-center gap-3 text-[#5A5A40] py-5">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="font-medium italic">Analizando texturas y condiciones...</span>
              </div>
            )}
          </div>

          {/* Right: Results & Simulation */}
          <div className="space-y-8">
            {analysis && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5"
              >
                <h3 className="text-xl font-serif font-bold mb-6 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  Resultados del Análisis
                </h3>
                <div className="space-y-6">
                  {Object.entries(analysis.scores || {}).map(([key, value]: [string, any]) => (
                    <div key={key}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="capitalize text-[#5A5A40]">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="font-bold">{value}%</span>
                      </div>
                      <div className="h-2 bg-[#F5F2ED] rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${value}%` }}
                          className={cn(
                            "h-full rounded-full",
                            value > 70 ? "bg-emerald-400" : value > 40 ? "bg-amber-400" : "bg-red-400"
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-6 bg-[#F5F2ED] rounded-2xl">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/60 mb-3 flex items-center gap-2">
                    <Info className="w-3 h-3" />
                    Tratamientos Recomendados
                  </h4>
                  <ul className="space-y-2">
                    {(analysis.recommendations || []).map((rec: string, i: number) => (
                      <li key={i} className="text-sm text-[#1a1a1a] flex items-center gap-2">
                        <div className="w-1 h-1 bg-[#5A5A40] rounded-full" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

            {analysis && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-8 rounded-[32px] shadow-sm border border-[#1a1a1a]/5"
              >
                <h3 className="text-xl font-serif font-bold mb-6">Simulación Progresiva</h3>
                <div className="flex gap-4 mb-8">
                  {[1, 3, 6].map(s => (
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
                      {s} Sesión{s > 1 ? 'es' : ''}
                    </button>
                  ))}
                </div>

                {!simulation && !simulating && (
                  <button 
                    onClick={startSimulation}
                    className="w-full border-2 border-[#5A5A40] text-[#5A5A40] py-4 rounded-full font-bold hover:bg-[#5A5A40] hover:text-white transition-all"
                  >
                    Generar Simulación
                  </button>
                )}

                {simulating && (
                  <div className="flex items-center justify-center gap-3 text-[#5A5A40] py-4">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm italic">Generando proyección visual...</span>
                  </div>
                )}

                {simulation && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="relative aspect-[3/4] bg-black rounded-[24px] overflow-hidden shadow-xl"
                  >
                    <img src={simulation} className="w-full h-full object-cover" alt="Simulation" />
                    <div className="absolute top-4 left-4 bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                      Proyección {selectedSessions} Sesión{selectedSessions > 1 ? 'es' : ''}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
