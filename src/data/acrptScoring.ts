import { Examinee, ExamineeSummary, Gender, Station5Mode, StationId, TestSettings } from '../types/acrpt';

export interface StationDefinition {
  id: StationId;
  code: string;
  shortName: string;
  thaiName: string;
  englishName: string;
  inputType: 'number' | 'time';
  unitLabel: string;
  higherIsBetter: boolean;
  description: string;
  scoringHint: string;
  minValid: number;
  maxValid: number;
  step: number;
}

export const AGE_BRACKETS = [
  { id: 'u21', label: '17–21 ปี', min: 17, max: 21 },
  { id: '22_26', label: '22–26 ปี', min: 22, max: 26 },
  { id: '27_31', label: '27–31 ปี', min: 27, max: 31 },
  { id: '32_36', label: '32–36 ปี', min: 32, max: 36 },
  { id: '37_41', label: '37–41 ปี', min: 37, max: 41 },
  { id: '42_46', label: '42–46 ปี', min: 42, max: 46 },
  { id: '47_51', label: '47–51 ปี', min: 47, max: 51 },
  { id: '52p', label: '52 ปีขึ้นไป', min: 52, max: 99 },
] as const;

export type AgeBracketId = (typeof AGE_BRACKETS)[number]['id'];

export function getAgeBracket(age: number): (typeof AGE_BRACKETS)[number] {
  for (const bracket of AGE_BRACKETS) {
    if (age >= bracket.min && age <= bracket.max) {
      return bracket;
    }
  }
  return age < 17 ? AGE_BRACKETS[0] : AGE_BRACKETS[AGE_BRACKETS.length - 1];
}

