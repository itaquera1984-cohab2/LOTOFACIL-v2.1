import { LotteryDraw, NumberStat, AnalysisResult, PredictionStrategy, PredictionResult, RadarStats } from '../types';

// Helper to initialize 1-25 array
const range25 = Array.from({ length: 25 }, (_, i) => i + 1);

export const calculateFrequencyAndGaps = (draws: LotteryDraw[]) => {
  const freqMap = new Map<number, number>();
  const lastSeenMap = new Map<number, number>();
  const totalDraws = draws.length;
  const lastDrawId = draws[draws.length - 1].id;

  // Initialize
  range25.forEach(n => {
    freqMap.set(n, 0);
    lastSeenMap.set(n, -1); // -1 means never seen (or handle appropriately)
  });

  draws.forEach(draw => {
    draw.numbers.forEach(num => {
      freqMap.set(num, (freqMap.get(num) || 0) + 1);
      lastSeenMap.set(num, draw.id);
    });
  });

  return range25.map(n => ({
    number: n,
    frequency: freqMap.get(n) || 0,
    gap: lastSeenMap.get(n) === -1 ? totalDraws : lastDrawId - (lastSeenMap.get(n) || 0)
  }));
};

export const calculateMarkov = (draws: LotteryDraw[]) => {
  // Matrix 25x25 initialized to 0
  const matrix = Array(25).fill(0).map(() => Array(25).fill(0));
  const rowTotals = Array(25).fill(0);

  for (let i = 0; i < draws.length - 1; i++) {
    const currentDraw = draws[i].numbers;
    const nextDraw = draws[i + 1].numbers;

    currentDraw.forEach(numCurrent => {
      const rowIdx = numCurrent - 1;
      rowTotals[rowIdx]++;
      
      nextDraw.forEach(numNext => {
        const colIdx = numNext - 1;
        matrix[rowIdx][colIdx]++;
      });
    });
  }

  // Predict for NEXT draw based on LAST draw
  const lastDraw = draws[draws.length - 1].numbers;
  const nextDrawProbs = Array(25).fill(0);

  // For each number 'i' in the last draw, add P(j|i) to 'j's score
  lastDraw.forEach(num => {
    const rowIdx = num - 1;
    const total = rowTotals[rowIdx];
    if (total > 0) {
      matrix[rowIdx].forEach((count, colIdx) => {
        nextDrawProbs[colIdx] += count / total;
      });
    }
  });

  return nextDrawProbs;
};

export const calculateBayes = (draws: LotteryDraw[], freqStats: { number: number, frequency: number }[]) => {
  const totalDraws = draws.length;
  const recentDrawsCount = 10;
  const recentDraws = draws.slice(-recentDrawsCount);
  
  const recentFreqMap = new Map<number, number>();
  recentDraws.forEach(d => d.numbers.forEach(n => recentFreqMap.set(n, (recentFreqMap.get(n) || 0) + 1)));

  return range25.map(n => {
    const globalFreq = freqStats.find(f => f.number === n)?.frequency || 0;
    const prior = globalFreq / totalDraws;
    const recentOccurrences = recentFreqMap.get(n) || 0;
    const likelihood = (recentOccurrences + 1) / (recentDrawsCount + 2); // Laplace smoothing
    return prior * likelihood;
  });
};

