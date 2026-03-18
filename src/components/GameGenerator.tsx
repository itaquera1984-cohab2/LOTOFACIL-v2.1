import React, { useState } from 'react';
import { AnalysisResult, PredictionStrategy } from '../types';
import { generateGames } from '../utils/analysisLogic';
import { Dna, Download, ListPlus, Copy, Check } from 'lucide-react';
import { cn } from '../lib/utils';

interface GameGeneratorProps {
  analysis: AnalysisResult | null;
}

export const GameGenerator: React.FC<GameGeneratorProps> = ({ analysis }) => {
  const [strategy, setStrategy] = useState<PredictionStrategy>('genetic-algorithm');
  const [quantity, setQuantity] = useState(10);
  const [generatedGames, setGeneratedGames] = useState<number[][]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleGenerate = () => {
    if (!analysis) return;
    setIsGenerating(true);
    
    // Small delay to allow UI to update
    setTimeout(() => {
      const games = generateGames(analysis, strategy, quantity);
      setGeneratedGames(games);
      setIsGenerating(false);
    }, 500);
  };

  const copyGame = (game: number[], index: number) => {
    navigator.clipboard.writeText(game.join(' '));
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const downloadCSV = () => {
    if (generatedGames.length === 0) return;
    const csvContent = "data:text/csv;charset=utf-8," 
      + generatedGames.map(g => g.join(';')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `jogos_gerados_${strategy}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-2">
        <ListPlus className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-semibold text-slate-800">Gerador de Jogos em Lote</h2>
      </div>

      <div className="p-6">
        <div className="flex flex-col md:flex-row gap-4 items-end mb-6">
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium text-slate-700 mb-2">Estratégia</label>
            <select 
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as PredictionStrategy)}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="genetic-algorithm">🧬 Algoritmo Genético (Premium)</option>
              <option value="combo-noise-filter">🎯 Combo 1: Filtro de Ruído</option>
              <option value="combo-trend-flow">🌊 Combo 2: Fluxo de Tendência</option>
              <option value="combo-stochastic-stability">🛡️ Combo 3: Estabilidade Estocástica</option>
              <option value="frequency">📊 Frequência Simples</option>
              <option value="ml">🤖 Machine Learning</option>
            </select>
          </div>

          <div className="w-full md:w-32">
            <label className="block text-sm font-medium text-slate-700 mb-2">Quantidade</label>
            <input 
              type="number" 
              min="1" 
              max="100" 
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value))}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={!analysis || isGenerating}
            className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
            ) : (
              <Dna className="w-4 h-4" />
            )}
            Gerar Jogos
          </button>
        </div>

        {generatedGames.length > 0 && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-slate-700">Jogos Gerados ({generatedGames.length})</h3>
              <button 
                onClick={downloadCSV}
                className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium"
              >
                <Download className="w-4 h-4" /> Exportar CSV
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2">
              {generatedGames.map((game, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between group hover:border-indigo-300 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400 w-6">#{idx + 1}</span>
                    <div className="flex flex-wrap gap-1">
                      {game.map(n => (
                        <span key={n} className="w-6 h-6 rounded-full bg-white text-slate-700 text-xs font-bold flex items-center justify-center border border-slate-200">
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button 
                    onClick={() => copyGame(game, idx)}
                    className="text-slate-400 hover:text-indigo-600 p-1.5 rounded-md hover:bg-white transition-all"
                    title="Copiar Jogo"
                  >
                    {copiedIndex === idx ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