export function getStations(station5Mode: Station5Mode = 'plank'): StationDefinition[] {
  return [
    {
      id: 1,
      code: 'MDL',
      shortName: 'สถานี 1 · ยกน้ำหนัก',
      thaiName: 'ท่ายกน้ำหนัก 3 ครั้ง (Maximum Deadlift)',
      englishName: '3-Repetition Maximum Deadlift',
      inputType: 'number',
      unitLabel: 'กก.',
      higherIsBetter: true,
      description: 'ยกบาร์น้ำหนักหกเหลี่ยม (Hex Bar) ขึ้นจากพื้นในท่าที่ถูกต้องต่อเนื่อง 3 ครั้ง',
      scoringHint: 'บันทึกน้ำหนักสูงสุดที่ยกได้ครบ 3 ครั้ง (กิโลกรัม)',
      minValid: 20,
      maxValid: 220,
      step: 5,
    },
    {
      id: 2,
      code: 'SPT',
      shortName: 'สถานี 2 · โยนลูกบอล',
      thaiName: 'ท่าโยนลูกบอลน้ำหนักไปด้านหลัง (Standing Power Throw)',
      englishName: 'Standing Power Throw',
      inputType: 'number',
      unitLabel: 'เมตร',
      higherIsBetter: true,
      description: 'ยืนหันหลังให้เส้นเริ่ม ถือลูกบอลน้ำหนัก (10 ปอนด์ / 4.5 กก.) ย่อตัวแล้วทุ่มข้ามศีรษะไปด้านหลังให้ไกลที่สุด',
      scoringHint: 'บันทึกระยะทางที่ไกลที่สุดจากการโยน 2 ครั้ง (เมตร เช่น 8.5)',
      minValid: 1.5,
      maxValid: 20,
      step: 0.1,
    },
    {
      id: 3,
      code: 'HRP',
      shortName: 'สถานี 3 · ดันพื้นละมือ',
      thaiName: 'ท่าดันพื้นแบบละมือ 2 นาที (Hand-Release Push-up)',
      englishName: 'Hand-Release Push-up',
      inputType: 'number',
      unitLabel: 'ครั้ง',
      higherIsBetter: true,
      description: 'ดันพื้นขึ้นจนแขนเหยียดตรง จากนั้นลดตัวลงนอนราบ กางแขนละมือพ้นพื้นแล้วดึงกลับมาดันขึ้นต่อเนื่องใน 2 นาที',
      scoringHint: 'บันทึกจำนวนครั้งที่ปฏิบัติถูกต้องภายในเวลา 2 นาที',
      minValid: 0,
      maxValid: 100,
      step: 1,
    },
    {
      id: 4,
      code: 'SDC',
      shortName: 'สถานี 4 · วิ่ง-ลาก-ยก',
      thaiName: 'ท่าวิ่ง-ลาก-ยก (Sprint-Drag-Carry)',
      englishName: 'Sprint-Drag-Carry',
      inputType: 'time',
      unitLabel: 'นาที:วินาที',
      higherIsBetter: false,
      description: 'วิ่งไป-กลับ 50 ม., ลากเลื่อนน้ำหนัก 40 กก., วิ่งสไลด์ข้าง, หิ้วถุงน้ำหนัก 2 ข้าง และวิ่งสปรินท์รอบสุดท้าย',
      scoringHint: 'บันทึกเวลาที่ใช้ทั้งหมด (นาที:วินาที เช่น 01:52)',
      minValid: 60,
      maxValid: 360,
      step: 1,
    },
    station5Mode === 'plank'
      ? {
          id: 5,
          code: 'PLK',
          shortName: 'สถานี 5 · กระดานคว่ำ',
          thaiName: 'ท่ากระดานคว่ำ (Plank)',
          englishName: 'Plank',
          inputType: 'time',
          unitLabel: 'นาที:วินาที',
          higherIsBetter: true,
          description: 'ทรงตัวในท่าแพลงก์ด้วยศอกและปลายเท้า รักษาลำตัวเป็นแนวตรงขนานกับพื้นให้นานที่สุด',
          scoringHint: 'บันทึกเวลาที่ทรงตัวได้ถูกต้อง (นาที:วินาที เช่น 02:35)',
          minValid: 10,
          maxValid: 360,
          step: 1,
        }
      : {
          id: 5,
          code: 'LTK',
          shortName: 'สถานี 5 · ยกเข่าแตะศอก',
          thaiName: 'ท่าโหนบาร์ยกเข่าแตะศอก (Leg Tuck)',
          englishName: 'Leg Tuck',
          inputType: 'number',
          unitLabel: 'ครั้ง',
          higherIsBetter: true,
          description: 'โหนบาร์เดี่ยวแล้วดึงตัวขึ้นพร้อมยกเข่าทั้งสองข้างขึ้นมาแตะหรือผ่านศอกต่อเนื่องกัน',
          scoringHint: 'บันทึกจำนวนครั้งที่ปฏิบัติถูกต้อง',
          minValid: 0,
          maxValid: 40,
          step: 1,
        },
    {
      id: 6,
      code: '2KR',
      shortName: 'สถานี 6 · วิ่ง 2 กม.',
      thaiName: 'วิ่งระยะทาง 2 กิโลเมตร (2K Run)',
      englishName: '2-Kilometer Run',
      inputType: 'time',
      unitLabel: 'นาที:วินาที',
      higherIsBetter: false,
      description: 'วิ่งทดสอบความอดทนระบบหัวใจและหลอดเลือด ระยะทาง 2 กิโลเมตรบนเส้นทางมาตรฐาน',
      scoringHint: 'บันทึกเวลาที่ใช้ในการวิ่งครบ 2 กม. (นาที:วินาที เช่น 09:45)',
      minValid: 300,
      maxValid: 1800,
      step: 1,
    },
  ];
}

interface BenchmarkRange {
  min60: number; // Raw value required for 60 pts
  max100: number; // Raw value required for 100 pts
  zeroFloor: number; // Raw value at 0 pts
}

/**
 * Calibrated RTA ACRPT scoring curves by station, gender, and age bracket.
 * Based on Royal Thai Army ACRPT (6 stations: MDL kg, SPT m, HRP reps, SDC sec, PLK sec / LTK reps, 2K Run sec)
 * adjusted across 8 age groups & male/female divisions.
 */