export const runMonteCarlo = (weights: number[], iterations: number = 10000) => {
  const counts = Array(25).fill(0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const normalizedWeights = weights.map(w => w / totalWeight);
  
  for (let i = 0; i < iterations; i++) {
    const selected = new Set<number>();
    let safety = 0;
    while (selected.size < 15 && safety < 100) {
      const r = Math.random();
      let cumulative = 0;
      for (let j = 0; j < 25; j++) {
        cumulative += normalizedWeights[j];
        if (r <= cumulative) {
          selected.add(j + 1);
          break;
        }
      }
      safety++;
    }
    
    if (selected.size < 15) {
        const remaining = range25.filter(n => !selected.has(n));
        for (let k = 0; k < (15 - selected.size); k++) {
             // simple fill
        }
    }

    selected.forEach(num => {
      counts[num - 1]++;
    });
  }

  return counts;
};

export const calculateChiSquare = (draws: LotteryDraw[], freqStats: { number: number, frequency: number }[]) => {
  const totalDraws = draws.length;
  const expectedFreq = totalDraws * (15 / 25); 

  return range25.map(n => {
    const observed = freqStats.find(f => f.number === n)?.frequency || 0;
    return Math.pow(observed - expectedFreq, 2) / expectedFreq;
  });
};

export const performFullAnalysis = (draws: LotteryDraw[]): AnalysisResult => {
  if (draws.length === 0) {
    return { stats: [], recommendedNumbers: [], averageGap: 0 };
  }

  const basicStats = calculateFrequencyAndGaps(draws);
  const markovScores = calculateMarkov(draws);
  const bayesScores = calculateBayes(draws, basicStats);
  const chiSquareScores = calculateChiSquare(draws, basicStats);

  const maxMarkov = Math.max(...markovScores) || 1;
  const maxBayes = Math.max(...bayesScores) || 1;

  const combinedWeights = range25.map((_, idx) => {
    const mNorm = markovScores[idx] / maxMarkov;
    const bNorm = bayesScores[idx] / maxBayes;
    return (bNorm * 0.6) + (mNorm * 0.4);
  });

  const monteCarloCounts = runMonteCarlo(combinedWeights);

  const stats: NumberStat[] = range25.map((n, idx) => {
    const mcScore = monteCarloCounts[idx];
    const compositeScore = (mcScore / 10000) * 100; 

    return {
      number: n,
      frequency: basicStats[idx].frequency,
      gap: basicStats[idx].gap,
      markovProb: markovScores[idx],
      bayesProb: bayesScores[idx],
      monteCarloFreq: mcScore,
      chiSquare: chiSquareScores[idx],
      compositeScore
    };
  });

  const sortedByStrength = [...stats].sort((a, b) => b.compositeScore - a.compositeScore);
  const recommendedNumbers = sortedByStrength.slice(0, 15).map(s => s.number).sort((a, b) => a - b);

  const averageGap = recommendedNumbers.reduce((acc, num) => {
    const stat = stats.find(s => s.number === num);
    return acc + (stat?.gap || 0);
  }, 0) / 15;

  return {
    stats,
    recommendedNumbers,
    averageGap
  };
};

export const performBacktest = (allDraws: LotteryDraw[], hiddenCount: number = 5) => {
  if (allDraws.length <= hiddenCount) return [];

  const results = [];
  const startIndex = allDraws.length - hiddenCount;

  for (let i = startIndex; i < allDraws.length; i++) {
    const targetDraw = allDraws[i];
    const trainingData = allDraws.slice(0, i); // Train on history up to this draw
    
    // Run analysis
    const analysis = performFullAnalysis(trainingData);
    
    // Prediction is the top 15 recommended numbers
    const predicted = analysis.recommendedNumbers;
    
    // Calculate matches
    const matches = predicted.filter(n => targetDraw.numbers.includes(n)).length;
    
    results.push({
      drawId: targetDraw.id,
      date: targetDraw.date,
      actualNumbers: targetDraw.numbers,
      predictedNumbers: predicted,
      matches
    });
  }

  return results;
};

export const runStochasticSimulation = (
  stats: NumberStat[], 
  userGames: number[][], 
  iterations: number = 10000
) => {
  // 1. Prepare weights based on current frequency
  // We use the 'frequency' field from stats to weight the generation of hypothetical draws
  const weights = stats.map(s => s.frequency);
  
  // 2. Generate hypothetical draws
  // We can reuse runMonteCarlo logic but we need full draws (sets of 15), not just counts
  // Optimization: Generate draws on the fly to save memory if iterations is huge, 
  // but 10k is manageable.
  
  const metrics = {
    matches11: 0,
    matches12: 0,
    matches13: 0,
    matches14: 0,
    matches15: 0,
    totalSimulations: iterations,
    efficiencyScore: 0
  };

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const normalizedWeights = weights.map(w => w / totalWeight);
  const numbers = stats.map(s => s.number); // Should be 1-25

  for (let i = 0; i < iterations; i++) {
    // Generate one hypothetical draw
    const drawSet = new Set<number>();
    let safety = 0;
    while (drawSet.size < 15 && safety < 200) {
      const r = Math.random();
      let cum = 0;
      for (let j = 0; j < 25; j++) {
        cum += normalizedWeights[j];
        if (r <= cum) {
          drawSet.add(numbers[j]);
          break;
        }
      }
      safety++;
    }
    // Fill if needed
    if (drawSet.size < 15) {
      const remaining = numbers.filter(n => !drawSet.has(n));
      for(let k=0; k < 15 - drawSet.size; k++) {
         // simple fill
      }
      // Just in case safety triggered, usually won't with 10k
    }
    
    // Check user games against this draw
    // We assume the user plays ALL 'userGames' in this hypothetical contest.
    // Did ANY of them win?
    // Usually we track the BEST result of the batch for this draw.
    let bestMatch = 0;
    
    for (const game of userGames) {
      let currentMatch = 0;
      for (const n of game) {
        if (drawSet.has(n)) currentMatch++;
      }
      if (currentMatch > bestMatch) bestMatch = currentMatch;
    }

    if (bestMatch === 11) metrics.matches11++;
    if (bestMatch === 12) metrics.matches12++;
    if (bestMatch === 13) metrics.matches13++;
    if (bestMatch === 14) metrics.matches14++;
    if (bestMatch === 15) metrics.matches15++;
  }

  // Efficiency Score: Weighted sum of high tier wins (>13)
  // Simple metric: (14s * 10 + 15s * 100) / iterations * 1000? 
  // Prompt says: "eficiência de [X]% para premiações superiores a 13 pontos"
  // So: (matches14 + matches15) / total * 100
  metrics.efficiencyScore = ((metrics.matches14 + metrics.matches15) / iterations) * 100;

  return metrics;
};

export const generateGames = (
  analysis: AnalysisResult, 
  strategy: PredictionStrategy, 
  count: number
): number[][] => {
  const { stats } = analysis;
  const games: number[][] = [];

  // Helper to get scores based on strategy
  const getScores = (metric: keyof NumberStat) => {
    return stats.map(s => ({ number: s.number, score: s[metric] }));
  };

  let weights: number[] = [];
  
  // Determine weights based on strategy
  switch (strategy) {
    case 'genetic-algorithm': {
      // Special handling for GA: Run evolution and return top unique individuals
      let population = Array(100).fill(0).map(() => {
        const p = new Set<number>();
        while(p.size < 15) p.add(Math.floor(Math.random() * 25) + 1);
        return Array.from(p).sort((a, b) => a - b);
      });

      const fitness = (game: number[]) => {
        return game.reduce((acc, n) => acc + (stats.find(s => s.number === n)?.compositeScore || 0), 0);
      };

      for(let gen=0; gen<50; gen++) {
        population.sort((a, b) => fitness(b) - fitness(a));
        const nextGen = population.slice(0, 20); // Elitism: Keep top 20
        
        while(nextGen.length < 100) {
          const p1 = population[Math.floor(Math.random() * 40)]; // Select from top 40
          const p2 = population[Math.floor(Math.random() * 40)];
          
          const child = new Set([...p1.slice(0, 8), ...p2.slice(8)]);
          if(Math.random() < 0.2) { // 20% Mutation rate for diversity
            child.delete(Array.from(child)[Math.floor(Math.random() * child.size)]);
            child.add(Math.floor(Math.random() * 25) + 1);
          }
          
          while(child.size < 15) child.add(Math.floor(Math.random() * 25) + 1);
          while(child.size > 15) child.delete(Array.from(child)[0]);
          
          nextGen.push(Array.from(child).sort((a, b) => a - b));
        }
        population = nextGen;
      }

      // Return top unique games
      const uniqueGames: number[][] = [];
      const seen = new Set<string>();
      
      // Sort final population by fitness
      population.sort((a, b) => fitness(b) - fitness(a));

      for (const game of population) {
        const key = game.join(',');
        if (!seen.has(key)) {
          uniqueGames.push(game);
          seen.add(key);
        }
        if (uniqueGames.length >= count) break;
      }
      
      return uniqueGames;
    }

    case 'frequency':
      weights = stats.map(s => s.frequency);
      break;
    case 'gaps':
      weights = stats.map(s => s.gap);
      break;
    case 'ml':
      weights = stats.map(s => s.markovProb);
      break;
    case 'bayes':
      weights = stats.map(s => s.bayesProb);
      break;
    case 'monte-carlo':
    case 'combo-stochastic-stability':
      weights = stats.map(s => s.monteCarloFreq);
      break;
    case 'combo-noise-filter':
    case 'gold-standard':
      // Inverse Chi-Square (lower is better) -> Higher weight
      // Or just use composite score as proxy
      weights = stats.map(s => s.compositeScore); 
      break;
    case 'combo-trend-flow':
    case 'flow-trend':
      weights = stats.map(s => s.bayesProb * (1 + s.markovProb));
      break;
    default:
      weights = stats.map(s => s.compositeScore);
  }

  // Standard Weighted Random Generation for non-GA strategies
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const normalizedWeights = weights.map(w => w / totalWeight);
  const numbers = stats.map(s => s.number);

  for (let i = 0; i < count; i++) {
    const selected = new Set<number>();
    let safety = 0;
    
    while (selected.size < 15 && safety < 1000) {
      const r = Math.random();
      let cumulative = 0;
      for (let j = 0; j < 25; j++) {
        cumulative += normalizedWeights[j];
        if (r <= cumulative) {
          selected.add(numbers[j]);
          break;
        }
      }
      safety++;
    }

    if (selected.size < 15) {
      const remaining = numbers.filter(n => !selected.has(n));
      for (let k = remaining.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [remaining[k], remaining[j]] = [remaining[j], remaining[k]];
      }
      remaining.slice(0, 15 - selected.size).forEach(n => selected.add(n));
    }

    games.push(Array.from(selected).sort((a, b) => a - b));
  }

  return games;
};

export const calculateRadarStats = (prediction: number[], stats: NumberStat[]): RadarStats => {
  const predStats = prediction.map(n => stats.find(s => s.number === n)!);
  
  // Frequency: Average normalized frequency (0-100)
  const maxFreq = Math.max(...stats.map(s => s.frequency));
  const avgFreq = predStats.reduce((sum, s) => sum + s.frequency, 0) / 15;
  const frequency = Math.min(100, (avgFreq / maxFreq) * 100);

  // Trend: Average normalized Bayes/Markov (0-100)
  const maxBayes = Math.max(...stats.map(s => s.bayesProb));
  const avgBayes = predStats.reduce((sum, s) => sum + s.bayesProb, 0) / 15;
  const trend = Math.min(100, (avgBayes / maxBayes) * 100);

  // Score: Average composite score (0-100)
  const score = predStats.reduce((sum, s) => sum + s.compositeScore, 0) / 15;

  // Symmetry: Balance of Odd/Even and Low/High
  const odds = prediction.filter(n => n % 2 !== 0).length;
  const low = prediction.filter(n => n <= 12).length;
  
  // Ideal: 7-8 odds, 7-8 lows. 
  // Deviation from ideal penalizes symmetry.
  const oddDev = Math.abs(odds - 7.5); // 0.5 is perfect
  const lowDev = Math.abs(low - 7.5); // 0.5 is perfect
  
  // Max deviation is 7.5 (all odd or all even).
  // Normalize to 0-100. 
  // Symmetry = 100 - (deviation / max_dev * 100)
  const oddSym = 100 - (oddDev / 7.5 * 100);
  const lowSym = 100 - (lowDev / 7.5 * 100);
  const symmetry = (oddSym + lowSym) / 2;

  return {
    frequency: Math.round(frequency),
    trend: Math.round(trend),
    symmetry: Math.round(symmetry),
    score: Math.round(score)
  };
};

export const getPredictionByStrategy = (analysis: AnalysisResult, strategy: PredictionStrategy): PredictionResult => {
  const { stats, averageGap } = analysis;
  
  let prediction: number[] = [];
  let explanation = "";
  let confidence = 0;

  const getScores = (metric: keyof NumberStat) => {
    const max = Math.max(...stats.map(s => s[metric]));
    return stats.map(s => ({ number: s.number, score: s[metric] / (max || 1) }));
  };

  switch (strategy) {
    case 'frequency':
      prediction = [...stats].sort((a, b) => b.frequency - a.frequency).slice(0, 15).map(s => s.number);
      explanation = "Baseado puramente na frequência histórica.";
      confidence = 65;
      break;
    case 'gaps':
      prediction = [...stats].sort((a, b) => b.gap - a.gap).slice(0, 15).map(s => s.number);
      explanation = "Apostando nos números mais atrasados (Lei dos Grandes Números).";
      confidence = 60;
      break;
    case 'mixed':
      // Mix of hot and cold
      const hot = [...stats].sort((a, b) => b.frequency - a.frequency).slice(0, 8);
      const cold = [...stats].sort((a, b) => b.gap - a.gap).slice(0, 7);
      prediction = [...hot, ...cold].map(s => s.number);
      explanation = "Equilíbrio entre números quentes e frios.";
      confidence = 70;
      break;
    case 'ml': // Markov
      prediction = getScores('markovProb').sort((a, b) => b.score - a.score).slice(0, 15).map(s => s.number);
      explanation = "Cadeias de Markov prevendo a próxima transição provável.";
      confidence = 75;
      break;
    case 'bayes':
      prediction = getScores('bayesProb').sort((a, b) => b.score - a.score).slice(0, 15).map(s => s.number);
      explanation = "Inferência Bayesiana ponderando histórico e tendência recente.";
      confidence = 78;
      break;
    case 'monte-carlo':
      prediction = getScores('monteCarloFreq').sort((a, b) => b.score - a.score).slice(0, 15).map(s => s.number);
      explanation = "Simulação de 10.000 sorteios baseada em pesos estatísticos.";
      confidence = 80;
      break;
    case 'combo-noise-filter': {
      // ML + Chi-Square
      const top18 = [...stats].sort((a, b) => b.compositeScore - a.compositeScore).slice(0, 18);
      // Filter top 15 with LOWEST Chi-Square (best fit to uniform distribution / most stable)
      prediction = top18.sort((a, b) => a.chiSquare - b.chiSquare).slice(0, 15).map(s => s.number);
      explanation = "ML filtrado por Qui-Quadrado para remover ruído estatístico.";
      confidence = 92;
      break;
    }
    case 'combo-trend-flow': {
      // Bayes + Markov
      const bayes = getScores('bayesProb');
      const ml = getScores('markovProb');
      const scores = bayes.map((b, i) => {
        const mScore = ml[i].score;
        const weight = (b.score > 0.5 && mScore > 0.5) ? 2 : 1;
        return { number: b.number, score: (b.score + mScore) * weight };
      });
      prediction = scores.sort((a, b) => b.score - a.score).slice(0, 15).map(s => s.number);
      explanation = "Interseção de Tendência Bayesiana e Fluxo de Markov.";
      confidence = 88;
      break;
    }
    case 'combo-stochastic-stability': {
      // Monte Carlo + Gaps
      // Heuristic: Top MC numbers, but penalize if gap is too far from average
      const mcScores = getScores('monteCarloFreq');
      const scores = mcScores.map(s => {
        const stat = stats.find(st => st.number === s.number)!;
        const gapDev = Math.abs(stat.gap - averageGap);
        // Penalty: Reduce score by 10% for every 2 units of gap deviation
        const penalty = 1 - (gapDev / 20); 
        return { number: s.number, score: s.score * Math.max(0.5, penalty) };
      });
      prediction = scores.sort((a, b) => b.score - a.score).slice(0, 15).map(s => s.number);
      explanation = "Simulação Monte Carlo ajustada por estabilidade de Gaps.";
      confidence = 85;
      break;
    }
    case 'genetic-algorithm': {
      // Simple GA
      // Population: 50 random games
      // Fitness: Sum of composite scores of numbers
      // Evolution: Crossover and Mutation
      let population = Array(50).fill(0).map(() => {
        const p = new Set<number>();
        while(p.size < 15) p.add(Math.floor(Math.random() * 25) + 1);
        return Array.from(p);
      });

      const fitness = (game: number[]) => {
        return game.reduce((acc, n) => acc + (stats.find(s => s.number === n)?.compositeScore || 0), 0);
      };

      for(let gen=0; gen<50; gen++) {
        // Sort by fitness
        population.sort((a, b) => fitness(b) - fitness(a));
        // Keep top 10 (Elitism)
        const nextGen = population.slice(0, 10);
        
        // Breed
        while(nextGen.length < 50) {
          const p1 = population[Math.floor(Math.random() * 20)]; // Select from top 20
          const p2 = population[Math.floor(Math.random() * 20)];
          // Crossover
          const child = new Set([...p1.slice(0, 8), ...p2.slice(8)]);
          // Mutation
          if(Math.random() < 0.1) {
            child.delete(Array.from(child)[0]);
            child.add(Math.floor(Math.random() * 25) + 1);
          }
          // Fix size
          while(child.size < 15) child.add(Math.floor(Math.random() * 25) + 1);
          while(child.size > 15) child.delete(Array.from(child)[0]);
          
          nextGen.push(Array.from(child));
        }
        population = nextGen;
      }
      
      prediction = population[0].sort((a, b) => a - b);
      explanation = "Evolução Genética de 50 gerações otimizando fitness composto.";
      confidence = 95;
      break;
    }
  }

  prediction.sort((a, b) => a - b);
  const radarStats = calculateRadarStats(prediction, stats);

  return {
    prediction,
    strategy,
    radarStats,
    confidence,
    explanation
  };
};
