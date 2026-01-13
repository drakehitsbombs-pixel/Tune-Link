// Preset generation based on user preferences
export interface PresetValues {
  name: string;
  description: string;
  bands: {
    frequency: string;
    gain: number;
  }[];
}

export interface GeneratedPresets {
  warmSmooth: PresetValues;
  balanced: PresetValues;
  funBassSparkle: PresetValues;
}

export function generatePresets(
  trebleSensitive: boolean,
  bassPreference: 'light' | 'medium' | 'heavy',
  biggestIssue: string
): GeneratedPresets {
  // Base values that get adjusted
  const bassBoost = {
    light: { sub: 1, bass: 1 },
    medium: { sub: 3, bass: 2.5 },
    heavy: { sub: 5, bass: 4 },
  }[bassPreference];

  const trebleCut = trebleSensitive ? -2 : 0;
  
  // Adjust for biggest issue
  let issueAdjust = { sub: 0, bass: 0, lowMid: 0, mid: 0, upperMid: 0, presence: 0, treble: 0 };
  
  switch (biggestIssue) {
    case 'harsh':
      issueAdjust = { sub: 0, bass: 0, lowMid: 0, mid: 0, upperMid: -1.5, presence: -2, treble: -1.5 };
      break;
    case 'shouty':
      issueAdjust = { sub: 0, bass: 0, lowMid: 0, mid: -2, upperMid: -2.5, presence: 0, treble: 0 };
      break;
    case 'thin':
      issueAdjust = { sub: 2, bass: 2, lowMid: 1, mid: 0, upperMid: 0, presence: 0, treble: 0 };
      break;
    case 'boomy':
      issueAdjust = { sub: -2, bass: -2.5, lowMid: -1, mid: 0, upperMid: 0, presence: 0, treble: 0 };
      break;
    case 'fatigue':
      issueAdjust = { sub: 0, bass: 0, lowMid: 0, mid: -1, upperMid: -2, presence: -2.5, treble: -1.5 };
      break;
  }

  return {
    warmSmooth: {
      name: "Warm & Smooth",
      description: "Relaxed highs, rich mids, comfortable for long listening sessions.",
      bands: [
        { frequency: "32 Hz", gain: round(bassBoost.sub + 1 + issueAdjust.sub) },
        { frequency: "64 Hz", gain: round(bassBoost.bass + 0.5 + issueAdjust.bass) },
        { frequency: "125 Hz", gain: round(1 + issueAdjust.lowMid) },
        { frequency: "250 Hz", gain: round(0.5 + issueAdjust.lowMid) },
        { frequency: "500 Hz", gain: round(0 + issueAdjust.mid) },
        { frequency: "1 kHz", gain: round(-0.5 + issueAdjust.mid) },
        { frequency: "2 kHz", gain: round(-1 + issueAdjust.upperMid) },
        { frequency: "4 kHz", gain: round(-2 + trebleCut + issueAdjust.presence) },
        { frequency: "8 kHz", gain: round(-2.5 + trebleCut + issueAdjust.treble) },
        { frequency: "16 kHz", gain: round(-1.5 + trebleCut + issueAdjust.treble) },
      ],
    },
    balanced: {
      name: "Balanced",
      description: "Neutral foundation with subtle adjustments for your preferences.",
      bands: [
        { frequency: "32 Hz", gain: round(bassBoost.sub * 0.5 + issueAdjust.sub) },
        { frequency: "64 Hz", gain: round(bassBoost.bass * 0.5 + issueAdjust.bass) },
        { frequency: "125 Hz", gain: round(0.5 + issueAdjust.lowMid) },
        { frequency: "250 Hz", gain: round(0 + issueAdjust.lowMid) },
        { frequency: "500 Hz", gain: round(0 + issueAdjust.mid) },
        { frequency: "1 kHz", gain: round(0 + issueAdjust.mid) },
        { frequency: "2 kHz", gain: round(0 + issueAdjust.upperMid) },
        { frequency: "4 kHz", gain: round(-0.5 + trebleCut * 0.5 + issueAdjust.presence) },
        { frequency: "8 kHz", gain: round(-1 + trebleCut * 0.5 + issueAdjust.treble) },
        { frequency: "16 kHz", gain: round(0 + trebleCut * 0.5 + issueAdjust.treble) },
      ],
    },
    funBassSparkle: {
      name: "Fun (Bass + Sparkle)",
      description: "Enhanced bass impact with lively treble for energetic listening.",
      bands: [
        { frequency: "32 Hz", gain: round(bassBoost.sub + 2 + issueAdjust.sub) },
        { frequency: "64 Hz", gain: round(bassBoost.bass + 1.5 + issueAdjust.bass) },
        { frequency: "125 Hz", gain: round(1.5 + issueAdjust.lowMid) },
        { frequency: "250 Hz", gain: round(0 + issueAdjust.lowMid) },
        { frequency: "500 Hz", gain: round(-0.5 + issueAdjust.mid) },
        { frequency: "1 kHz", gain: round(0 + issueAdjust.mid) },
        { frequency: "2 kHz", gain: round(0.5 + issueAdjust.upperMid) },
        { frequency: "4 kHz", gain: round(0.5 + trebleCut + issueAdjust.presence) },
        { frequency: "8 kHz", gain: round(1 + trebleCut + issueAdjust.treble) },
        { frequency: "16 kHz", gain: round(2 + trebleCut + issueAdjust.treble) },
      ],
    },
  };
}

function round(val: number): number {
  return Math.round(val * 2) / 2; // Round to nearest 0.5
}

export function presetToString(preset: PresetValues, eqApp: string): string {
  const header = `# ${preset.name}\n# ${preset.description}\n# Generated for: ${eqApp}\n\n`;
  
  if (eqApp.includes('Wavelet') || eqApp.includes('Poweramp')) {
    // Android format: just band values
    const values = preset.bands.map(b => `${b.frequency}: ${b.gain > 0 ? '+' : ''}${b.gain} dB`).join('\n');
    return header + values;
  } else if (eqApp.includes('Equalizer APO')) {
    // Peace/EqualizerAPO format
    const commands = preset.bands.map(b => {
      const freq = b.frequency.replace(' ', '');
      return `Filter: ON PK Fc ${freq} Gain ${b.gain} dB Q 1.0`;
    }).join('\n');
    return header + commands;
  }
  
  // Generic format
  const values = preset.bands.map(b => `${b.frequency}: ${b.gain > 0 ? '+' : ''}${b.gain} dB`).join('\n');
  return header + values;
}

export function downloadPreset(preset: PresetValues, eqApp: string, filename: string) {
  const content = presetToString(preset, eqApp);
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
