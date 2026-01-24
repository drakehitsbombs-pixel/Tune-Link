import { supabase } from "@/integrations/supabase/client";

export interface CurvePoint {
  freq: number;
  db: number;
}

export interface ParsedCurve {
  channel: "L" | "R" | "avg";
  data: CurvePoint[];
  source?: string;
}

export interface CurveData {
  left?: CurvePoint[];
  right?: CurvePoint[];
  avg?: CurvePoint[];
}

export interface FetchCurveResult {
  success: boolean;
  curves?: CurveData;
  error?: string;
  source: "cache" | "database" | "remote" | "local";
}

// Local storage cache key prefix
const CURVE_CACHE_PREFIX = "tunelink_curve_";
const CURVE_CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

interface LocalCacheEntry {
  curves: CurveData;
  timestamp: number;
  source: string;
}

// Get curve from localStorage cache
function getLocalCache(fileRef: string): CurveData | null {
  try {
    const key = CURVE_CACHE_PREFIX + btoa(fileRef);
    const cached = localStorage.getItem(key);
    if (!cached) return null;

    const entry: LocalCacheEntry = JSON.parse(cached);
    const age = Date.now() - entry.timestamp;
    
    if (age > CURVE_CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    
    return entry.curves;
  } catch {
    return null;
  }
}

// Save curve to localStorage cache
function setLocalCache(fileRef: string, curves: CurveData, source: string): void {
  try {
    const key = CURVE_CACHE_PREFIX + btoa(fileRef);
    const entry: LocalCacheEntry = {
      curves,
      timestamp: Date.now(),
      source,
    };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // localStorage might be full, ignore
  }
}

// Parse frequency response text file format
// Common formats:
// 1. Tab/space separated: "20 -5.2" or "20\t-5.2"
// 2. CSV: "20,-5.2"
// 3. REW format with headers
export function parseCurveTxt(text: string): CurvePoint[] {
  const lines = text.trim().split("\n");
  const points: CurvePoint[] = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines, comments, and headers
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("*") || trimmed.startsWith("//")) {
      continue;
    }
    
    // Skip REW header lines
    if (trimmed.toLowerCase().includes("frequency") || trimmed.toLowerCase().includes("hz")) {
      continue;
    }
    
    // Try different separators
    let parts: string[];
    if (trimmed.includes("\t")) {
      parts = trimmed.split("\t");
    } else if (trimmed.includes(",")) {
      parts = trimmed.split(",");
    } else {
      parts = trimmed.split(/\s+/);
    }
    
    if (parts.length >= 2) {
      const freq = parseFloat(parts[0]);
      const db = parseFloat(parts[1]);
      
      // Validate the values
      if (isFinite(freq) && isFinite(db) && freq > 0 && freq <= 30000) {
        points.push({ freq, db });
      }
    }
  }
  
  // Sort by frequency
  points.sort((a, b) => a.freq - b.freq);
  
  return points;
}

// Validate curve data
export function validateCurve(curve: CurvePoint[]): { valid: boolean; error?: string } {
  if (!curve || !Array.isArray(curve)) {
    return { valid: false, error: "Curve data is not an array" };
  }
  
  if (curve.length < 5) {
    return { valid: false, error: "Curve has too few data points (minimum 5)" };
  }
  
  // Check for valid frequency range (should cover at least 100Hz to 10kHz)
  const freqs = curve.map(p => p.freq);
  const minFreq = Math.min(...freqs);
  const maxFreq = Math.max(...freqs);
  
  if (minFreq > 100 || maxFreq < 10000) {
    return { valid: false, error: `Curve frequency range too narrow (${minFreq}Hz - ${maxFreq}Hz)` };
  }
  
  // Check for NaN or Infinity values
  for (const point of curve) {
    if (!isFinite(point.freq) || !isFinite(point.db)) {
      return { valid: false, error: "Curve contains invalid (NaN/Infinity) values" };
    }
  }
  
  return { valid: true };
}

// Fetch curve from database cache
async function fetchFromDatabaseCache(modelId: string, fileRef: string): Promise<CurveData | null> {
  try {
    const { data, error } = await supabase
      .from("curve_cache")
      .select("channel, curve_data")
      .eq("model_id", modelId)
      .eq("file_ref", fileRef);
    
    if (error || !data || data.length === 0) {
      return null;
    }
    
    const curves: CurveData = {};
    for (const row of data) {
      const channel = (row.channel as string)?.toLowerCase();
      const curveData = row.curve_data as unknown as CurvePoint[];
      
      if (channel === "l" || channel === "left") {
        curves.left = curveData;
      } else if (channel === "r" || channel === "right") {
        curves.right = curveData;
      } else {
        curves.avg = curveData;
      }
    }
    
    return Object.keys(curves).length > 0 ? curves : null;
  } catch {
    return null;
  }
}

// Main function to fetch curve for a model
export async function fetchCurve(
  modelId: string,
  fileRef: string,
  options?: { skipLocalCache?: boolean; skipDbCache?: boolean }
): Promise<FetchCurveResult> {
  const { skipLocalCache = false, skipDbCache = false } = options || {};
  
  // 1. Check localStorage cache first (fastest)
  if (!skipLocalCache) {
    const localCached = getLocalCache(fileRef);
    if (localCached) {
      return { success: true, curves: localCached, source: "cache" };
    }
  }
  
  // 2. Check database cache
  if (!skipDbCache) {
    const dbCached = await fetchFromDatabaseCache(modelId, fileRef);
    if (dbCached) {
      // Also store in local cache for faster future access
      setLocalCache(fileRef, dbCached, "database");
      return { success: true, curves: dbCached, source: "database" };
    }
  }
  
  // 3. No cached data available - curve needs to be uploaded/imported
  return {
    success: false,
    error: "Curve data not available. Use the import feature to add measurement data.",
    source: "local",
  };
}

// Clear all local curve caches
export function clearLocalCurveCache(): void {
  const keysToRemove: string[] = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(CURVE_CACHE_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
}

// Get cache stats
export function getCurvesCacheStats(): { count: number; sizeKB: number } {
  let count = 0;
  let size = 0;
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(CURVE_CACHE_PREFIX)) {
      count++;
      const value = localStorage.getItem(key);
      if (value) {
        size += value.length * 2; // UTF-16 characters = 2 bytes each
      }
    }
  }
  
  return { count, sizeKB: Math.round(size / 1024) };
}
