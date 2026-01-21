import { useMemo, useCallback } from "react";
import { FrequencyPoint, HeadphoneModel, TargetCurve } from "@/types/audio";

export type EQGoal = "bass" | "harsh" | "vocal" | "sibilance" | "target";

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

const DEFAULT_CONSTRAINTS: EQConstraints = {
  bandCount: 8,
  maxGain: 6,
  qMin: 0.5,
  qMax: 6,
};

// Average left and right channels
function averageChannels(left: FrequencyPoint[], right: FrequencyPoint[]): FrequencyPoint[] {
  return left.map((point, i) => ({
    freq: point.freq,
    db: (point.db + (right[i]?.db ?? point.db)) / 2
  }));
}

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
  maxFreq: number
): { freq: number; db: number } | null {
  const pointsInRange = curve.filter(p => p.freq >= minFreq && p.freq <= maxFreq);
  if (pointsInRange.length === 0) return null;
  
  let peak = pointsInRange[0];
  for (const point of pointsInRange) {
    if (Math.abs(point.db) > Math.abs(peak.db)) {
      peak = point;
    }
  }
  return peak;
}

// Generate filters for "More bass" goal
function generateBassFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const bassLevel = getAverageDbInRange(curve, 20, 200);
  const midLevel = getAverageDbInRange(curve, 500, 2000);
  
  // How much boost is needed to bring bass above mids
  const neededBoost = clamp(midLevel - bassLevel + 3, 1, constraints.maxGain);
  
  const filters: EQFilter[] = [
    {
      id: 1,
      type: "lowShelf",
      freq: 105,
      gain: round1(neededBoost),
      q: 0.7
    }
  ];
  
  // If sub-bass is particularly weak, add another boost
  const subLevel = getAverageDbInRange(curve, 20, 60);
  if (subLevel < bassLevel - 2) {
    filters.push({
      id: 2,
      type: "peaking",
      freq: 40,
      gain: round1(clamp(neededBoost * 0.7, 1, constraints.maxGain)),
      q: 1.0
    });
  }
  
  return {
    filters,
    summary: [
      `Added ${round1(neededBoost)} dB low shelf at 105 Hz for fuller bass`,
      subLevel < bassLevel - 2 ? "Boosted sub-bass around 40 Hz" : "Bass extension is already good",
      "Keeps mids and highs unchanged"
    ]
  };
}

// Generate filters for "Less harsh" goal
function generateHarshFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const filters: EQFilter[] = [];
  const summary: string[] = [];
  
  // Analyze 2-5 kHz region for peaks
  const peak = getPeakInRange(curve, 2000, 5000);
  
  if (peak && peak.db > 0) {
    const reduction = clamp(peak.db + 2, 2, constraints.maxGain);
    filters.push({
      id: 1,
      type: "peaking",
      freq: peak.freq,
      gain: round1(-reduction),
      q: clamp(2.5, constraints.qMin, constraints.qMax)
    });
    summary.push(`Reduced ${round1(reduction)} dB at ${peak.freq} Hz to tame harshness`);
  } else {
    // General reduction in the presence region
    filters.push({
      id: 1,
      type: "peaking",
      freq: 3000,
      gain: round1(-clamp(3, 1, constraints.maxGain)),
      q: 1.5
    });
    summary.push("Applied gentle 3 dB cut at 3 kHz for smoother presence");
  }
  
  // Check for additional peak around 4-5 kHz
  const secondPeak = getPeakInRange(curve, 4000, 5500);
  if (secondPeak && secondPeak.db > 2 && secondPeak.freq !== peak?.freq) {
    filters.push({
      id: 2,
      type: "peaking",
      freq: secondPeak.freq,
      gain: round1(-clamp(secondPeak.db, 1, constraints.maxGain)),
      q: 3.0
    });
    summary.push(`Reduced upper-mid peak at ${secondPeak.freq} Hz`);
  }
  
  summary.push("Reduces listening fatigue for extended sessions");
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "More vocal clarity" goal
function generateVocalFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const filters: EQFilter[] = [];
  const summary: string[] = [];
  
  // Analyze 1-3 kHz for presence
  const presenceLevel = getAverageDbInRange(curve, 1000, 3000);
  const midLevel = getAverageDbInRange(curve, 500, 1000);
  
  // If presence is recessed, boost it
  const neededBoost = clamp(midLevel - presenceLevel + 2, 1, constraints.maxGain);
  
  filters.push({
    id: 1,
    type: "peaking",
    freq: 2000,
    gain: round1(neededBoost),
    q: clamp(1.5, constraints.qMin, constraints.qMax)
  });
  summary.push(`Boosted ${round1(neededBoost)} dB at 2 kHz for vocal presence`);
  
  // Optional: slight boost at 1.2 kHz for body
  if (presenceLevel < midLevel - 1) {
    filters.push({
      id: 2,
      type: "peaking",
      freq: 1200,
      gain: round1(clamp(neededBoost * 0.5, 0.5, constraints.maxGain)),
      q: 2.0
    });
    summary.push("Added warmth at 1.2 kHz for vocal body");
  }
  
  summary.push("Vocals will sound more forward and articulate");
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "Less sibilance" goal
function generateSibilanceFilters(
  curve: FrequencyPoint[],
  constraints: EQConstraints
): EQResult {
  const filters: EQFilter[] = [];
  const summary: string[] = [];
  
  // Analyze 6-9 kHz region
  const peak = getPeakInRange(curve, 6000, 9000);
  
  if (peak && peak.db > 0) {
    const reduction = clamp(peak.db + 2, 2, constraints.maxGain);
    filters.push({
      id: 1,
      type: "peaking",
      freq: peak.freq,
      gain: round1(-reduction),
      q: clamp(4.0, constraints.qMin, constraints.qMax)
    });
    summary.push(`Reduced ${round1(reduction)} dB at ${peak.freq} Hz sibilance peak`);
  } else {
    // General sibilance reduction
    filters.push({
      id: 1,
      type: "peaking",
      freq: 7500,
      gain: round1(-clamp(3, 1, constraints.maxGain)),
      q: 3.0
    });
    summary.push("Applied 3 dB cut at 7.5 kHz for smoother S sounds");
  }
  
  // Check for secondary peak
  const secondPeak = getPeakInRange(curve, 8000, 10000);
  if (secondPeak && secondPeak.db > 1 && filters.length < constraints.bandCount) {
    filters.push({
      id: 2,
      type: "peaking",
      freq: secondPeak.freq,
      gain: round1(-clamp(secondPeak.db, 1, constraints.maxGain)),
      q: 4.0
    });
    summary.push(`Tamed secondary peak at ${secondPeak.freq} Hz`);
  }
  
  summary.push("Harsh 'S' and 'T' sounds will be less fatiguing");
  
  return { filters, summary: summary.slice(0, 3) };
}

