import { useMemo, useCallback } from "react";
import { FrequencyPoint, HeadphoneModel, TargetCurve } from "@/types/audio";

export type EQGoal = "warmth" | "harsh" | "vocal" | "treble" | "target";

export type FilterType = "lowShelf" | "highShelf" | "peaking" | "notch";

export interface EQFilter {
  id: number;
  type: FilterType;
  freq: number;
  gain: number;
  q: number;
}

export interface EQConstraints {
  bandCount: number;
  maxGain: number;
  qMin: number;
  qMax: number;
}

export interface EQResult {
  filters: EQFilter[];
  summary: string[];
}

export const DEFAULT_CONSTRAINTS: EQConstraints = {
  bandCount: 8,
  maxGain: 6,
  qMin: 0.5,
  qMax: 6,
};

// Clamp a value between min and max
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// Round to 1 decimal place
function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

// Find the average dB in a frequency range
function getAverageDbInRange(
  curve: FrequencyPoint[],
  minFreq: number,
  maxFreq: number
): number {
  const pointsInRange = curve.filter(p => p.freq >= minFreq && p.freq <= maxFreq);
  if (pointsInRange.length === 0) return 0;
  return pointsInRange.reduce((sum, p) => sum + p.db, 0) / pointsInRange.length;
}

// Find the peak dB and frequency in a range
function getPeakInRange(
  curve: FrequencyPoint[],
  minFreq: number,
  maxFreq: number,
  findMax: boolean = true
): { freq: number; db: number } | null {
  const pointsInRange = curve.filter(p => p.freq >= minFreq && p.freq <= maxFreq);
  if (pointsInRange.length === 0) return null;
  
  let peak = pointsInRange[0];
  for (const point of pointsInRange) {
    if (findMax ? point.db > peak.db : point.db < peak.db) {
      peak = point;
    }
  }
  return peak;
}

// Clamp filter values to constraints
function clampFilter(filter: Omit<EQFilter, "id">, constraints: EQConstraints): Omit<EQFilter, "id"> {
  return {
    type: filter.type,
    freq: Math.round(clamp(filter.freq, 20, 20000)),
    gain: round1(clamp(filter.gain, -constraints.maxGain, constraints.maxGain)),
    q: round1(clamp(filter.q, constraints.qMin, constraints.qMax)),
  };
}

// Validate and clamp all filters
function validateFilters(filters: Omit<EQFilter, "id">[], constraints: EQConstraints): EQFilter[] {
  // Take only up to bandCount filters
  const limited = filters.slice(0, constraints.bandCount);
  
  // Clamp all values and add IDs
  return limited
    .map((f, i) => ({
      id: i + 1,
      ...clampFilter(f, constraints),
    }))
    // Remove filters with zero gain
    .filter(f => Math.abs(f.gain) >= 0.5);
}

// Generate filters for "Add warmth" goal (bass shelf)
function generateWarmthFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const bassLevel = getAverageDbInRange(curve, 50, 200);
  const midLevel = getAverageDbInRange(curve, 500, 2000);
  
  // Calculate how much boost is appropriate
  const neededBoost = clamp(midLevel - bassLevel + 3, 2, constraints.maxGain);
  
  const rawFilters: Omit<EQFilter, "id">[] = [
    {
      type: "lowShelf",
      freq: 120,
      gain: neededBoost,
      q: 0.7
    }
  ];
  
  // If sub-bass is particularly weak, add subtle boost
  const subLevel = getAverageDbInRange(curve, 20, 60);
  if (subLevel < bassLevel - 3) {
    rawFilters.push({
      type: "peaking",
      freq: 50,
      gain: neededBoost * 0.6,
      q: 1.0
    });
  }
  
  const filters = validateFilters(rawFilters, constraints);
  
  return {
    filters,
    summary: [
      `Added ${filters[0]?.gain || neededBoost} dB low shelf at 120 Hz for warmth`,
      filters.length > 1 ? "Extended sub-bass presence around 50 Hz" : "Bass extension preserved",
      "Creates a fuller, warmer low-end"
    ]
  };
}

