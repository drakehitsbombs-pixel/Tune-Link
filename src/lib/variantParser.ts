/**
 * Variant parsing utilities for headphone measurement variants.
 * Parses raw suffix strings like "(volume: 50% :: firmware: 8A357)" into structured data.
 */

export interface ParsedVariant {
  index: number;
  fileRef: string;
  suffix: string;
  rawLabel: string;
  
  // Extracted fields
  volume: number | null;
  firmware: string | null;
  accommodation: {
    category: string;
    intensity: string | null;
  } | null;
  
  // Display helpers
  displayLabel: string;
  groupKey: string;
}

export interface VariantGroup {
  key: string;
  label: string;
  type: "firmware" | "accommodation" | "default";
  variants: ParsedVariant[];
}

// Known volume levels (as percentages)
const VOLUME_PATTERN = /volume[:\s]*(\d+(?:\.\d+)?)\s*%/i;

// Firmware pattern (letter followed by digits)
const FIRMWARE_PATTERN = /firmware[:\s]*([A-Za-z0-9]+)/i;

// Accommodation patterns
const ACCOMMODATION_CATEGORIES = [
  "balanced tone",
  "vocal range",
  "brightness",
  "warmth",
  "bass emphasis",
  "clarity",
  "neutral",
  "reference",
];

const INTENSITY_LEVELS = ["slight", "moderate", "strong", "heavy", "light"];

/**
 * Parse a single suffix string into structured data
 */
function parseSuffix(suffix: string): {
  volume: number | null;
  firmware: string | null;
  accommodation: { category: string; intensity: string | null } | null;
} {
  const lowered = suffix.toLowerCase();
  
  // Extract volume
  const volumeMatch = suffix.match(VOLUME_PATTERN);
  const volume = volumeMatch ? parseFloat(volumeMatch[1]) : null;
  
  // Extract firmware
  const firmwareMatch = suffix.match(FIRMWARE_PATTERN);
  const firmware = firmwareMatch ? firmwareMatch[1].toUpperCase() : null;
  
  // Extract accommodation
  let accommodation: { category: string; intensity: string | null } | null = null;
  
  for (const category of ACCOMMODATION_CATEGORIES) {
    if (lowered.includes(category)) {
      // Look for intensity modifier
      let intensity: string | null = null;
      for (const level of INTENSITY_LEVELS) {
        if (lowered.includes(level)) {
          intensity = level;
          break;
        }
      }
      accommodation = { category, intensity };
      break;
    }
  }
  
  return { volume, firmware, accommodation };
}

/**
 * Create a human-friendly display label from parsed data
 */
function createDisplayLabel(parsed: {
  volume: number | null;
  firmware: string | null;
  accommodation: { category: string; intensity: string | null } | null;
}, fallbackIndex: number): string {
  const parts: string[] = [];
  
  if (parsed.firmware) {
    parts.push(`Firmware ${parsed.firmware}`);
  }
  
  if (parsed.accommodation) {
    const cat = parsed.accommodation.category
      .split(" ")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    
    if (parsed.accommodation.intensity) {
      const int = parsed.accommodation.intensity.charAt(0).toUpperCase() + 
                  parsed.accommodation.intensity.slice(1);
      parts.push(`${cat} • ${int}`);
    } else {
      parts.push(cat);
    }
  }
  
  if (parsed.volume !== null) {
    const volStr = Number.isInteger(parsed.volume) 
      ? `${parsed.volume}%` 
      : `${parsed.volume}%`;
    parts.push(`Volume ${volStr}`);
  }
  
  if (parts.length === 0) {
    return `Variant ${fallbackIndex + 1}`;
  }
  
  return parts.join(" • ");
}

/**
 * Parse all variants from fileRefs and suffixLabels arrays
 */
export function parseVariants(
  fileRefs: string[],
  suffixLabels: string[]
): ParsedVariant[] {
  return fileRefs.map((fileRef, index) => {
    const suffix = suffixLabels[index] || "";
    const rawLabel = suffix || `Variant ${index + 1}`;
    const parsed = parseSuffix(suffix);
    
    // Create group key based on primary differentiator
    let groupKey = "default";
    if (parsed.firmware) {
      groupKey = `firmware:${parsed.firmware}`;
    } else if (parsed.accommodation) {
      groupKey = `accommodation:${parsed.accommodation.category}`;
    }
    
    return {
      index,
      fileRef,
      suffix,
      rawLabel,
      volume: parsed.volume,
      firmware: parsed.firmware,
      accommodation: parsed.accommodation,
      displayLabel: createDisplayLabel(parsed, index),
      groupKey,
    };
  });
}

/**
 * Group variants by firmware or accommodation
 */