// Generate filters for "Match target" goal
function generateTargetFilters(
  curve: FrequencyPoint[],
  target: TargetCurve,
  constraints: EQConstraints
): EQResult {
  const filters: EQFilter[] = [];
  const summary: string[] = [];
  
  // Compute difference at each point
  const differences: { freq: number; diff: number }[] = [];
  
  for (const point of curve) {
    const targetPoint = target.curve.find(t => t.freq === point.freq);
    if (targetPoint) {
      differences.push({
        freq: point.freq,
        diff: targetPoint.db - point.db
      });
    }
  }
  
  // Find the biggest deviations (both positive and negative)
  const sortedByMagnitude = [...differences].sort((a, b) => 
    Math.abs(b.diff) - Math.abs(a.diff)
  );
  
  // Group nearby frequencies to avoid overlapping filters
  const usedFreqs: number[] = [];
  let filterId = 1;
  
  for (const deviation of sortedByMagnitude) {
    if (filters.length >= constraints.bandCount) break;
    if (Math.abs(deviation.diff) < 1) continue; // Skip small deviations
    
    // Check if too close to an existing filter
    const tooClose = usedFreqs.some(f => 
      Math.abs(Math.log10(f) - Math.log10(deviation.freq)) < 0.15
    );
    if (tooClose) continue;
    
    const gain = clamp(deviation.diff, -constraints.maxGain, constraints.maxGain);
    
    // Choose Q based on frequency (wider for bass, narrower for treble)
    let q = 2.0;
    if (deviation.freq < 200) q = 1.0;
    else if (deviation.freq > 5000) q = 3.0;
    q = clamp(q, constraints.qMin, constraints.qMax);
    
    // Determine filter type
    let type: FilterType = "peaking";
    if (deviation.freq <= 60) type = "lowShelf";
    
    filters.push({
      id: filterId++,
      type,
      freq: deviation.freq,
      gain: round1(gain),
      q: round1(q)
    });
    
    usedFreqs.push(deviation.freq);
  }
  
  // Sort filters by frequency
  filters.sort((a, b) => a.freq - b.freq);
  
  // Renumber filters
  filters.forEach((f, i) => f.id = i + 1);
  
  // Generate summary
  const boosts = filters.filter(f => f.gain > 0);
  const cuts = filters.filter(f => f.gain < 0);
  
  if (boosts.length > 0) {
    const avgBoostFreq = boosts.reduce((s, f) => s + f.freq, 0) / boosts.length;
    if (avgBoostFreq < 500) summary.push("Boosted low frequencies to match target bass");
    else if (avgBoostFreq < 2000) summary.push("Enhanced midrange presence");
    else summary.push("Added treble energy for brightness");
  }
  
  if (cuts.length > 0) {
    const avgCutFreq = cuts.reduce((s, f) => s + f.freq, 0) / cuts.length;
    if (avgCutFreq < 500) summary.push("Reduced excess bass");
    else if (avgCutFreq < 5000) summary.push("Tamed peaks in the presence region");
    else summary.push("Smoothed out treble peaks");
  }
  
  summary.push(`Applied ${filters.length} filters to match ${target.name} target`);
  
  return { filters, summary: summary.slice(0, 3) };
}

interface UseEQGeneratorOptions {
  currentModel: HeadphoneModel | null;
  target: TargetCurve | null;
  constraints?: EQConstraints;
}

export function useEQGenerator({ 
  currentModel, 
  target, 
  constraints = DEFAULT_CONSTRAINTS 
}: UseEQGeneratorOptions) {
  
  const generateEQ = useCallback((goal: EQGoal): EQResult | null => {
    if (!currentModel) return null;
    
    // Get averaged curve
    const curve = averageChannels(currentModel.curves.left, currentModel.curves.right);
    
    switch (goal) {
      case "bass":
        return generateBassFilters(curve, constraints);
      case "harsh":
        return generateHarshFilters(curve, constraints);
      case "vocal":
        return generateVocalFilters(curve, constraints);
      case "sibilance":
        return generateSibilanceFilters(curve, constraints);
      case "target":
        if (!target) {
          return {
            filters: [],
            summary: ["No target selected", "Choose a target curve from the sidebar", "Then click Generate again"]
          };
        }
        return generateTargetFilters(curve, target, constraints);
      default:
        return null;
    }
  }, [currentModel, target, constraints]);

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
    case "peaking": return "Peaking";
    case "notch": return "Notch";
    default: return type;
  }
}

// Helper to format frequency for display
export function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    return `${(freq / 1000).toFixed(freq % 1000 === 0 ? 0 : 1)}k`;
  }
  return freq.toString();
}
