import { FrequencyPoint, HeadphoneModel } from "@/types/audio";

/**
 * Simple moving average smoothing
 */
export function smoothCurve(
  points: FrequencyPoint[],
  smoothingLevel: number
): FrequencyPoint[] {
  if (smoothingLevel === 0 || points.length < 3) return points;

  // Convert smoothing 0-10 to window size (1-11 points, odd numbers)
  const windowSize = Math.max(1, Math.floor(smoothingLevel) * 2 + 1);
  const halfWindow = Math.floor(windowSize / 2);

  return points.map((point, index) => {
    const start = Math.max(0, index - halfWindow);
    const end = Math.min(points.length, index + halfWindow + 1);
    const window = points.slice(start, end);
    const avgDb = window.reduce((sum, p) => sum + p.db, 0) / window.length;

    return { freq: point.freq, db: avgDb };
  });
}

/**
 * Average left and right channels
 */
export function averageChannels(
  left: FrequencyPoint[],
  right: FrequencyPoint[]
): FrequencyPoint[] {
  return left.map((point, i) => ({
    freq: point.freq,
    db: (point.db + (right[i]?.db ?? point.db)) / 2,
  }));
}

/**
 * Get curve data based on channel mode
 */
export type ChannelMode = "left" | "right" | "avg";

export function getCurveData(
  model: HeadphoneModel,
  channelMode: ChannelMode
): FrequencyPoint[] {
  switch (channelMode) {
    case "left":
      return model.curves.left;
    case "right":
      return model.curves.right;
    case "avg":
    default:
      return averageChannels(model.curves.left, model.curves.right);
  }
}

/**
 * Normalize curve to 0dB at a reference frequency
 */
export function normalizeCurve(
  points: FrequencyPoint[],
  referenceFreq: number
): FrequencyPoint[] {
  // Find the closest point to reference frequency
  let closestPoint = points[0];
  let minDiff = Math.abs(points[0].freq - referenceFreq);

  for (const point of points) {
    const diff = Math.abs(point.freq - referenceFreq);
    if (diff < minDiff) {
      minDiff = diff;
      closestPoint = point;
    }
  }

  const offset = closestPoint.db;

  return points.map((point) => ({
    freq: point.freq,
    db: point.db - offset,
  }));
}

/**
 * Calculate difference between two curves
 */
export function calculateDelta(
  curveA: FrequencyPoint[],
  curveB: FrequencyPoint[]
): FrequencyPoint[] {
  return curveA.map((point, i) => ({
    freq: point.freq,
    db: point.db - (curveB[i]?.db ?? 0),
  }));
}

/**
 * Downsample curve data for improved rendering performance when zoomed out
 * Uses LTTB (Largest Triangle Three Buckets) inspired algorithm for perceptual accuracy
 */
export function downsampleCurve(
  points: FrequencyPoint[],
  targetPoints: number
): FrequencyPoint[] {
  if (points.length <= targetPoints) return points;
  if (targetPoints < 2) return [points[0], points[points.length - 1]];

  const result: FrequencyPoint[] = [];
  
  // Always include first point
  result.push(points[0]);
  
  // Calculate bucket size
  const bucketSize = (points.length - 2) / (targetPoints - 2);
  
  let prevSelected = 0;
  
  for (let i = 0; i < targetPoints - 2; i++) {
    // Calculate bucket boundaries
    const bucketStart = Math.floor((i + 1) * bucketSize) + 1;
    const bucketEnd = Math.floor((i + 2) * bucketSize) + 1;
    const actualEnd = Math.min(bucketEnd, points.length - 1);
    
    // Calculate average point in next bucket for reference
    let avgX = 0, avgY = 0;
    const nextBucketStart = bucketEnd;
    const nextBucketEnd = Math.min(Math.floor((i + 3) * bucketSize) + 1, points.length);
    const nextBucketSize = Math.max(1, nextBucketEnd - nextBucketStart);
    
    for (let j = nextBucketStart; j < nextBucketEnd; j++) {
      avgX += Math.log10(points[j].freq);
      avgY += points[j].db;
    }
    avgX /= nextBucketSize;
    avgY /= nextBucketSize;
    
    // Find point in current bucket that creates largest triangle
    let maxArea = -1;
    let selectedIndex = bucketStart;
    
    const prevX = Math.log10(points[prevSelected].freq);
    const prevY = points[prevSelected].db;
    
    for (let j = bucketStart; j < actualEnd; j++) {
      const currX = Math.log10(points[j].freq);
      const currY = points[j].db;
      
      // Triangle area calculation
      const area = Math.abs(
        (prevX - avgX) * (currY - prevY) -
        (prevX - currX) * (avgY - prevY)
      );
      
      if (area > maxArea) {
        maxArea = area;
        selectedIndex = j;
      }
    }
    
    result.push(points[selectedIndex]);
    prevSelected = selectedIndex;
  }
  
  // Always include last point
  result.push(points[points.length - 1]);
  
  return result;
}

/**
 * Validate curve data to prevent crashes
 */
export function validateCurveData(points: FrequencyPoint[] | undefined | null): {
  isValid: boolean;
  error?: string;
  data: FrequencyPoint[];
} {
  if (!points) {
    return { isValid: false, error: "No curve data provided", data: [] };
  }
  
  if (!Array.isArray(points)) {
    return { isValid: false, error: "Curve data is not an array", data: [] };
  }
  
  if (points.length === 0) {
    return { isValid: false, error: "Curve data is empty", data: [] };
  }
  
  // Check for valid frequency points
  const invalidPoints = points.filter(
    (p) => typeof p.freq !== "number" || typeof p.db !== "number" || 
           isNaN(p.freq) || isNaN(p.db) || !isFinite(p.freq) || !isFinite(p.db)
  );
  
  if (invalidPoints.length > 0) {
    // Filter out invalid points but continue
    const validPoints = points.filter(
      (p) => typeof p.freq === "number" && typeof p.db === "number" &&
             !isNaN(p.freq) && !isNaN(p.db) && isFinite(p.freq) && isFinite(p.db)
    );
    
    if (validPoints.length < 2) {
      return { 
        isValid: false, 
        error: `Too many invalid data points (${invalidPoints.length}/${points.length})`, 
        data: [] 
      };
    }
    
    return { 
      isValid: true, 
      error: `${invalidPoints.length} invalid points filtered`, 
      data: validPoints 
    };
  }
  
  return { isValid: true, data: points };
}
