import { LotteryDraw } from '../types';

// Coherence Matrix: C[i][j] = number of times i and j appeared together
export function calculateCoherenceMatrix(draws: LotteryDraw[]): number[][] {
  const matrix: number[][] = Array(26).fill(0).map(() => Array(26).fill(0));
  
  for (const draw of draws) {
    const nums = draw.numbers;
    for (let i = 0; i < nums.length; i++) {
      for (let j = i + 1; j < nums.length; j++) {
        matrix[nums[i]][nums[j]]++;
        matrix[nums[j]][nums[i]]++;
      }
    }
  }
  return matrix;
}

// Probabilistic Superposition Selection
export function quantumInspiredPrediction(draws: LotteryDraw[]): number[] {
  if (draws.length === 0) return Array.from({ length: 15 }, (_, i) => i + 1);

  const matrix = calculateCoherenceMatrix(draws);
  
  // Calculate individual frequencies to start
  const freqs = new Array(26).fill(0);
  for (const draw of draws) {
    for (const num of draw.numbers) {
      freqs[num]++;
    }
  }

  // Start with the most frequent number
  let startNode = 1;
  let maxFreq = 0;
  for (let i = 1; i <= 25; i++) {
    if (freqs[i] > maxFreq) {
      maxFreq = freqs[i];
      startNode = i;
    }
  }

  const selected = new Set<number>();
  selected.add(startNode);

  // Iteratively add numbers with the highest "entanglement" (sum of coherence with already selected)
  while (selected.size < 15) {
    let bestCandidate = -1;
    let maxEntanglement = -1;

    for (let i = 1; i <= 25; i++) {
      if (!selected.has(i)) {
        let entanglement = 0;
        for (const s of selected) {
          entanglement += matrix[s][i];
        }
        
        // Add a small random factor for "superposition" (quantum noise)
        entanglement += Math.random() * (entanglement * 0.1);

        if (entanglement > maxEntanglement) {
          maxEntanglement = entanglement;
          bestCandidate = i;
        }
      }
    }
    
    if (bestCandidate !== -1) {
      selected.add(bestCandidate);
    }
  }

  return Array.from(selected).sort((a, b) => a - b);
}

export interface QuantumCoverageResult {
  games: number[][];
  uniqueNumbers: number[];
  probability14Points: number;
  redundancyIndex: number;
  matrix: number[][];
  numGames: number;
}

// Quantum Coverage Mode: Adaptive coverage based on numGames
export function generateQuantumCoverage(draws: LotteryDraw[], numGames: number): QuantumCoverageResult {
  const matrix = calculateCoherenceMatrix(draws);
  
  // Adaptive Coverage Logic (Dispersão Estratégica)
  let poolSize = 15;
  if (numGames === 1) poolSize = 15;
  else if (numGames <= 5) poolSize = 18; // Foco na densidade
  else if (numGames <= 10) poolSize = 21; // Aumentar amplitude
  else if (numGames <= 15) poolSize = 23;
  else poolSize = 25; // 16-20 jogos: rotaciona praticamente todas as 25 dezenas

  // 1. Select the top `poolSize` most "entangled" numbers overall
  const totalEntanglement = new Array(26).fill(0);
  for (let i = 1; i <= 25; i++) {
    for (let j = 1; j <= 25; j++) {
      totalEntanglement[i] += matrix[i][j];
    }
  }

  const sortedNumbers = Array.from({ length: 25 }, (_, i) => i + 1)
    .sort((a, b) => totalEntanglement[b] - totalEntanglement[a]);
  
  const pool = sortedNumbers.slice(0, poolSize);

  // 2. Generate games from these numbers ensuring coverage
  const games: number[][] = [];
  const usedInGames = new Set<number>();

  for (let g = 0; g < numGames; g++) {
    const gameSet = new Set<number>();
    
    // To ensure coverage, prioritize numbers not yet used
    const unused = pool.filter(n => !usedInGames.has(n));
    
    // Adaptive forcing of unused numbers to ensure we hit the pool coverage
    const remainingGames = numGames - g;
    const forceCount = Math.ceil(unused.length / remainingGames);
    const toAddCount = Math.max(2, forceCount); // Add at least 2 unused if available
    
    for (const u of unused.slice(0, toAddCount)) {
      if (gameSet.size < 15) {
        gameSet.add(u);
        usedInGames.add(u);
      }
    }

    // Fill the rest using quantum coherence logic restricted to the pool
    while (gameSet.size < 15) {
      let bestCandidate = -1;
      let maxEntanglement = -1;

      for (const candidate of pool) {
        if (!gameSet.has(candidate)) {
          let entanglement = 0;
          for (const s of gameSet) {
            entanglement += matrix[s][candidate];
          }
          // Quantum noise
          entanglement += Math.random() * (entanglement * 0.2);

          if (entanglement > maxEntanglement) {
            maxEntanglement = entanglement;
            bestCandidate = candidate;
          }
        }
      }
      
      if (bestCandidate !== -1) {
        gameSet.add(bestCandidate);
        usedInGames.add(bestCandidate);
      }
    }
    
    games.push(Array.from(gameSet).sort((a, b) => a - b));
  }

  const uniqueNumbersUsed = Array.from(usedInGames).sort((a, b) => a - b);
  const totalSlots = numGames * 15;
  const redundancyIndex = ((totalSlots - uniqueNumbersUsed.length) / totalSlots) * 100;

  // Dynamic probability indicator for 14 points based on coverage amplitude
  // This is a representative heuristic for the UI as requested.
  const baseProb14 = 0.0045; // ~1 in 21791
  const coverageMultiplier = Math.pow(poolSize / 15, 2); // Exponential increase with coverage
  const probability14Points = Math.min(99.99, (baseProb14 * numGames * coverageMultiplier) * 100);

  return {
    games,
    uniqueNumbers: uniqueNumbersUsed,
    probability14Points,
    redundancyIndex,
    matrix,
    numGames
  };
}
