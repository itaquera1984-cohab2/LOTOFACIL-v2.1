import { LotteryDraw, ValidationResult } from '../types';

export const validateDraw = (numbers: number[]): ValidationResult => {
  const errors: string[] = [];
  
  // Check count
  if (numbers.length !== 15) {
    errors.push(`Deve conter exatamente 15 números (encontrado: ${numbers.length})`);
  }

  // Check range
  const outOfRange = numbers.filter(n => n < 1 || n > 25);
  if (outOfRange.length > 0) {
    errors.push(`Números fora do intervalo 1-25: ${outOfRange.join(', ')}`);
  }

  // Check duplicates
  const unique = new Set(numbers);
  if (unique.size !== numbers.length) {
    errors.push('Números duplicados encontrados');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const parseManualInput = (text: string): LotteryDraw[] => {
  const lines = text.trim().split('\n');
  const draws: LotteryDraw[] = [];

  lines.forEach((line, index) => {
    // Attempt to extract numbers. This regex looks for sequences of digits.
    // It's a simple parser assuming the user pastes rows of numbers.
    // We assign a temporary ID based on index if not provided, 
    // but typically manual entry might just be numbers.
    // Let's assume format: "1 2 3 ..." or "01, 02, 03..."
    
    const numbers = line.match(/\d+/g)?.map(Number) || [];
    
    if (numbers.length > 0) {
      // If the first number is very large (e.g. > 1000), it might be the draw ID.
      // However, for 15/25 lotteries, draws are often in the thousands.
      // Let's try to detect if the first number is the ID.
      // Heuristic: If we have 16 numbers, take first as ID. 
      // If 15, auto-generate ID or treat as just numbers.
      
      let id = index + 1;
      let drawNumbers = numbers;
      let date = new Date().toISOString().split('T')[0];

      if (numbers.length >= 16) {
         // Assume first is ID
         id = numbers[0];
         drawNumbers = numbers.slice(1, 16);
         // If there are more, maybe date? Ignoring for now to keep it simple unless structured.
      } else if (numbers.length === 15) {
         drawNumbers = numbers;
      }

      draws.push({
        id,
        date,
        numbers: drawNumbers
      });
    }
  });

  return draws;
};
