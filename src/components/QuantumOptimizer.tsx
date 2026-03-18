import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Activity, Check, Copy, Sliders, Search, BarChart3 } from 'lucide-react';
import { LotteryDraw } from '../types';
import { generateQuantumCoverage, QuantumCoverageResult } from '../utils/quantumLogic';
import * as d3 from 'd3';
import { cn } from '../lib/utils';

interface QuantumOptimizerProps {
  draws: LotteryDraw[];
}

export const QuantumOptimizer: React.FC<QuantumOptimizerProps> = ({ draws }) => {
  const [numGames, setNumGames] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<QuantumCoverageResult | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'generator' | 'auditor'>('generator');
  const [showReport, setShowReport] = useState(false);
  const [officialResultInput, setOfficialResultInput] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);

  const handleGenerate = () => {
    setIsGenerating(true);
    setResult(null);

    // Simulate async processing
    setTimeout(() => {
      const res = generateQuantumCoverage(draws, numGames);
      setResult(res);
      setIsGenerating(false);
    }, 800);
  };

  const copyToClipboard = (numbers: number[], index: number) => {
    navigator.clipboard.writeText(numbers.join(' '));
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getHits = (game: number[], result: number[]) => {
    return game.filter(n => result.includes(n)).length;
  };

  const getPrize = (hits: number) => {
    if (hits === 11) return 7; // Exemplo do prompt: R$ 7,00
    if (hits === 12) return 14;
    if (hits === 13) return 35;
    return 0; // 14 e 15 são variáveis
  };

  const parsedResult = officialResultInput
    .split(/[\s,-]+/)
    .map(n => parseInt(n.trim()))
    .filter(n => !isNaN(n) && n >= 1 && n <= 25);
  const uniqueResult = Array.from(new Set(parsedResult)).slice(0, 15);

  // D3 Force Graph
  useEffect(() => {
    if (activeTab !== 'generator' || !result || !svgRef.current) return;

    const matrix = result.matrix;
    if (!matrix) return;

    const width = 400;
    const height = 400;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Prepare nodes and links
    const nodes: { id: number, group: number }[] = [];
    const links: { source: number, target: number, value: number }[] = [];

    // Only include nodes that are part of the result to keep the graph clean
    let activeNodes = new Set<number>();
    result.uniqueNumbers.forEach(n => activeNodes.add(n));

    activeNodes.forEach(n => nodes.push({ id: n, group: 1 }));

    // Create links based on coherence matrix
    const nodesArray = Array.from(activeNodes);
    for (let i = 0; i < nodesArray.length; i++) {
      for (let j = i + 1; j < nodesArray.length; j++) {
        const source = nodesArray[i];
        const target = nodesArray[j];
        const value = matrix[source][target];
        if (value > 0) {
          links.push({ source, target, value });
        }
      }
    }

    // Filter top links to avoid clutter
    links.sort((a, b) => b.value - a.value);
    const topLinks = links.slice(0, activeNodes.size * 2);

    const simulation = d3.forceSimulation(nodes as any)
      .force("link", d3.forceLink(topLinks).id((d: any) => d.id).distance(50))
      .force("charge", d3.forceManyBody().strength(-100))
      .force("center", d3.forceCenter(width / 2, height / 2));

    const link = svg.append("g")
      .attr("stroke", "#94a3b8")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(topLinks)
      .join("line")
      .attr("stroke-width", d => Math.sqrt(d.value) * 0.5);

    const node = svg.append("g")
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5)
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", 12)
      .attr("fill", "#6366f1")
      .call(d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended) as any);

    const labels = svg.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .text(d => d.id)
      .attr("font-size", "10px")
      .attr("fill", "white")
      .attr("text-anchor", "middle")
      .attr("dy", "0.3em")
      .attr("pointer-events", "none");

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);
        
      labels
        .attr("x", (d: any) => d.x)
        .attr("y", (d: any) => d.y);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [result, activeTab]);

  return (
    <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl text-white mt-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 opacity-10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none"></div>
      
      {/* Tabs Header */}
      <div className="flex space-x-2 border-b border-slate-700/50 mb-6 relative z-10">
        <button 
          onClick={() => setActiveTab('generator')} 
          className={cn(
            "px-4 py-3 font-bold text-sm flex items-center gap-2 transition-colors border-b-2",
            activeTab === 'generator' ? "border-indigo-500 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-300"
          )}
        >
          <Sparkles className="w-4 h-4" />
          🎯 Gerador Quântico
        </button>
        <button 
          onClick={() => setActiveTab('auditor')} 
          className={cn(
            "px-4 py-3 font-bold text-sm flex items-center gap-2 transition-colors border-b-2",
            activeTab === 'auditor' ? "border-indigo-500 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-300"
          )}
        >
          <Search className="w-4 h-4" />
          🔍 Conferência de Resultados
        </button>
      </div>

      {/* Tab 1: Generator */}
      <div className={cn("space-y-6", activeTab !== 'generator' && "hidden")}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div className="flex-1">
            <h3 className="text-xl font-bold flex items-center gap-2 text-indigo-300">
              <Sparkles className="w-6 h-6" />
              Otimizador Quântico
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Superposição Probabilística e Dispersão Estratégica (Anti-Ponto Cego).
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-6 w-full md:w-auto bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
            <div className="flex flex-col gap-2 w-full sm:w-48">
              <label className="text-sm font-medium text-slate-300 flex justify-between items-center">
                <span className="flex items-center gap-1"><Sliders className="w-4 h-4"/> Quantidade de Jogos</span>
                <span className="text-indigo-400 font-bold bg-slate-900 px-2 py-0.5 rounded">{numGames}</span>
              </label>
              <input 
                type="range" 
                min="1" 
                max="20" 
                value={numGames}
                onChange={(e) => setNumGames(parseInt(e.target.value))}
                className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            
            <button
              onClick={handleGenerate}
              disabled={isGenerating || draws.length === 0}
              className={cn(
                "w-full sm:w-auto px-6 py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap",
                isGenerating 
                  ? "bg-indigo-800 text-indigo-300 cursor-not-allowed" 
                  : "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/20"
              )}
            >
              {isGenerating ? (
                <><Activity className="w-4 h-4 animate-spin" /> Processando...</>
              ) : (
                <>🧬 Gerar via Otimização Quântica</>
              )}
            </button>
          </div>
        </div>

        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8 animate-in fade-in slide-in-from-bottom-4 relative z-10">
            
            {/* Results Column */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-indigo-900/50 border border-indigo-500/30 p-4 rounded-lg flex items-center justify-between">
                <div>
                  <h4 className="text-indigo-300 font-bold">Cobertura de {result.uniqueNumbers.length} Dezenas</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {result.numGames <= 5 ? 'Foco em densidade e alta coerência.' : 'Amplitude de cobertura progressiva (Anti-Ponto Cego).'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-emerald-400">{result.probability14Points.toFixed(2)}%</div>
                  <div className="text-xs font-bold text-emerald-500/70 uppercase tracking-wider">Probabilidade de Cerco (14 pts)</div>
                </div>
              </div>

              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Jogos Gerados</h4>
                
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                  {result.games.map((game, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-slate-900 p-3 rounded-lg border border-slate-700">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-slate-500 w-6">#{idx + 1}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {game.map(num => (
                            <span key={num} className="w-7 h-7 rounded-full bg-indigo-600/80 flex items-center justify-center text-xs font-bold">
                              {num.toString().padStart(2, '0')}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button 
                        onClick={() => copyToClipboard(game, idx)}
                        className="p-2 text-slate-400 hover:text-white transition-colors"
                      >
                        {copiedIndex === idx ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Real-time Coverage Summary */}
                <div className="mt-4 bg-slate-900/80 border border-slate-700 p-3 rounded-lg text-center animate-in fade-in">
                  <p className="text-sm text-slate-300">
                    Este lote de <span className="font-bold text-indigo-400">{result.numGames}</span> jogos cobre <span className="font-bold text-emerald-400">{result.uniqueNumbers.length}</span> dezenas únicas do volante, com um índice de redundância de <span className="font-bold text-amber-400">{result.redundancyIndex.toFixed(1)}%</span>.
                  </p>
                </div>
              </div>
            </div>

            {/* Network Graph Column */}
            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50 flex flex-col items-center justify-center min-h-[300px]">
              <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 w-full text-center">
                Rede de Conectividade
              </h4>
              <p className="text-xs text-slate-500 mb-4 text-center">
                Emaranhamento das dezenas selecionadas
              </p>
              <div className="w-full h-full flex items-center justify-center">
                <svg ref={svgRef} width="400" height="400" className="max-w-full h-auto" viewBox="0 0 400 400"></svg>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Tab 2: Auditoria */}
      <div className={cn("space-y-6 relative z-10", activeTab !== 'auditor' && "hidden")}>
        <h3 className="text-xl font-bold flex items-center gap-2 text-white mb-6">
          <BarChart3 className="w-6 h-6 text-indigo-400" />
          Auditoria de Premiação
        </h3>

        {!result ? (
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-8 text-center">
            <p className="text-slate-400">Gere os jogos na aba <strong className="text-indigo-400">🎯 Gerador Quântico</strong> primeiro para poder conferi-los.</p>
            <button 
              onClick={() => setActiveTab('generator')}
              className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold transition-colors"
            >
              Ir para o Gerador
            </button>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700/50">
              <label className="block text-sm font-bold text-slate-300 mb-2">Digite as 15 dezenas do sorteio (separadas por espaço):</label>
              <input 
                type="text" 
                value={officialResultInput}
                onChange={(e) => {
                  setOfficialResultInput(e.target.value);
                  setShowReport(false); // Reset report when input changes
                }}
                placeholder="Ex: 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15"
                className="w-full bg-slate-900 border border-slate-600 rounded-lg p-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-lg"
              />
              <div className="flex justify-between items-center mt-3">
                <p className={cn("text-sm font-bold", uniqueResult.length === 15 ? "text-emerald-400" : "text-amber-400")}>
                  Dezenas identificadas: {uniqueResult.length}/15
                </p>
              </div>

              <button
                onClick={() => setShowReport(true)}
                disabled={uniqueResult.length !== 15}
                className={cn(
                  "w-full mt-6 px-6 py-4 rounded-lg font-black text-lg transition-all flex items-center justify-center gap-2",
                  uniqueResult.length === 15 
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20" 
                    : "bg-slate-700 text-slate-500 cursor-not-allowed"
                )}
              >
                <Check className="w-6 h-6" />
                COMPARAR E GERAR RELATÓRIO
              </button>
            </div>

            {showReport && uniqueResult.length === 15 && (
              <div className="bg-slate-800/50 rounded-lg p-6 border border-slate-700/50 animate-in fade-in slide-in-from-top-4">
                <h4 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-indigo-400" />
                  Relatório de Desempenho
                </h4>
                
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar mb-8">
                  {result.games.map((game, idx) => {
                    const hits = getHits(game, uniqueResult);
                    const isWinner = hits >= 11;
                    return (
                      <div key={idx} className={cn(
                        "flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border",
                        isWinner ? "bg-emerald-900/20 border-emerald-500/40" : "bg-slate-900 border-slate-700"
                      )}>
                        <div className="flex items-center gap-4 mb-3 sm:mb-0">
                          <span className="text-sm font-mono font-bold text-slate-500 w-8">#{idx + 1}</span>
                          <div className="flex flex-wrap gap-2">
                            {game.map(num => {
                              const isHit = uniqueResult.includes(num);
                              return (
                                <span key={num} className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-black transition-all",
                                  isHit 
                                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30 ring-2 ring-emerald-400/50" 
                                    : "bg-slate-800 text-slate-500"
                                )}>
                                  {num.toString().padStart(2, '0')}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 sm:ml-4 bg-slate-950/50 p-2 rounded-lg">
                          <span className={cn(
                            "text-base font-black px-3 py-1 rounded",
                            isWinner ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-400"
                          )}>
                            {hits} acertos
                          </span>
                          <span className={cn(
                            "text-xs font-black uppercase tracking-wider w-28 text-center",
                            isWinner ? "text-emerald-400" : "text-slate-500"
                          )}>
                            {isWinner ? 'PREMIADO' : 'Não Premiado'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Resumo Financeiro */}
                {(() => {
                  const winningGames = result.games.filter(g => getHits(g, uniqueResult) >= 11);
                  const totalPrize = winningGames.reduce((acc, g) => acc + getPrize(getHits(g, uniqueResult)), 0);
                  const hasBigPrize = winningGames.some(g => getHits(g, uniqueResult) >= 14);
                  
                  const whatsappMessage = `📊 *Relatório de Conferência*\nTotal de Jogos: ${result.numGames}\nBilhetes Premiados: ${winningGames.length}\nValor Total Recuperado: R$ ${totalPrize.toFixed(2).replace('.', ',')}${hasBigPrize ? ' + Prêmios Variáveis (14/15 pts)' : ''}\n\n_(Lembrando: Prêmios de 11-13 acertos retornam 100% para o Fundo de Reserva)_`;

                  return (
                    <div className="bg-slate-900 rounded-xl p-6 border border-slate-700 shadow-inner">
                      <h5 className="text-lg font-bold text-indigo-300 mb-6 flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        Resumo Financeiro do Concurso
                      </h5>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                        <div className="bg-slate-800/80 p-4 rounded-xl text-center border border-slate-700">
                          <div className="text-3xl font-black text-white mb-1">{result.numGames}</div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total de Jogos</div>
                        </div>
                        <div className="bg-slate-800/80 p-4 rounded-xl text-center border border-slate-700">
                          <div className="text-3xl font-black text-emerald-400 mb-1">{winningGames.length}</div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Premiados</div>
                        </div>
                        <div className="bg-slate-800/80 p-4 rounded-xl text-center sm:col-span-2 border border-slate-700">
                          <div className="text-3xl font-black text-emerald-400 mb-1">
                            R$ {totalPrize.toFixed(2).replace('.', ',')}
                            {hasBigPrize && <span className="text-sm ml-2 text-emerald-500">+ Variável</span>}
                          </div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Valor Recuperado</div>
                        </div>
                      </div>

                      <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 relative group">
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(whatsappMessage);
                          }}
                          className="absolute top-3 right-3 p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white transition-colors shadow-lg"
                          title="Copiar para WhatsApp"
                        >
                          <Copy className="w-5 h-5" />
                        </button>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Mensagem para WhatsApp</p>
                        <pre className="text-sm text-slate-300 font-mono whitespace-pre-wrap">
                          {whatsappMessage}
                        </pre>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
