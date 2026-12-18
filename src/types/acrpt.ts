export type Gender = 'male' | 'female';

export type StationId = 1 | 2 | 3 | 4 | 5 | 6;

export type Station5Mode = 'plank' | 'legtuck';

export type UserRole =
  | { type: 'admin'; label: string }
  | { type: 'station'; stationId: StationId; label: string };

export interface StationRecord {
  rawValue: number;
  points: number;
  recordedBy: string;
  recordedAt: string;
  note?: string;
}

export interface Examinee {
  id: string;
  queueNo: number;
  rank: string;
  firstName: string;
  lastName: string;
  unit: string;
  isocUnit?: string;
  gender: Gender;
  age: number;
  weightKg?: number;
  heightCm?: number;
  waistInches?: number;
  createdAt: string;
  scores: Partial<Record<StationId, StationRecord>>;
}

export interface TestSettings {
  sessionTitle: string;
  unitName: string;
  testDate: string;
  passingPercent: number;
  minStationScore: number;
  station5Mode: Station5Mode;
  adminPin: string;
  stationPins: Record<StationId, string>;
}

export interface AcrptAppState {
  examinees: Examinee[];
  settings: TestSettings;
}

export interface TrashedExaminee {
  trashId: string;
  deletedAt: string;
  examinee: Examinee;
}

export interface ExamineeSummary {
  completedStations: number;
  totalRequiredStations: number;
  requiredStations: StationId[];
  isThreeStationTrack: boolean;
  isComplete: boolean;
  totalPoints: number;
  maxPoints: number;
  percentage: number;
  minStationPoints: number | null;
  allStationsMeetMin: boolean;
  passed: boolean;
  statusLabel: 'ผ่านเกณฑ์' | 'ไม่ผ่านเกณฑ์' | 'รอทดสอบบางสถานี' | 'ยังไม่เริ่มทดสอบ';
}

export const THAI_ARMY_RANKS: string[] = [
  'พล.ท.',
  'พล.ต.',
  'พ.อ.(พ)',
  'พ.อ.',
  'พ.ท.',
  'พ.ต.',
  'ร.อ.',
  'ร.ท.',
  'ร.ต.',
  'จ.ส.อ.(พ)',
  'จ.ส.อ.',
  'จ.ส.ท.',
  'จ.ส.ต.',
  'ส.อ.',
  'ส.ท.',
  'ส.ต.',
  'พลฯ',
  'อส.ทพ.',
  'พนักงานราชการ',
  'ลูกจ้างประจำ',
];
