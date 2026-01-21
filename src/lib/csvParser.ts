import { FrequencyPoint } from "@/types/audio";

export interface ParsedCSVResult {
  success: boolean;
  data: {
    left: FrequencyPoint[];
    right: FrequencyPoint[];
  } | null;
  isStereo: boolean;
  error?: string;
  rowCount?: number;
}

export function parseFrequencyCSV(csvContent: string): ParsedCSVResult {
  try {
    const lines = csvContent.trim().split(/\r?\n/);
    
    if (lines.length < 2) {
      return { success: false, data: null, isStereo: false, error: "CSV must have at least a header and one data row" };
    }

    // Parse header to detect format
    const header = lines[0].toLowerCase().split(/[,\t;]/);
    const cleanHeader = header.map(h => h.trim().replace(/['"]/g, ""));
    
    // Detect column indices
    let freqIndex = cleanHeader.findIndex(h => 
      h.includes("freq") || h.includes("hz") || h === "f"
    );
    
    let dbIndex = cleanHeader.findIndex(h => 
      h.includes("db") || h.includes("spl") || h.includes("level") || h === "magnitude"
    );
    
    let leftIndex = cleanHeader.findIndex(h => 
      h.includes("left") || h === "l" || h.includes("ch1")
    );
    
    let rightIndex = cleanHeader.findIndex(h => 
      h.includes("right") || h === "r" || h.includes("ch2")
    );

    // Default to first two/three columns if headers not recognized
    if (freqIndex === -1) freqIndex = 0;
    if (dbIndex === -1 && leftIndex === -1) dbIndex = 1;
    
    const isStereo = leftIndex !== -1 && rightIndex !== -1;
    
    const leftData: FrequencyPoint[] = [];
    const rightData: FrequencyPoint[] = [];
    
    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith("#") || line.startsWith("//")) continue;
      
      const values = line.split(/[,\t;]/).map(v => v.trim().replace(/['"]/g, ""));
      
      const freq = parseFloat(values[freqIndex]);
      if (isNaN(freq) || freq <= 0) continue;
      
      if (isStereo) {
        const leftDb = parseFloat(values[leftIndex]);
        const rightDb = parseFloat(values[rightIndex]);
        
        if (!isNaN(leftDb)) leftData.push({ freq, db: leftDb });
        if (!isNaN(rightDb)) rightData.push({ freq, db: rightDb });
      } else {
        const db = parseFloat(values[dbIndex]);
        if (!isNaN(db)) {
          leftData.push({ freq, db });
          rightData.push({ freq, db });
        }
      }
    }
    
    if (leftData.length === 0) {
      return { 
        success: false, 
        data: null, 
        isStereo: false, 
        error: "No valid frequency data found. Check your CSV format." 
      };
    }
    
    // Sort by frequency
    leftData.sort((a, b) => a.freq - b.freq);
    rightData.sort((a, b) => a.freq - b.freq);
    
    // Validate frequency range
    const minFreq = leftData[0].freq;
    const maxFreq = leftData[leftData.length - 1].freq;
    
    if (maxFreq < 1000) {
      return {
        success: false,
        data: null,
        isStereo: false,
        error: "Frequency range seems too narrow. Expected at least 20Hz to 20kHz."
      };
    }

    return {
      success: true,
      data: { left: leftData, right: rightData },
      isStereo,
      rowCount: leftData.length
    };
  } catch (err) {
    return {
      success: false,
      data: null,
      isStereo: false,
      error: "Failed to parse CSV file. Please check the format."
    };
  }
}

export function generateCSVTemplate(): string {
  return `freq,db
20,-5
30,-3
50,-1
100,0
200,0.5
500,0
1000,0
2000,1
3000,3
4000,2
5000,1
6000,0
8000,1
10000,2
12000,1
16000,-1
20000,-3`;
}

export function generateStereoCSVTemplate(): string {
  return `freq,left,right
20,-5,-4.8
30,-3,-2.9
50,-1,-0.9
100,0,0.1
200,0.5,0.6
500,0,0.1
1000,0,0
2000,1,1.1
3000,3,3.1
4000,2,2.1
5000,1,1.1
6000,0,0.1
8000,1,1.1
10000,2,2.1
12000,1,1.1
16000,-1,-0.9
20000,-3,-2.9`;
}
