export interface FrequencyPoint {
  freq: number;
  db: number;
}

export interface HeadphoneModel {
  id: string;
  brand: string;
  name: string;
  type: "IEM" | "Headphone";
  tags: string[];
  curves: {
    left: FrequencyPoint[];
    right: FrequencyPoint[];
  };
  metadata: {
    sourceName: string;
    rig: string;
    date: string;
  };
}

export interface TargetCurve {
  id: string;
  name: string;
  description: string;
  curve: FrequencyPoint[];
}

export interface TargetsData {
  [key: string]: TargetCurve;
}
