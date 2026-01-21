import { EQFilter } from "@/hooks/useEQGenerator";
import { FrequencyPoint } from "@/types/audio";

// Apply a single filter to a frequency response curve
function applyFilter(
  curve: FrequencyPoint[],
  filter: EQFilter
): FrequencyPoint[] {
  return curve.map(point => {
    const logFreq = Math.log10(point.freq);
    const logCenter = Math.log10(filter.freq);
    const distance = logFreq - logCenter;
    
    let effect = 0;
    
    switch (filter.type) {
      case "peaking":
      case "notch": {
        // Bell-shaped response
        const qFactor = filter.q || 1;
        const width = 1 / qFactor;
        effect = filter.gain * Math.exp(-Math.pow(distance / width, 2) * 2);
        break;
      }
      case "lowShelf": {
        // Low shelf - affects everything below freq
        const transition = 0.3;
        if (distance < -transition) {
          effect = filter.gain;
        } else if (distance < transition) {
          // Smooth transition
          const t = (distance + transition) / (transition * 2);
          effect = filter.gain * (1 - t);
        }
        break;
      }
      case "highShelf": {
        // High shelf - affects everything above freq
        const transition = 0.3;
        if (distance > transition) {
          effect = filter.gain;
        } else if (distance > -transition) {
          // Smooth transition
          const t = (distance + transition) / (transition * 2);
          effect = filter.gain * t;
        }
        break;
      }
    }
    
    return {
      freq: point.freq,
      db: point.db + effect
    };
  });
}

// Apply all filters to get the corrected curve
export function applyCorrectedCurve(
  originalCurve: FrequencyPoint[],
  filters: EQFilter[]
): FrequencyPoint[] {
  let result = [...originalCurve];
  
  for (const filter of filters) {
    result = applyFilter(result, filter);
  }
  
  return result;
}

// Calculate the EQ correction curve itself (what the filters do)
export function calculateEQCurve(
  referencePoints: FrequencyPoint[],
  filters: EQFilter[]
): FrequencyPoint[] {
  // Start with flat response (0 dB at all frequencies)
  const flatCurve = referencePoints.map(p => ({ freq: p.freq, db: 0 }));
  return applyCorrectedCurve(flatCurve, filters);
}

// Calculate residual error (difference between corrected and target)
export function calculateResidualError(
  correctedCurve: FrequencyPoint[],
  targetCurve: FrequencyPoint[]
): { averageError: number; maxError: number; rmsError: number } {
  if (correctedCurve.length === 0 || targetCurve.length === 0) {
    return { averageError: 0, maxError: 0, rmsError: 0 };
  }
  
  let totalError = 0;
  let maxError = 0;
  let sumSquaredError = 0;
  let count = 0;
  
  for (const corrected of correctedCurve) {
    const target = targetCurve.find(t => t.freq === corrected.freq);
    if (target) {
      const error = Math.abs(corrected.db - target.db);
      totalError += error;
      maxError = Math.max(maxError, error);
      sumSquaredError += error * error;
      count++;
    }
  }
  
  return {
    averageError: count > 0 ? totalError / count : 0,
    maxError,
    rmsError: count > 0 ? Math.sqrt(sumSquaredError / count) : 0
  };
}

// Calculate recommended preamp (negative of max positive gain)
export function calculatePreamp(filters: EQFilter[]): number {
  if (filters.length === 0) return 0;
  
  const maxGain = Math.max(...filters.map(f => f.gain));
  // Add a small buffer for safety
  return maxGain > 0 ? -(maxGain + 0.5) : 0;
}

// Round to specified decimal places
export function roundTo(value: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

// Generate frequency points for the standard audio range
export function generateFrequencyPoints(
  minFreq: number = 20,
  maxFreq: number = 20000,
  pointsPerOctave: number = 12
): FrequencyPoint[] {
  const points: FrequencyPoint[] = [];
  const octaves = Math.log2(maxFreq / minFreq);
  const totalPoints = Math.ceil(octaves * pointsPerOctave);
  
  for (let i = 0; i <= totalPoints; i++) {
    const freq = minFreq * Math.pow(2, i / pointsPerOctave);
    if (freq <= maxFreq) {
      points.push({ freq: Math.round(freq), db: 0 });
    }
  }
  
  return points;
}