export function groupVariants(variants: ParsedVariant[]): VariantGroup[] {
  const groups = new Map<string, VariantGroup>();
  
  for (const variant of variants) {
    if (!groups.has(variant.groupKey)) {
      let label: string;
      let type: VariantGroup["type"] = "default";
      
      if (variant.groupKey.startsWith("firmware:")) {
        label = `Firmware ${variant.firmware}`;
        type = "firmware";
      } else if (variant.groupKey.startsWith("accommodation:")) {
        const cat = variant.accommodation!.category
          .split(" ")
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        label = cat;
        type = "accommodation";
      } else {
        label = "Standard";
        type = "default";
      }
      
      groups.set(variant.groupKey, {
        key: variant.groupKey,
        label,
        type,
        variants: [],
      });
    }
    
    groups.get(variant.groupKey)!.variants.push(variant);
  }
  
  // Sort variants within each group by volume
  for (const group of groups.values()) {
    group.variants.sort((a, b) => {
      // Null volumes go last
      if (a.volume === null && b.volume === null) return a.index - b.index;
      if (a.volume === null) return 1;
      if (b.volume === null) return -1;
      return a.volume - b.volume;
    });
  }
  
  // Sort groups: firmware first (descending), then accommodation, then default
  const sortedGroups = Array.from(groups.values()).sort((a, b) => {
    if (a.type === "firmware" && b.type !== "firmware") return -1;
    if (a.type !== "firmware" && b.type === "firmware") return 1;
    
    if (a.type === "firmware" && b.type === "firmware") {
      // Higher firmware code first
      return b.key.localeCompare(a.key);
    }
    
    if (a.type === "accommodation" && b.type === "default") return -1;
    if (a.type === "default" && b.type === "accommodation") return 1;
    
    return a.key.localeCompare(b.key);
  });
  
  return sortedGroups;
}

/**
 * Find the default variant to select
 * - Prefer highest firmware group
 * - Within that, prefer 50% volume or closest
 */
export function findDefaultVariant(variants: ParsedVariant[]): number {
  if (variants.length === 0) return 0;
  if (variants.length === 1) return 0;
  
  const groups = groupVariants(variants);
  
  // Get first group (highest priority - highest firmware if exists)
  const primaryGroup = groups[0];
  if (!primaryGroup || primaryGroup.variants.length === 0) return 0;
  
  // Find variant closest to 50% volume
  const variantsInGroup = primaryGroup.variants;
  
  // Look for exact 50%
  const exact50 = variantsInGroup.find(v => v.volume === 50);
  if (exact50) return exact50.index;
  
  // Find closest to 50%
  let closest = variantsInGroup[0];
  let closestDiff = Math.abs((closest.volume || 0) - 50);
  
  for (const v of variantsInGroup) {
    if (v.volume !== null) {
      const diff = Math.abs(v.volume - 50);
      if (diff < closestDiff) {
        closest = v;
        closestDiff = diff;
      }
    }
  }
  
  return closest.index;
}

/**
 * Check if variants have multiple firmware groups
 */
export function hasMultipleFirmwares(variants: ParsedVariant[]): boolean {
  const firmwares = new Set(variants.map(v => v.firmware).filter(Boolean));
  return firmwares.size > 1;
}

/**
 * Local storage key for remembered variant selection
 */
export function getVariantStorageKey(modelId: string): string {
  return `tunelink_variant_${modelId}`;
}

/**
 * Get remembered variant index for a model
 */
export function getRememberedVariant(modelId: string): number | null {
  try {
    const stored = localStorage.getItem(getVariantStorageKey(modelId));
    if (stored !== null) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed) && parsed >= 0) {
        return parsed;
      }
    }
  } catch {
    // localStorage not available
  }
  return null;
}

/**
 * Remember variant selection for a model
 */
export function setRememberedVariant(modelId: string, variantIndex: number): void {
  try {
    localStorage.setItem(getVariantStorageKey(modelId), String(variantIndex));
  } catch {
    // localStorage not available
  }
}

/**
 * Search variants by query string
 */
export function searchVariants(variants: ParsedVariant[], query: string): ParsedVariant[] {
  if (!query.trim()) return variants;
  
  const loweredQuery = query.toLowerCase().trim();
  
  return variants.filter(v => {
    // Search in display label
    if (v.displayLabel.toLowerCase().includes(loweredQuery)) return true;
    
    // Search in raw suffix
    if (v.suffix.toLowerCase().includes(loweredQuery)) return true;
    
    // Search in firmware
    if (v.firmware && v.firmware.toLowerCase().includes(loweredQuery)) return true;
    
    // Search in accommodation
    if (v.accommodation?.category.toLowerCase().includes(loweredQuery)) return true;
    if (v.accommodation?.intensity?.toLowerCase().includes(loweredQuery)) return true;
    
    // Search volume as string (e.g., "62.5", "50")
    if (v.volume !== null && String(v.volume).includes(loweredQuery)) return true;
    
    return false;
  });
}
