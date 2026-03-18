import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle2, Database, RefreshCw, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { LotteryDraw, LotteryStats } from '../types';
import { cn } from '../lib/utils';

interface DataIngestionProps {
  onDataLoaded: (data: LotteryDraw[]) => void;
  currentStats: LotteryStats;
}

export const DataIngestion: React.FC<DataIngestionProps> = ({ onDataLoaded, currentStats }) => {
  const [inputType, setInputType] = useState<'file' | 'text'>('file');
  const [textInput, setTextInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load data from API on mount
  React.useEffect(() => {
    fetchDataFromApi();
  }, []);

  const fetchDataFromApi = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/draws');
      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      if (data.length > 0) {
        onDataLoaded(data);
      }
    } catch (err) {
      console.error(err);
      // Don't show error on initial load if empty
    } finally {
      setIsLoading(false);
    }
  };

  const syncDataToApi = async (newDraws: LotteryDraw[]) => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/draws', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDraws)
      });
      
      if (!response.ok) throw new Error('Failed to sync data');
      
      const result = await response.json();
      onDataLoaded(result.data);
      setSuccessMsg(result.message);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError('Erro ao salvar no banco de dados. Verifique a conexão.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearDatabase = async () => {
    if (!window.confirm('Tem certeza que deseja limpar o banco de dados? Isso reiniciará para a base fixa de 2026.')) {
      return;
    }

    try {
      setIsLoading(true);
      const response = await fetch('/api/draws', {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to clear data');
      
      const result = await response.json();
      onDataLoaded(result.data);
      setSuccessMsg(result.message);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError('Erro ao limpar o banco de dados.');
    } finally {
      setIsLoading(false);
    }
  };

  const parseAndValidate = (rawData: any[]): LotteryDraw[] => {
    const validDraws: LotteryDraw[] = [];

    rawData.forEach((row, index) => {
      let id: number = 0;
      let date: string = '';
      let numbers: number[] = [];

      if (typeof row === 'object') {
        const idKey = Object.keys(row).find(k => k.toLowerCase().includes('concurso') || k.toLowerCase().includes('id'));
        if (idKey) id = parseInt(row[idKey]);

        const dateKey = Object.keys(row).find(k => k.toLowerCase().includes('data'));
        if (dateKey) date = row[dateKey];

        const numberKeys = Object.keys(row).filter(k => {
          const val = row[k];
          return typeof val === 'number' && val >= 1 && val <= 25 && !k.toLowerCase().includes('concurso') && !k.toLowerCase().includes('id');
        });
        
        const numbersStringKey = Object.keys(row).find(k => k.toLowerCase().includes('dezenas') || k.toLowerCase().includes('numeros'));
        
        if (numbersStringKey && typeof row[numbersStringKey] === 'string') {
             const parts = row[numbersStringKey].split(/[\s,-]+/).map((s: string) => parseInt(s.trim())).filter((n: number) => !isNaN(n));
             numbers = parts;
        } else if (numberKeys.length >= 15) {
             numbers = numberKeys.slice(0, 15).map(k => parseInt(row[k]));
        }
      }

      const uniqueNumbers = new Set(numbers);
      if (uniqueNumbers.size !== 15) return;
      
      const outOfRange = numbers.some(n => n < 1 || n > 25);
      if (outOfRange) return;

      if (!id) id = (currentStats.lastDrawId || 0) + index + 1;
      if (!date) date = new Date().toLocaleDateString('pt-BR');

      validDraws.push({
        id,
        date,
        numbers: numbers.sort((a: number, b: number) => a - b)
      });
    });

    return validDraws;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        const parsed = parseAndValidate(data);
        if (parsed.length === 0) {
          setError('Nenhum concurso válido encontrado no arquivo. Verifique o formato (15 números entre 1-25).');
        } else {
          setError(null);
          syncDataToApi(parsed);
        }
      } catch (err) {
        setError('Erro ao ler arquivo. Certifique-se que é um Excel ou CSV válido.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleTextUpload = () => {
    if (!textInput.trim()) return;

    const lines = textInput.trim().split('\n');
    const parsed: LotteryDraw[] = [];

    lines.forEach((line, idx) => {
      const parts = line.trim().split(/[\s,\t-]+/);
      const numbers = parts.map((p: string) => parseInt(p)).filter((n: number) => !isNaN(n) && n >= 1 && n <= 25);
      const unique = Array.from(new Set(numbers)) as number[];
      
      if (unique.length >= 15) {
        const finalNumbers = unique.slice(0, 15).sort((a: number, b: number) => a - b);
        
        let id = (currentStats.lastDrawId || 0) + idx + 1;
        const potentialId = parseInt(parts[0]);
        if (!isNaN(potentialId) && potentialId > 1000) {
            id = potentialId;
        }

        parsed.push({
          id,
          date: new Date().toLocaleDateString('pt-BR'),
          numbers: finalNumbers
        });
      }
    });

    if (parsed.length === 0) {
      setError('Nenhuma linha válida identificada. Cole 15 números por linha.');
    } else {
      setError(null);
      syncDataToApi(parsed);
      setTextInput('');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-800">Carga de Dados Históricos</h2>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-600 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                Total de Concursos em Memória: <strong>{currentStats.totalDraws}</strong>
            </div>
            <button 
                onClick={fetchDataFromApi}
                disabled={isLoading}
                className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                title="Recarregar do Banco de Dados"
            >
                <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
            </button>
            <button 
                onClick={clearDatabase}
                disabled={isLoading}
                className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                title="Limpar Banco de Dados"
            >
                <Trash2 className="w-4 h-4" />
            </button>
        </div>
      </div>

      <div className="p-6">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setInputType('file')}
            className={cn(
              "flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-all flex items-center justify-center gap-2",
              inputType === 'file'
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 hover:border-slate-300 text-slate-600"
            )}
          >
            <Upload className="w-4 h-4" />
            Upload Excel/CSV
          </button>
          <button
            onClick={() => setInputType('text')}
            className={cn(
              "flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-all flex items-center justify-center gap-2",
              inputType === 'text'
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 hover:border-slate-300 text-slate-600"
            )}
          >
            <FileText className="w-4 h-4" />
            Colar Texto
          </button>
        </div>

        <div className="min-h-[120px]">
          {inputType === 'file' ? (
            <div 
              className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".xlsx,.xls,.csv" 
                onChange={handleFileUpload}
              />
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-slate-600 font-medium">Clique para selecionar arquivo</p>
              <p className="text-slate-400 text-sm mt-1">Suporta .xlsx, .xls e .csv</p>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Cole aqui os resultados (ex: 01 02 03 ... 15)"
                className="w-full h-32 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-mono text-sm"
              />
              <button
                onClick={handleTextUpload}
                className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
              >
                📥 Alimentar Histórico no Banco
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 text-sm animate-in slide-in-from-top-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mt-4 p-3 bg-green-50 text-green-700 rounded-lg flex items-center gap-2 text-sm animate-in slide-in-from-top-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {currentStats.totalDraws > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider">Último Concurso</p>
              <p className="text-lg font-bold text-slate-800">#{currentStats.lastDrawId}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider">Total Carregado</p>
              <p className="text-lg font-bold text-slate-800">{currentStats.totalDraws}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider">Período</p>
              <p className="text-xs font-medium text-slate-800 mt-1">
                {currentStats.startDate} - {currentStats.endDate}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