// Generate filters for "Reduce harshness" goal (2-5k dip)
function generateHarshFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const rawFilters: Omit<EQFilter, "id">[] = [];
  const summary: string[] = [];
  
  // Analyze 2-5 kHz region for peaks
  const peak = getPeakInRange(curve, 2000, 5000, true);
  
  if (peak && peak.db > -3) {
    // Target the actual peak
    const reduction = clamp(Math.abs(peak.db) + 2, 2, constraints.maxGain);
    rawFilters.push({
      type: "peaking",
      freq: peak.freq,
      gain: -reduction,
      q: 2.5
    });
    summary.push(`Reduced ${round1(reduction)} dB at ${peak.freq} Hz`);
  } else {
    // General reduction centered around 3kHz
    rawFilters.push({
      type: "peaking",
      freq: 3000,
      gain: -3,
      q: 1.5
    });
    summary.push("Applied 3 dB cut centered at 3 kHz");
  }
  
  // Check for secondary peak around 4-5 kHz
  const secondPeak = getPeakInRange(curve, 4000, 5500, true);
  if (secondPeak && secondPeak.db > 0 && Math.abs(secondPeak.freq - (peak?.freq || 0)) > 500) {
    rawFilters.push({
      type: "peaking",
      freq: secondPeak.freq,
      gain: -clamp(secondPeak.db + 1, 1.5, constraints.maxGain),
      q: 3.0
    });
    summary.push(`Tamed secondary peak at ${secondPeak.freq} Hz`);
  }
  
  summary.push("Reduces listening fatigue for extended sessions");
  
  const filters = validateFilters(rawFilters, constraints);
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "Clearer vocals" goal (1-3k gentle boost)
function generateVocalFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const rawFilters: Omit<EQFilter, "id">[] = [];
  const summary: string[] = [];
  
  // Analyze presence region
  const presenceLevel = getAverageDbInRange(curve, 1500, 3000);
  const midLevel = getAverageDbInRange(curve, 500, 1000);
  
  // Calculate needed boost (gentle)
  const neededBoost = clamp(midLevel - presenceLevel + 1.5, 1, constraints.maxGain * 0.6);
  
  // Main presence boost
  rawFilters.push({
    type: "peaking",
    freq: 2000,
    gain: neededBoost,
    q: 1.2
  });
  summary.push(`Boosted ${round1(neededBoost)} dB at 2 kHz for clarity`);
  
  // Optional: subtle boost for vocal body
  const bodyLevel = getAverageDbInRange(curve, 800, 1200);
  if (bodyLevel < midLevel - 1.5) {
    rawFilters.push({
      type: "peaking",
      freq: 1000,
      gain: neededBoost * 0.5,
      q: 1.5
    });
    summary.push("Added presence at 1 kHz for vocal body");
  }
  
  summary.push("Vocals will be more forward and articulate");
  
  const filters = validateFilters(rawFilters, constraints);
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "Soften treble" goal (6-9k dip)
function generateTrebleFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const rawFilters: Omit<EQFilter, "id">[] = [];
  const summary: string[] = [];
  
  // Analyze 6-9 kHz region
  const peak = getPeakInRange(curve, 6000, 9000, true);
  
  if (peak && peak.db > -2) {
    const reduction = clamp(Math.abs(peak.db) + 2, 2, constraints.maxGain);
    rawFilters.push({
      type: "peaking",
      freq: peak.freq,
      gain: -reduction,
      q: 3.5
    });
    summary.push(`Reduced ${round1(reduction)} dB peak at ${peak.freq} Hz`);
  } else {
    // General treble softening
    rawFilters.push({
      type: "peaking",
      freq: 7500,
      gain: -2.5,
      q: 2.0
    });
    summary.push("Applied 2.5 dB cut at 7.5 kHz");
  }
  
  // Check for sibilance around 8-10 kHz
  const sibilancePeak = getPeakInRange(curve, 8000, 10000, true);
  if (sibilancePeak && sibilancePeak.db > 0 && Math.abs(sibilancePeak.freq - (peak?.freq || 0)) > 800) {
    rawFilters.push({
      type: "peaking",
      freq: sibilancePeak.freq,
      gain: -clamp(sibilancePeak.db + 1, 1.5, constraints.maxGain),
      q: 4.0
    });
    summary.push(`Tamed sibilance at ${sibilancePeak.freq} Hz`);
  }
  
  // Optional high shelf for overall softening
  const highAvg = getAverageDbInRange(curve, 10000, 16000);
  if (highAvg > 2) {
    rawFilters.push({
      type: "highShelf",
      freq: 10000,
      gain: -clamp(highAvg * 0.5, 1, constraints.maxGain * 0.5),
      q: 0.7
    });
    summary.push("Rolled off upper air for smoother highs");
  }
  
  if (summary.length < 3) {
    summary.push("Reduces sharpness for relaxed listening");
  }
  
  const filters = validateFilters(rawFilters, constraints);
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "Match reference" goal
function generateTargetFilters(
  curve: FrequencyPoint[],
  target: TargetCurve,
  constraints: EQConstraints
): EQResult {
  const rawFilters: Omit<EQFilter, "id">[] = [];
  const summary: string[] = [];
  
  // Compute difference at each point
  const differences: { freq: number; diff: number }[] = [];
  
  for (const point of curve) {
    // Find closest target point
    const targetPoint = target.curve.reduce((closest, t) => 
      Math.abs(t.freq - point.freq) < Math.abs(closest.freq - point.freq) ? t : closest
    , target.curve[0]);
    
    if (targetPoint && Math.abs(targetPoint.freq - point.freq) / point.freq < 0.1) {
      differences.push({
        freq: point.freq,
        diff: targetPoint.db - point.db
      });
    }
  }
  
  // Find the biggest deviations
  const sortedByMagnitude = [...differences].sort((a, b) => 
    Math.abs(b.diff) - Math.abs(a.diff)
  );
  
  // Group nearby frequencies to avoid overlapping filters
  const usedFreqs: number[] = [];
  
  for (const deviation of sortedByMagnitude) {
    if (rawFilters.length >= constraints.bandCount) break;
    if (Math.abs(deviation.diff) < 1.5) continue; // Skip small deviations
    
    // Check if too close to an existing filter (within 1/3 octave)
    const tooClose = usedFreqs.some(f => 
      Math.abs(Math.log2(f) - Math.log2(deviation.freq)) < 0.33
    );
    if (tooClose) continue;
    
    // Choose Q based on frequency region
    let q = 2.0;
    if (deviation.freq < 200) q = 1.0;
    else if (deviation.freq < 1000) q = 1.5;
    else if (deviation.freq > 6000) q = 3.5;
    
    // Determine filter type
    let type: FilterType = "peaking";
    if (deviation.freq <= 50) type = "lowShelf";
    else if (deviation.freq >= 12000) type = "highShelf";
    
    rawFilters.push({
      type,
      freq: deviation.freq,
      gain: deviation.diff,
      q,
    });
    
    usedFreqs.push(deviation.freq);
  }
  
  // Sort filters by frequency
  rawFilters.sort((a, b) => a.freq - b.freq);
  
  const filters = validateFilters(rawFilters, constraints);
  
  // Generate summary
  const boosts = filters.filter(f => f.gain > 0);
  const cuts = filters.filter(f => f.gain < 0);
  
  if (boosts.length > 0) {
    const avgBoostFreq = boosts.reduce((s, f) => s + f.freq, 0) / boosts.length;
    if (avgBoostFreq < 300) summary.push("Boosted lows to match target bass response");
    else if (avgBoostFreq < 2000) summary.push("Enhanced midrange to match target presence");
    else summary.push("Added treble energy for target brightness");
  }
  
  if (cuts.length > 0) {
    const avgCutFreq = cuts.reduce((s, f) => s + f.freq, 0) / cuts.length;
    if (avgCutFreq < 300) summary.push("Reduced excess bass energy");
    else if (avgCutFreq < 5000) summary.push("Tamed peaks in the upper-midrange");
    else summary.push("Smoothed treble peaks for the target curve");
  }
  
  summary.push(`Applied ${filters.length} filters to match ${target.name}`);
  
  return { filters, summary: summary.slice(0, 3) };
}