const AGE_FACTOR_INDEX: Record<AgeBracketId, number> = {
  u21: 0,
  '22_26': 1,
  '27_31': 2,
  '32_36': 3,
  '37_41': 4,
  '42_46': 5,
  '47_51': 6,
  '52p': 7,
};

export function getBenchmarkRange(
  stationId: StationId,
  gender: Gender,
  age: number,
  station5Mode: Station5Mode = 'plank'
): BenchmarkRange {
  const bracket = getAgeBracket(age);
  const idx = AGE_FACTOR_INDEX[bracket.id]; // 0..7
  const isMale = gender === 'male';

  switch (stationId) {
    case 1: {
      // MDL (kg) - higher is better
      const max100 = isMale ? Math.round(155 - idx * 3.5) : Math.round(105 - idx * 3);
      const min60 = isMale ? Math.round(70 - idx * 2.5) : Math.round(45 - idx * 1.5);
      const zeroFloor = isMale ? 35 : 25;
      return { min60, max100, zeroFloor };
    }
    case 2: {
      // SPT (meters) - higher is better
      const max100 = Number(((isMale ? 12.6 : 8.6) - idx * 0.25).toFixed(1));
      const min60 = Number(((isMale ? 6.2 : 4.2) - idx * 0.18).toFixed(1));
      const zeroFloor = isMale ? 3.2 : 2.2;
      return { min60, max100, zeroFloor };
    }
    case 3: {
      // HRP (reps in 2 min) - higher is better
      const max100 = isMale ? Math.round(57 - idx * 2) : Math.round(46 - idx * 1.8);
      const min60 = isMale ? Math.round(16 - idx * 0.8) : Math.round(11 - idx * 0.5);
      const zeroFloor = 3;
      return { min60, max100, zeroFloor };
    }
    case 4: {
      // SDC (seconds) - lower is better
      const max100 = (isMale ? 92 : 116) + idx * 3; // 1:32 -> 1:53
      const min60 = (isMale ? 154 : 186) + idx * 5; // 2:34 -> 3:09
      const zeroFloor = (isMale ? 205 : 240) + idx * 5;
      return { min60, max100, zeroFloor };
    }
    case 5: {
      if (station5Mode === 'legtuck') {
        // LTK (reps) - higher is better
        const max100 = isMale ? Math.max(12, 20 - idx) : Math.max(8, 15 - idx);
        const min60 = isMale ? Math.max(1, 3 - Math.floor(idx / 3)) : 1;
        const zeroFloor = 0;
        return { min60, max100, zeroFloor };
      }
      // Plank (seconds) - higher is better (same core standard across gender, scaled slightly by age)
      const max100 = 215 - idx * 5; // 3:35 -> 3:00
      const min60 = 90 - idx * 4; // 1:30 -> 1:02
      const zeroFloor = 30;
      return { min60, max100, zeroFloor };
    }
    case 6: {
      // 2K Run (seconds) - lower is better
      const max100 = (isMale ? 465 : 540) + idx * 10; // 7:45 -> 8:55 (M), 9:00 -> 10:10 (F)
      const min60 = (isMale ? 720 : 810) + idx * 18; // 12:00 -> 14:06 (M), 13:30 -> 15:36 (F)
      const zeroFloor = (isMale ? 900 : 1020) + idx * 20;
      return { min60, max100, zeroFloor };
    }
  }
}

export function calculateStationPoints(
  stationId: StationId,
  rawValue: number,
  gender: Gender,
  age: number,
  station5Mode: Station5Mode = 'plank'
): number {
  if (Number.isNaN(rawValue) || rawValue < 0) return 0;
  const station = getStations(station5Mode).find((s) => s.id === stationId)!;
  const range = getBenchmarkRange(stationId, gender, age, station5Mode);

  if (station.higherIsBetter) {
    if (rawValue >= range.max100) return 100;
    if (rawValue <= range.zeroFloor) return 0;
    if (rawValue >= range.min60) {
      const ratio = (rawValue - range.min60) / (range.max100 - range.min60);
      return Math.min(100, Math.max(60, Math.round(60 + ratio * 40)));
    } else {
      const ratio = (rawValue - range.zeroFloor) / Math.max(1, range.min60 - range.zeroFloor);
      return Math.min(59, Math.max(0, Math.round(ratio * 59)));
    }
  } else {
    // Lower time is better
    if (rawValue <= 0) return 0;
    if (rawValue <= range.max100) return 100;
    if (rawValue >= range.zeroFloor) return 0;
    if (rawValue <= range.min60) {
      const ratio = (range.min60 - rawValue) / (range.min60 - range.max100);
      return Math.min(100, Math.max(60, Math.round(60 + ratio * 40)));
    } else {
      const ratio = (range.zeroFloor - rawValue) / Math.max(1, range.zeroFloor - range.min60);
      return Math.min(59, Math.max(0, Math.round(ratio * 59)));
    }
  }
}

