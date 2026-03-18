import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { generateGames } from '../utils/analysisLogic';
import { Download, Dices, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';

interface PredictionGeneratorProps {
  analysis: AnalysisResult;
}

export const PredictionGenerator: React.FC<PredictionGeneratorProps> = ({ analysis }) => {
  const [gameCount, setGameCount] = useState(5);
  const [generatedGames, setGeneratedGames] = useState<number[][]>([]);

  const handleGenerate = () => {
    const games = generateGames(analysis, gameCount);
    setGeneratedGames(games);
  };

  const handleDownload = () => {
    if (generatedGames.length === 0) return;

    const wsData = generatedGames.map((game, idx) => ({
      'Jogo': idx + 1,
      'Dezenas': game.join(', '),
      ...game.reduce((acc, num, i) => ({ ...acc, [`D${i+1}`]: num }), {})
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jogos Gerados");
    XLSX.writeFile(wb, "jogos_loteria_15_25.xlsx");
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-2">
        <Dices className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-semibold text-slate-800">Gerador de Apostas Preditivas</h2>
      </div>

      <div className="p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-end mb-6">
          <div className="w-full sm:w-48">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Quantidade de Jogos
            </label>
            <select
              value={gameCount}
              onChange={(e) => setGameCount(Number(e.target.value))}
              className="w-full rounded-lg border-slate-300 border p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value={1}>1 Jogo</option>
              <option value={5}>5 Jogos</option>
              <option value={10}>10 Jogos</option>
              <option value={20}>20 Jogos</option>
              <option value={50}>50 Jogos</option>
            </select>
          </div>
          
          <button
            onClick={handleGenerate}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
          >
            <Dices className="w-4 h-4" />
            Gerar Jogos
          </button>

          {generatedGames.length > 0 && (
            <button
              onClick={handleDownload}
              className="bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center gap-2 ml-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Baixar Excel
            </button>
          )}
        </div>

        {generatedGames.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2">
            {generatedGames.map((game, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jogo {idx + 1}</span>
                <div className="flex gap-1 flex-wrap justify-end">
                  {game.map(num => (
                    <span 
                      key={num}
                      className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white text-slate-700 text-xs font-bold border border-slate-200 shadow-sm"
                    >
                      {num}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
