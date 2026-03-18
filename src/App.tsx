import React, { useState, useEffect } from 'react';
import { DataIngestion } from './components/DataIngestion';
import { AnalysisDashboard } from './components/AnalysisDashboard';
import { PredictionControlPanel } from './components/PredictionControlPanel';
import { BacktestPanel } from './components/BacktestPanel';
import { GameGenerator } from './components/GameGenerator';
import { LotteryDraw, AnalysisResult, PredictionStrategy, PredictionResult, LotteryStats } from './types';
import { performFullAnalysis, getPredictionByStrategy } from './utils/analysisLogic';
import { Activity, Database, TrendingUp, BarChart2, History, Dna, LayoutDashboard, Table as TableIcon } from 'lucide-react';
import { cn } from './lib/utils';

function App() {
  const [draws, setDraws] = useState<LotteryDraw[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'analysis' | 'backtest' | 'generator'>('analysis');

  // Load initial data
  useEffect(() => {
    // In a real app, this would fetch from the API
    // For now, we rely on DataIngestion to set the draws
  }, []);

  const stats: LotteryStats = {
    totalDraws: draws.length,
    lastDrawId: draws.length > 0 ? Math.max(...draws.map(d => d.id)) : null,
    startDate: draws.length > 0 ? draws[0].date : null,
    endDate: draws.length > 0 ? draws[draws.length - 1].date : null,
  };

  const handleDataUpdate = (newDraws: LotteryDraw[]) => {
    // Sort by ID ascending
    const sorted = [...newDraws].sort((a, b) => a.id - b.id);
    setDraws(sorted);
    
    if (sorted.length > 0) {
      const result = performFullAnalysis(sorted);
      setAnalysis(result);
    }
  };

  const handleGeneratePrediction = async (strategy: PredictionStrategy) => {
    if (!analysis) return;
    
    setIsGenerating(true);
    
    // Simulate async processing for better UX
    setTimeout(() => {
      const result = getPredictionByStrategy(analysis, strategy);
      setPredictionResult(result);
      setIsGenerating(false);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Lottery AI <span className="text-slate-400 font-normal text-sm ml-1">v2.0</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-1">
              <Database className="w-4 h-4" />
              <span>{draws.length} Concursos</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Data Ingestion Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in slide-in-from-top-4 duration-500">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-500" />
              Base de Dados
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Carregue os resultados para alimentar os modelos de IA.
            </p>
          </div>
          <div className="p-6 bg-slate-50/50">
            <DataIngestion onDataLoaded={handleDataUpdate} currentStats={stats} />
          </div>
        </section>

        {/* Prediction Section */}
        {analysis && (
          <section className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 delay-100">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-6 h-6 text-indigo-600" />
              <h2 className="text-2xl font-bold text-slate-800">Painel de Predição Avançada</h2>
            </div>
            
            <PredictionControlPanel 
              onGenerate={handleGeneratePrediction}
              lastResult={predictionResult}
              isGenerating={isGenerating}
              draws={draws}
            />
          </section>
        )}

        {/* Bottom Section: Tabs for Deep Dive & Backtest */}
        {analysis && (
          <div className="space-y-6 animate-in fade-in duration-500 delay-200">
            <div className="flex border-b border-slate-200 bg-white rounded-t-xl px-2 sticky top-16 z-10 shadow-sm overflow-x-auto">
              <button
                onClick={() => setActiveTab('analysis')}
                className={cn(
                  "flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  activeTab === 'analysis' 
                    ? "border-indigo-600 text-indigo-600" 
                    : "border-transparent text-slate-500 hover:text-slate-700"
                )}
              >
                <BarChart2 className="w-4 h-4" />
                Análise Detalhada
              </button>
              <button
                onClick={() => setActiveTab('generator')}
                className={cn(
                  "flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  activeTab === 'generator' 
                    ? "border-indigo-600 text-indigo-600" 
                    : "border-transparent text-slate-500 hover:text-slate-700"
                )}
              >
                <Dna className="w-4 h-4" />
                Gerador em Lote
              </button>
              <button
                onClick={() => setActiveTab('backtest')}
                className={cn(
                  "flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  activeTab === 'backtest' 
                    ? "border-indigo-600 text-indigo-600" 
                    : "border-transparent text-slate-500 hover:text-slate-700"
                )}
              >
                <History className="w-4 h-4" />
                Backtesting (Validação)
              </button>
            </div>

            <div className="min-h-[400px]">
              {activeTab === 'analysis' && <AnalysisDashboard analysis={analysis} />}
              {activeTab === 'generator' && <GameGenerator analysis={analysis} />}
              {activeTab === 'backtest' && <BacktestPanel allDraws={draws} />}
            </div>
          </div>
        )}

        {/* Data Preview / Table */}
        {draws.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-8">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TableIcon className="w-5 h-5 text-slate-500" />
                <h2 className="text-lg font-semibold text-slate-800">Base de Dados (DataFrame)</h2>
              </div>
              <span className="text-xs font-mono bg-slate-200 text-slate-600 px-2 py-1 rounded">
                {draws.length} rows × 17 columns
              </span>
            </div>
            
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 w-24 bg-slate-50">Concurso</th>
                    <th className="px-6 py-3 w-32 bg-slate-50">Data</th>
                    <th className="px-6 py-3 bg-slate-50">Dezenas Sorteadas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {draws.slice().reverse().map((draw) => (
                    <tr key={draw.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3 font-mono font-medium text-slate-700">#{draw.id}</td>
                      <td className="px-6 py-3 text-slate-500">{draw.date}</td>
                      <td className="px-6 py-3">
                        <div className="flex gap-1 flex-wrap">
                          {draw.numbers.map((num) => (
                            <span 
                              key={num}
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold border border-slate-200"
                            >
                              {num}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {draws.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <LayoutDashboard className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>Aguardando carga de dados para iniciar análises...</p>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;
