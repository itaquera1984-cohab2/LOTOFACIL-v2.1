export interface LotteryDraw {
  id: number; // Concurso
  date: string; // Data
  numbers: number[]; // As 15 dezenas
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface LotteryStats {
  totalDraws: number;
  lastDrawId: number | null;
  startDate: string | null;
  endDate: string | null;
}

export interface NumberStat {
  number: number;
  frequency: number;
  gap: number; // Concursos de atraso
  markovProb: number; // Probabilidade baseada no último sorteio
  bayesProb: number; // Probabilidade posterior
  monteCarloFreq: number; // Frequência na simulação
  chiSquare: number; // Qui-Quadrado score
  compositeScore: number; // Peso final de força
}

export interface AnalysisResult {
  stats: NumberStat[];
  recommendedNumbers: number[];
  averageGap: number; // Média histórica de atraso dos números sorteados
}

export interface GeneratedGame {
  id: number;
  numbers: number[];
}

export interface BacktestResult {
  drawId: number;
  date: string;
  actualNumbers: number[];
  predictedNumbers: number[];
  matches: number;
}

export interface RadarStats {
  frequency: number;
  trend: number;
  symmetry: number;
  score: number;
}

export interface SimulationMetrics {
  matches11: number;
  matches12: number;
  matches13: number;
  matches14: number;
  matches15: number;
  totalSimulations: number;
  efficiencyScore: number; // For the >13 points summary
}

export type PredictionStrategy = 
  | 'frequency'
  | 'gaps'
  | 'mixed'
  | 'ml' // Markov
  | 'bayes' // Bayes
  | 'monte-carlo' // Monte Carlo
  | 'combo-noise-filter' // ML + Chi-Square
  | 'combo-trend-flow' // Bayes + Markov
  | 'combo-stochastic-stability' // Monte Carlo + Gaps
  | 'genetic-algorithm';

export interface PredictionResult {
  prediction: number[];
  strategy: PredictionStrategy;
  radarStats: RadarStats;
  confidence: number;
  explanation: string;
}
