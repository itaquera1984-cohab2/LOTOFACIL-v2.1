import React, { useState } from 'react';
import { LotteryDraw, BacktestResult, AnalysisResult } from '../types';
import { performBacktest, performFullAnalysis } from '../utils/analysisLogic';
import { History, Play, CheckCircle, XCircle, Calculator } from 'lucide-react';
import { StochasticSimulator } from './StochasticSimulator';
import { cn } from '../lib/utils';

interface BacktestPanelProps {
  allDraws: LotteryDraw[];
}

export const BacktestPanel: React.FC<BacktestPanelProps> = ({ allDraws }) => {
  const [activeTab, setActiveTab] = useState<'historical' | 'stochastic'>('historical');
  const [results, setResults] = useState<BacktestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [testCount, setTestCount] = useState(10);

  // We need an analysis object for the simulator. 
  // We can generate it from allDraws on the fly or pass it down.
  // Since BacktestPanel is usually for "allDraws", let's generate a full analysis of current state for the simulator.
  const currentAnalysis = React.useMemo(() => {
    return allDraws.length > 0 ? performFullAnalysis(allDraws) : null;
  }, [allDraws]);

  const handleRunBacktest = () => {
    setIsRunning(true);
    setTimeout(() => {
      const res = performBacktest(allDraws, testCount);
      setResults(res);
      setIsRunning(false);
    }, 500);
  };

  const averageMatches = results.length > 0 
    ? (results.reduce((acc, r) => acc + r.matches, 0) / results.length).toFixed(2)
    : '0.00';

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('historical')}
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
            activeTab === 'historical' 
              ? "border-indigo-600 text-indigo-600" 
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <History className="w-4 h-4" />
          Validação Histórica
        </button>
        <button
          onClick={() => setActiveTab('stochastic')}
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
            activeTab === 'stochastic' 
              ? "border-indigo-600 text-indigo-600" 
              : "border-transparent text-slate-500 hover:text-slate-700"
          )}
        >
          <Calculator className="w-4 h-4" />
          Simulador de Probabilidade Real
        </button>
      </div>

      {activeTab === 'stochastic' ? (
        <StochasticSimulator analysis={currentAnalysis} />
      ) : (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                Validação Histórica (Backtesting)
              </h2>
              <p className="text-sm text-slate-500">
                Simule o desempenho do modelo nos últimos concursos.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select 
                value={testCount}
                onChange={(e) => setTestCount(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="5">Últimos 5</option>
                <option value="10">Últimos 10</option>
                <option value="20">Últimos 20</option>
                <option value="50">Últimos 50</option>
              </select>
              <button
                onClick={handleRunBacktest}
                disabled={isRunning || allDraws.length < testCount}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isRunning ? 'Simulando...' : 'Executar Teste'}
                {!isRunning && <Play className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {results.length > 0 && (
            <div className="animate-in fade-in slide-in-from-bottom-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Média de Acertos</div>
                  <div className="text-2xl font-black text-slate-800">{averageMatches}</div>
                  <div className="text-xs text-slate-500">em 15 números</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Melhor Resultado</div>
                  <div className="text-2xl font-black text-green-600">
                    {Math.max(...results.map(r => r.matches))}
                  </div>
                  <div className="text-xs text-slate-500">acertos</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Pior Resultado</div>
                  <div className="text-2xl font-black text-red-600">
                    {Math.min(...results.map(r => r.matches))}
                  </div>
                  <div className="text-xs text-slate-500">acertos</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Concurso</th>
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3 text-center">Acertos</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {results.slice().reverse().map((res) => (
                      <tr key={res.drawId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-slate-600">#{res.drawId}</td>
                        <td className="px-4 py-3 text-slate-500">{res.date}</td>
                        <td className="px-4 py-3 text-center font-bold text-lg">
                          <span className={
                            res.matches >= 11 ? "text-green-600" :
                            res.matches >= 9 ? "text-yellow-600" : "text-red-400"
                          }>
                            {res.matches}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {res.matches >= 11 ? (
                            <span className="inline-flex items-center gap-1 text-green-600 font-medium text-xs bg-green-50 px-2 py-1 rounded-full">
                              <CheckCircle className="w-3 h-3" /> Lucro
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 font-medium text-xs bg-slate-50 px-2 py-1 rounded-full">
                              <XCircle className="w-3 h-3" /> Prejuízo
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
