import React, { useState } from 'react';
import { Brain, Zap, TrendingUp, Activity, Dna, Target, BarChart2, Layers, Users, Sparkles, Copy, Check, ShieldAlert, Award } from 'lucide-react';
import { AnalysisResult, PredictionStrategy, LotteryDraw } from '../types';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '../lib/utils';
import { QuantumOptimizer } from './QuantumOptimizer';

interface PredictionControlPanelProps {
  onGenerate: (strategy: PredictionStrategy) => void;
  lastResult: AnalysisResult | null;
  isGenerating: boolean;
  draws: LotteryDraw[];
}

export const PredictionControlPanel: React.FC<PredictionControlPanelProps> = ({ 
  onGenerate, 
  lastResult,
  isGenerating,
  draws
}) => {
  const [activeStrategy, setActiveStrategy] = useState<PredictionStrategy | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = (strategy: PredictionStrategy) => {
    setActiveStrategy(strategy);
    onGenerate(strategy);
    setCopied(false);
  };

  const copyToClipboard = () => {
    if (!lastResult?.prediction) return;
    navigator.clipboard.writeText(lastResult.prediction.join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const radarData = lastResult?.radarStats ? [
    { subject: 'Frequência', A: lastResult.radarStats.frequency, fullMark: 100 },
    { subject: 'Tendência', A: lastResult.radarStats.trend, fullMark: 100 },
    { subject: 'Simetria', A: lastResult.radarStats.symmetry, fullMark: 100 },
    { subject: 'Score ML', A: lastResult.radarStats.score, fullMark: 100 },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Strategy Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Super Combos */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800">Super Combos (Interseção)</h3>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => handleGenerate('combo-noise-filter')}
              disabled={isGenerating}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-all group",
                activeStrategy === 'combo-noise-filter' 
                  ? "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300" 
                  : "border-slate-200 hover:border-indigo-300 hover:bg-indigo-50"
              )}
            >
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700 group-hover:text-indigo-700">Combo 1: Filtro de Ruído</span>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">ML + Qui-Quadrado</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Refina a predição removendo outliers estatísticos.</p>
            </button>

            <button
              onClick={() => handleGenerate('combo-trend-flow')}
              disabled={isGenerating}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-all group",
                activeStrategy === 'combo-trend-flow' 
                  ? "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300" 
                  : "border-slate-200 hover:border-indigo-300 hover:bg-indigo-50"
              )}
            >
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700 group-hover:text-indigo-700">Combo 2: Fluxo de Tendência</span>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">Bayes + Markov</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Captura padrões de transição recentes.</p>
            </button>

            <button
              onClick={() => handleGenerate('combo-stochastic-stability')}
              disabled={isGenerating}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-all group",
                activeStrategy === 'combo-stochastic-stability' 
                  ? "bg-indigo-50 border-indigo-300 ring-1 ring-indigo-300" 
                  : "border-slate-200 hover:border-indigo-300 hover:bg-indigo-50"
              )}
            >
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700 group-hover:text-indigo-700">Combo 3: Estabilidade Estocástica</span>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">Monte Carlo + Gaps</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Simulação massiva com filtro de risco.</p>
            </button>
          </div>
        </div>

        {/* Premium & Standard */}
        <div className="space-y-6">
          {/* Premium Mode */}
          <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-5 rounded-xl text-white shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
            <div className="flex items-center gap-2 mb-4 relative z-10">
              <Dna className="w-5 h-5 text-white" />
              <h3 className="font-bold">Modo Premium</h3>
            </div>
            <button
              onClick={() => handleGenerate('genetic-algorithm')}
              disabled={isGenerating}
              className={cn(
                "w-full bg-white/20 hover:bg-white/30 border border-white/30 backdrop-blur-sm p-4 rounded-lg transition-all text-left relative z-10",
                activeStrategy === 'genetic-algorithm' && "ring-2 ring-white bg-white/30"
              )}
            >
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-lg">🧬 Algoritmo Genético</span>
                <span className="text-xs bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded font-bold">ALPHA</span>
              </div>
              <p className="text-xs text-indigo-100">Evolução de 50 gerações para encontrar o 'Indivíduo Alfa'.</p>
            </button>
          </div>

          {/* Standard Models (Compact) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-3 text-sm uppercase tracking-wider">Modelos Individuais</h3>
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => handleGenerate('ml')} 
                className={cn("p-2 text-xs border rounded hover:bg-slate-50", activeStrategy === 'ml' && "bg-indigo-50 border-indigo-300 text-indigo-700")}
              >
                Machine Learning
              </button>
              <button 
                onClick={() => handleGenerate('bayes')} 
                className={cn("p-2 text-xs border rounded hover:bg-slate-50", activeStrategy === 'bayes' && "bg-indigo-50 border-indigo-300 text-indigo-700")}
              >
                Bayes
              </button>
              <button 
                onClick={() => handleGenerate('monte-carlo')} 
                className={cn("p-2 text-xs border rounded hover:bg-slate-50", activeStrategy === 'monte-carlo' && "bg-indigo-50 border-indigo-300 text-indigo-700")}
              >
                Monte Carlo
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Result Display with Radar */}
      {lastResult && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-xl border border-indigo-100 shadow-lg overflow-hidden">
            <div className="bg-indigo-50/50 px-6 py-4 border-b border-indigo-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-indigo-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  Resultado da Predição
                </h3>
                <p className="text-sm text-indigo-600 mt-1">{lastResult.explanation}</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-indigo-600">{lastResult.confidence}%</div>
                <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Confiança</div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Numbers Grid */}
              <div className="md:col-span-2">
                <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Dezenas Sugeridas</h4>
                <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                  {lastResult.prediction.map((num) => (
                    <div 
                      key={num}
                      className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-lg flex items-center justify-center shadow-md transform hover:scale-110 transition-transform cursor-default"
                    >
                      {num.toString().padStart(2, '0')}
                    </div>
                  ))}
                </div>
                
                {/* Action Buttons */}
                <div className="mt-8 flex gap-3">
                  <button 
                    onClick={copyToClipboard}
                    className="flex-1 bg-slate-800 text-white py-2 rounded-lg font-medium hover:bg-slate-900 transition-colors flex items-center justify-center gap-2"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copiado!' : 'Copiar Jogo'}
                  </button>
                </div>
              </div>

              {/* Radar Chart */}
              <div className="flex flex-col items-center justify-center bg-slate-50 rounded-xl p-4 border border-slate-100">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <BarChart2 className="w-3 h-3" /> Radar de Assertividade
                </h4>
                <div className="w-full h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar
                        name="Assertividade"
                        dataKey="A"
                        stroke="#6366f1"
                        strokeWidth={2}
                        fill="#818cf8"
                        fillOpacity={0.5}
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ color: '#4f46e5', fontWeight: 600 }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quantum Optimizer Module */}
      <QuantumOptimizer draws={draws} />
    </div>
  );
};