export function getRawValueForPoints(
  stationId: StationId,
  targetPoints: number,
  gender: Gender,
  age: number,
  station5Mode: Station5Mode = 'plank'
): number {
  const clamped = Math.min(100, Math.max(0, targetPoints));
  const station = getStations(station5Mode).find((s) => s.id === stationId)!;
  const range = getBenchmarkRange(stationId, gender, age, station5Mode);

  let raw: number;
  if (clamped >= 60) {
    const ratio = (clamped - 60) / 40;
    raw = station.higherIsBetter
      ? range.min60 + ratio * (range.max100 - range.min60)
      : range.min60 - ratio * (range.min60 - range.max100);
  } else {
    const ratio = clamped / 59;
    raw = station.higherIsBetter
      ? range.zeroFloor + ratio * (range.min60 - range.zeroFloor)
      : range.zeroFloor - ratio * (range.zeroFloor - range.min60);
  }

  return stationId === 2 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function formatSecondsToMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseMMSSToSeconds(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const match = trimmed.match(/^(\d{1,2}):([0-5]?\d)$/);
  if (!match) return null;
  const mins = Number(match[1]);
  const secs = Number(match[2]);
  return mins * 60 + secs;
}

export function formatRawValue(
  stationId: StationId,
  rawValue: number,
  station5Mode: Station5Mode = 'plank'
): string {
  const station = getStations(station5Mode).find((s) => s.id === stationId)!;
  if (station.inputType === 'time') {
    return formatSecondsToMMSS(rawValue);
  }
  if (stationId === 2) {
    return `${rawValue.toFixed(1)} ม.`;
  }
  return `${rawValue} ${station.unitLabel}`;
}

export function summarizeExaminee(examinee: Examinee, settings: TestSettings): ExamineeSummary {
  const ids: StationId[] = [1, 2, 3, 4, 5, 6];
  const recordedPoints: number[] = [];

  for (const id of ids) {
    const rec = examinee.scores[id];
    if (rec !== undefined) {
      recordedPoints.push(rec.points);
    }
  }

  const completedStations = recordedPoints.length;
  const isComplete = completedStations === 6;
  const totalPoints = recordedPoints.reduce((acc, p) => acc + p, 0);
  const maxPoints = 600;
  const percentage = isComplete
    ? Number(((totalPoints / maxPoints) * 100).toFixed(1))
    : completedStations > 0
      ? Number(((totalPoints / (completedStations * 100)) * 100).toFixed(1))
      : 0;

  const minStationPoints = recordedPoints.length > 0 ? Math.min(...recordedPoints) : null;
  const allStationsMeetMin =
    minStationPoints !== null && minStationPoints >= settings.minStationScore;

  const passed =
    isComplete && percentage >= settings.passingPercent && allStationsMeetMin;

  let statusLabel: ExamineeSummary['statusLabel'] = 'ยังไม่เริ่มทดสอบ';
  if (completedStations === 0) {
    statusLabel = 'ยังไม่เริ่มทดสอบ';
  } else if (!isComplete) {
    statusLabel = 'รอทดสอบบางสถานี';
  } else {
    statusLabel = passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์';
  }

  return {
    completedStations,
    isComplete,
    totalPoints,
    maxPoints,
    percentage,
    minStationPoints,
    allStationsMeetMin,
    passed,
    statusLabel,
  };
}
