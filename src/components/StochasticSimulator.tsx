import React, { useState } from 'react';
import { AnalysisResult, PredictionStrategy, SimulationMetrics } from '../types';
import { generateGames, runStochasticSimulation } from '../utils/analysisLogic';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Play, Calculator, Target, TrendingUp, AlertTriangle } from 'lucide-react';

interface StochasticSimulatorProps {
  analysis: AnalysisResult | null;
}

export const StochasticSimulator: React.FC<StochasticSimulatorProps> = ({ analysis }) => {
  const [gameCount, setGameCount] = useState(5);
  const [strategy, setStrategy] = useState<PredictionStrategy>('genetic-algorithm');
  const [isSimulating, setIsSimulating] = useState(false);
  const [metrics, setMetrics] = useState<SimulationMetrics | null>(null);

  const handleSimulate = () => {
    if (!analysis) return;
    setIsSimulating(true);

    // 1. Generate Games
    // We generate a fresh batch to test
    setTimeout(() => {
      const games = generateGames(analysis, strategy, gameCount);
      
      // 2. Run Simulation
      const result = runStochasticSimulation(analysis.stats, games, 10000);
      setMetrics(result);
      setIsSimulating(false);
    }, 500); // Async simulation
  };

  const chartData = metrics ? [
    { name: '11 Pontos', prob: (metrics.matches11 / metrics.totalSimulations) * 100, count: metrics.matches11, color: '#94a3b8' },
    { name: '12 Pontos', prob: (metrics.matches12 / metrics.totalSimulations) * 100, count: metrics.matches12, color: '#60a5fa' },
    { name: '13 Pontos', prob: (metrics.matches13 / metrics.totalSimulations) * 100, count: metrics.matches13, color: '#818cf8' },
    { name: '14 Pontos', prob: (metrics.matches14 / metrics.totalSimulations) * 100, count: metrics.matches14, color: '#34d399' },
    { name: '15 Pontos', prob: (metrics.matches15 / metrics.totalSimulations) * 100, count: metrics.matches15, color: '#fbbf24' },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Calculator className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-800">Simulador de Probabilidade Real (Monte Carlo)</h2>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-slate-700 mb-2">Estratégia dos Jogos</label>
              <select 
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as PredictionStrategy)}
                className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="genetic-algorithm">🧬 Algoritmo Genético</option>
                <option value="combo-noise-filter">🎯 Combo 1: Filtro de Ruído</option>
                <option value="combo-trend-flow">🌊 Combo 2: Fluxo de Tendência</option>
                <option value="combo-stochastic-stability">🛡️ Combo 3: Estabilidade Estocástica</option>
              </select>
            </div>
            <div className="w-full md:w-32">
              <label className="block text-sm font-medium text-slate-700 mb-2">Qtd. Jogos</label>
              <select 
                value={gameCount}
                onChange={(e) => setGameCount(Number(e.target.value))}
                className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="1">1 Jogo</option>
                <option value="5">5 Jogos</option>
                <option value="10">10 Jogos</option>
                <option value="20">20 Jogos</option>
              </select>
            </div>
            <button
              onClick={handleSimulate}
              disabled={!analysis || isSimulating}
              className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSimulating ? 'Simulando...' : 'Executar 10.000 Cenários'}
              {!isSimulating && <Play className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            A simulação gera 10.000 sorteios hipotéticos baseados na distribuição de frequência atual (2026).
          </p>
        </div>

        {metrics && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            {/* Executive Summary */}
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg mb-6 flex items-start gap-3">
              <Target className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <h4 className="font-bold text-indigo-900 text-sm uppercase tracking-wide mb-1">Resumo Executivo</h4>
                <p className="text-indigo-800 text-sm leading-relaxed">
                  Com base em <span className="font-bold">10.000 simulações</span> de cenários futuros, seu grupo de {gameCount} jogos tem uma eficiência de <span className="font-bold text-lg">{metrics.efficiencyScore.toFixed(4)}%</span> para premiações superiores a 13 pontos.
                </p>
              </div>
            </div>

            {/* Chart */}
            <div className="h-[300px] w-full mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(val) => `${val}%`} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg">
                            <p className="font-bold text-slate-700">{data.name}</p>
                            <p className="text-indigo-600 font-semibold">{data.prob.toFixed(2)}%</p>
                            <p className="text-xs text-slate-500">{data.count} ocorrências</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="prob" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
              {chartData.map((d) => (
                <div key={d.name} className="bg-slate-50 p-2 rounded border border-slate-100">
                  <div className="text-xs text-slate-500">{d.name}</div>
                  <div className="font-bold text-slate-800">{d.prob.toFixed(2)}%</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
