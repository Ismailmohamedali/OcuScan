export type Role = 'patient' | 'doctor' | 'admin';
export type ScanStatus = 'pending' | 'confirmed' | 'rejected';
export type ScanType = 'fundus' | 'external';

export interface ModelInfo {
  task: ScanType;
  mode: 'demo' | 'real';
  version: string;
  classes: string[];
  test_metrics?: Record<string, number> | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  age: number | null;
  phone: string | null;
  medical_history: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PersonBrief {
  id: number;
  name: string;
  age: number | null;
}

export interface Scan {
  id: number;
  scan_type: ScanType;
  eye: 'left' | 'right' | 'unknown';
  image_url: string;
  heatmap_url: string | null;
  predicted_label: string;
  confidence: number;
  probabilities: Record<string, number>;
  model_version: string;
  is_demo: boolean;
  status: ScanStatus;
  final_label: string | null;
  doctor_notes: string | null;
  patient_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  patient: PersonBrief;
  doctor: PersonBrief | null;
  info: { summary: string; urgency: string; recommendation: string; prevention: string[] };
  disclaimer: string;
  patient_medical_history?: string | null;
}

export interface Stats {
  users_by_role: Record<string, number>;
  scans_total: number;
  scans_by_status: Record<string, number>;
  scans_by_label: Record<string, number>;
  scans_by_type: Record<string, number>;
  models: Record<ScanType, ModelInfo>;
}