interface UseEQGeneratorOptions {
  curve: FrequencyPoint[] | null;
  target: TargetCurve | null;
  constraints?: EQConstraints;
}

export function useEQGenerator({ 
  curve, 
  target, 
  constraints = DEFAULT_CONSTRAINTS 
}: UseEQGeneratorOptions) {
  
  const generateEQ = useCallback((goal: EQGoal): EQResult | null => {
    if (!curve || curve.length === 0) return null;
    
    switch (goal) {
      case "warmth":
        return generateWarmthFilters(curve, constraints);
      case "harsh":
        return generateHarshFilters(curve, constraints);
      case "vocal":
        return generateVocalFilters(curve, constraints);
      case "treble":
        return generateTrebleFilters(curve, constraints);
      case "target":
        if (!target) {
          return {
            filters: [],
            summary: [
              "No target curve selected",
              "Choose a reference from the sidebar",
              "Then generate again"
            ]
          };
        }
        return generateTargetFilters(curve, target, constraints);
      default:
        return null;
    }
  }, [curve, target, constraints]);

  return {
    generateEQ,
    defaultConstraints: DEFAULT_CONSTRAINTS
  };
}

// Helper to format filter type for display
export function formatFilterType(type: FilterType): string {
  switch (type) {
    case "lowShelf": return "Low Shelf";
    case "highShelf": return "High Shelf";
    case "peaking": return "Peak";
    case "notch": return "Notch";
    default: return type;
  }
}

// Helper to format frequency for display
export function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    return `${(freq / 1000).toFixed(freq % 100 === 0 ? 0 : 1)}k`;
  }
  return freq.toString();
}

// Calculate recommended preamp (negative of max positive gain)
export function calculatePreamp(filters: EQFilter[]): number {
  if (filters.length === 0) return 0;
  const maxGain = Math.max(0, ...filters.map(f => f.gain));
  return maxGain > 0 ? round1(-maxGain - 0.5) : 0;
}
