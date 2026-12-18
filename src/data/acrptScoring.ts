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
  { id: '14_16', label: '14–16 ปี', shortLabel: '14 - 16', min: 14, max: 16 },
  { id: '17_21', label: '17–21 ปี', shortLabel: '17 - 21', min: 17, max: 21 },
  { id: '22_26', label: '22–26 ปี', shortLabel: '22 - 26', min: 22, max: 26 },
  { id: '27_31', label: '27–31 ปี', shortLabel: '27 - 31', min: 27, max: 31 },
  { id: '32_36', label: '32–36 ปี', shortLabel: '32 - 36', min: 32, max: 36 },
  { id: '37_41', label: '37–41 ปี', shortLabel: '37 - 41', min: 37, max: 41 },
  { id: '42_46', label: '42–46 ปี', shortLabel: '42 - 46', min: 42, max: 46 },
  { id: '47_51', label: '47–51 ปี', shortLabel: '47 - 51', min: 47, max: 51 },
  { id: '52_55', label: '52–55 ปี', shortLabel: '52 - 55', min: 52, max: 55 },
  { id: '56_60', label: '56–60 ปี', shortLabel: '56 - 60', min: 56, max: 60 },
] as const;

export type AgeBracketId = (typeof AGE_BRACKETS)[number]['id'];

export const SCORE_MILESTONES = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55] as const;

export function getAgeBracket(age: number): (typeof AGE_BRACKETS)[number] {
  for (const bracket of AGE_BRACKETS) {
    if (age >= bracket.min && age <= bracket.max) {
      return bracket;
    }
  }
  return age < 14 ? AGE_BRACKETS[0] : AGE_BRACKETS[AGE_BRACKETS.length - 1];
}

export function getStations(station5Mode: Station5Mode = 'plank'): StationDefinition[] {
  return [
    {
      id: 1,
      code: 'MDL',
      shortName: 'สถานี 1 · งอเข่าครึ่งนั่งยกบาร์น้ำหนัก',
      thaiName: '10.1 งอเข่าครึ่งนั่งยกบาร์น้ำหนัก (Maximum Deadlift)',
      englishName: '3-Repetition Maximum Deadlift',
      inputType: 'number',
      unitLabel: 'กก.',
      higherIsBetter: true,
      description: 'ยกบาร์น้ำหนักหกเหลี่ยม (Hex Bar) ขึ้นจากพื้นในท่าที่ถูกต้องต่อเนื่อง 3 ครั้ง',
      scoringHint: 'บันทึกน้ำหนักสูงสุดที่ยกได้ครบ 3 ครั้ง (กิโลกรัม)',
      minValid: 8,
      maxValid: 220,
      step: 1,
    },
    {
      id: 2,
      code: 'SPT',
      shortName: 'สถานี 2 · ย่อตัวทุ่มน้ำหนักไปด้านหลัง',
      thaiName: '10.2 ย่อตัวทุ่มน้ำหนักไปด้านหลัง (Standing Power Throw)',
      englishName: 'Standing Power Throw',
      inputType: 'number',
      unitLabel: 'เมตร',
      higherIsBetter: true,
      description: 'ยืนหันหลังให้เส้นเริ่ม ถือลูกบอลน้ำหนัก ย่อตัวแล้วทุ่มข้ามศีรษะไปด้านหลังให้ไกลที่สุด',
      scoringHint: 'บันทึกระยะทางที่ไกลที่สุด (เมตร เช่น 8.4)',
      minValid: 1.5,
      maxValid: 20,
      step: 0.1,
    },
    {
      id: 3,
      code: 'HRP',
      shortName: 'สถานี 3 · ดันพื้นละมือกางแขน',
      thaiName: '10.3 ดันพื้นละมือกางแขน (Hand-Release Push-up)',
      englishName: 'Hand-Release Push-up',
      inputType: 'number',
      unitLabel: 'ครั้ง',
      higherIsBetter: true,
      description: 'ดันพื้นขึ้นจนแขนเหยียดตรง ลดตัวลงนอนราบ กางแขนละมือพ้นพื้นแล้วดึงกลับมาดันขึ้นต่อเนื่องใน 2 นาที',
      scoringHint: 'บันทึกจำนวนครั้งที่ปฏิบัติถูกต้องภายในเวลา 2 นาที',
      minValid: 0,
      maxValid: 120,
      step: 1,
    },
    {
      id: 4,
      code: 'SDC',
      shortName: 'สถานี 4 · วิ่งพร้อมลากและยกสิ่งของ',
      thaiName: '10.4 วิ่งพร้อมลากและยกสิ่งของ (Sprint-Drag-Carry)',
      englishName: 'Sprint-Drag-Carry',
      inputType: 'time',
      unitLabel: 'นาที:วินาที',
      higherIsBetter: false,
      description: 'วิ่งไป-กลับ, ลากเลื่อนน้ำหนัก, วิ่งสไลด์ข้าง, หิ้วถุงน้ำหนัก 2 ข้าง และวิ่งสปรินท์รอบสุดท้าย',
      scoringHint: 'บันทึกเวลาที่ใช้ทั้งหมด (นาที:วินาที เช่น 01:52)',
      minValid: 60,
      maxValid: 420,
      step: 1,
    },
    station5Mode === 'plank'
      ? {
          id: 5,
          code: 'PLK',
          shortName: 'สถานี 5 · ท่ากระดานคว่ำ',
          thaiName: '10.5 ท่ากระดานคว่ำ (Plank)',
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
      thaiName: '10.6 วิ่ง 2 กม. (2-Kilometer Run)',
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

// Helper to convert M.SS time notation from RTA tables into total seconds
const t = (mins: number, secs: number): number => mins * 60 + secs;

type MilestoneValues = readonly [number, number, number, number, number, number, number, number, number, number];
type GenderTable = Record<AgeBracketId, { male: MilestoneValues; female: MilestoneValues }>;

/**
 * ตารางเกณฑ์การทดสอบสมรรถภาพร่างกายกำลังพล ทบ. (ข้อมูล ณ ม.ค. 67) — 10. ACRPT
 * คะแนนตามลำดับ: [100%, 95%, 90%, 85%, 80%, 75%, 70%, 65%, 60%, 55%]
 */

// 10.1 งอเข่าครึ่งนั่งยกบาร์น้ำหนัก (กิโลกรัม)
const MDL_TABLE: GenderTable = {
  '14_16': { male: [127, 117, 107, 97, 87, 77, 67, 57, 47, 37], female: [87, 77, 67, 57, 47, 42, 37, 27, 20, 16] },
  '17_21': { male: [135, 125, 115, 105, 95, 85, 75, 65, 55, 45], female: [95, 85, 75, 65, 55, 50, 45, 35, 25, 20] },
  '22_26': { male: [131, 121, 111, 101, 91, 81, 71, 61, 51, 41], female: [91, 81, 71, 61, 51, 46, 41, 31, 21, 16] },
  '27_31': { male: [127, 117, 107, 97, 87, 77, 67, 57, 47, 37], female: [87, 77, 67, 57, 47, 42, 37, 27, 20, 16] },
  '32_36': { male: [123, 113, 103, 93, 83, 73, 63, 53, 43, 33], female: [83, 73, 63, 53, 43, 38, 33, 23, 15, 12] },
  '37_41': { male: [119, 109, 99, 89, 79, 69, 59, 49, 39, 29], female: [79, 69, 59, 49, 39, 34, 29, 20, 12, 8] },
  '42_46': { male: [115, 105, 95, 85, 75, 65, 55, 45, 35, 25], female: [75, 65, 55, 45, 35, 30, 25, 17, 10, 8] },
  '47_51': { male: [111, 101, 91, 81, 71, 61, 51, 41, 35, 25], female: [71, 63, 53, 43, 33, 30, 25, 17, 10, 8] },
  '52_55': { male: [107, 97, 87, 77, 67, 57, 47, 37, 35, 25], female: [67, 60, 51, 40, 33, 30, 25, 17, 10, 8] },
  '56_60': { male: [107, 97, 87, 77, 67, 57, 47, 37, 35, 25], female: [63, 55, 47, 38, 32, 30, 25, 17, 10, 8] },
};

// 10.2 ย่อตัวทุ่มน้ำหนักไปด้านหลัง (เมตร)
// หมายเหตุ: เอกสารต้นฉบับหน้า 19 แถว 14-16 ปี พิมพ์ซ้ำตัวเลข กก. ของท่า 10.1 และช่อง 37-41 ญ. 75% พิมพ์ 52.0 แทน 5.2
// ระบบจึงเทียบแถว 14-16 ตามเกณฑ์ 27-31 (สอดคล้องกับทุกท่า 10.1–10.6) และใช้ 5.2 ม. ในช่อง 37-41 ญ. 75%
const SPT_TABLE: GenderTable = {
  '14_16': { male: [12.7, 11.7, 10.7, 9.7, 8.7, 7.7, 6.7, 5.7, 4.7, 3.7], female: [8.7, 7.7, 6.7, 5.7, 4.7, 4.2, 3.7, 2.7, 2.0, 1.6] },
  '17_21': { male: [11.7, 11.0, 10.3, 9.5, 8.8, 8.0, 7.2, 5.9, 4.0, 3.6], female: [8.4, 7.7, 7.0, 6.3, 5.6, 5.5, 5.5, 4.7, 3.9, 3.4] },
  '22_26': { male: [11.7, 11.0, 10.3, 9.5, 8.8, 8.0, 7.2, 5.9, 4.0, 3.6], female: [8.4, 7.7, 7.0, 6.3, 5.6, 5.5, 5.5, 4.7, 3.9, 3.4] },
  '27_31': { male: [11.6, 10.9, 10.2, 9.4, 8.7, 7.9, 7.2, 5.8, 3.9, 3.5], female: [8.3, 7.6, 6.9, 6.2, 5.5, 5.4, 5.3, 4.2, 3.4, 3.0] },
  '32_36': { male: [11.4, 10.7, 10.0, 9.2, 8.5, 7.7, 7.0, 5.6, 3.8, 3.4], female: [8.2, 7.5, 6.8, 6.1, 5.4, 5.4, 5.2, 4.2, 3.4, 3.0] },
  '37_41': { male: [11.2, 10.5, 9.8, 9.0, 8.3, 7.5, 6.8, 5.4, 3.7, 3.3], female: [8.1, 7.4, 6.7, 6.0, 5.3, 5.2, 5.1, 4.0, 3.2, 2.8] },
  '42_46': { male: [11.0, 10.3, 9.6, 8.8, 8.1, 7.3, 6.6, 5.2, 3.6, 3.2], female: [8.0, 7.3, 6.6, 5.9, 5.2, 5.1, 5.0, 4.0, 3.2, 2.8] },
  '47_51': { male: [10.8, 10.1, 9.4, 8.6, 7.9, 7.1, 6.4, 5.0, 3.5, 3.2], female: [7.8, 7.1, 6.4, 5.7, 5.0, 4.9, 4.8, 3.8, 3.0, 2.6] },
  '52_55': { male: [10.6, 9.9, 9.2, 8.4, 7.7, 6.9, 6.2, 4.8, 3.3, 3.1], female: [7.4, 6.7, 6.0, 5.3, 4.7, 4.6, 4.5, 3.6, 2.8, 2.5] },
  '56_60': { male: [10.4, 9.7, 9.0, 8.2, 7.5, 6.7, 6.0, 4.6, 3.1, 3.0], female: [7.2, 6.5, 5.8, 5.1, 4.4, 4.3, 4.2, 3.6, 2.8, 2.5] },
};

// 10.3 ดันพื้นละมือกางแขน (ครั้ง/2 นาที)
const HRP_TABLE: GenderTable = {
  '14_16': { male: [59, 54, 49, 44, 39, 34, 29, 25, 20, 15], female: [48, 42, 36, 28, 21, 19, 14, 13, 13, 10] },
  '17_21': { male: [60, 55, 50, 45, 40, 35, 30, 26, 21, 16], female: [52, 47, 40, 33, 27, 23, 18, 16, 15, 12] },
  '22_26': { male: [60, 55, 50, 45, 40, 35, 30, 26, 21, 16], female: [50, 44, 38, 33, 27, 21, 15, 14, 14, 11] },
  '27_31': { male: [59, 54, 49, 44, 39, 34, 29, 25, 20, 15], female: [48, 42, 36, 28, 21, 19, 14, 13, 13, 10] },
  '32_36': { male: [57, 52, 47, 42, 37, 32, 27, 23, 18, 13], female: [47, 41, 35, 27, 19, 16, 13, 13, 12, 10] },
  '37_41': { male: [55, 50, 45, 40, 35, 30, 25, 21, 16, 11], female: [44, 38, 32, 24, 16, 14, 12, 11, 11, 9] },
  '42_46': { male: [53, 48, 43, 38, 33, 28, 23, 19, 14, 9], female: [36, 30, 25, 20, 15, 13, 12, 11, 11, 8] },
  '47_51': { male: [51, 46, 41, 36, 31, 26, 21, 16, 12, 7], female: [35, 29, 24, 19, 14, 12, 10, 9, 9, 6] },
  '52_55': { male: [49, 44, 39, 34, 29, 24, 19, 13, 10, 6], female: [30, 26, 21, 17, 13, 11, 10, 8, 8, 5] },
  '56_60': { male: [49, 44, 39, 34, 29, 24, 19, 13, 10, 6], female: [24, 21, 19, 16, 13, 11, 10, 8, 8, 5] },
};

// 10.4 วิ่งพร้อมลากและยกสิ่งของ (วินาที — เอกสารแสดงเป็น นาที.วินาที)
const SDC_TABLE: GenderTable = {
  '14_16': {
    male: [t(1, 41), t(1, 52), t(1, 58), t(2, 3), t(2, 8), t(2, 13), t(2, 18), t(2, 38), t(2, 59), t(3, 13)],
    female: [t(1, 57), t(2, 6), t(2, 16), t(2, 23), t(2, 30), t(2, 36), t(2, 43), t(3, 0), t(3, 15), t(3, 20)],
  },
  '17_21': {
    male: [t(1, 33), t(1, 45), t(1, 50), t(1, 55), t(2, 0), t(2, 5), t(2, 10), t(2, 30), t(2, 51), t(3, 5)],
    female: [t(1, 55), t(2, 4), t(2, 14), t(2, 21), t(2, 28), t(2, 34), t(2, 41), t(3, 0), t(3, 15), t(3, 20)],
  },
  '22_26': {
    male: [t(1, 37), t(1, 49), t(1, 54), t(1, 59), t(2, 4), t(2, 9), t(2, 14), t(2, 34), t(2, 55), t(3, 9)],
    female: [t(1, 56), t(2, 5), t(2, 15), t(2, 22), t(2, 29), t(2, 35), t(2, 43), t(3, 0), t(3, 15), t(3, 20)],
  },
  '27_31': {
    male: [t(1, 41), t(1, 52), t(1, 58), t(2, 3), t(2, 8), t(2, 13), t(2, 18), t(2, 38), t(2, 59), t(3, 13)],
    female: [t(1, 57), t(2, 6), t(2, 16), t(2, 23), t(2, 30), t(2, 36), t(2, 43), t(3, 0), t(3, 15), t(3, 20)],
  },
  '32_36': {
    male: [t(1, 45), t(1, 57), t(2, 2), t(2, 7), t(2, 12), t(2, 17), t(2, 22), t(2, 42), t(3, 3), t(3, 17)],
    female: [t(1, 59), t(2, 10), t(2, 20), t(2, 27), t(2, 34), t(2, 40), t(2, 47), t(3, 2), t(3, 22), t(3, 27)],
  },
  '37_41': {
    male: [t(1, 49), t(2, 1), t(2, 6), t(2, 11), t(2, 16), t(2, 21), t(2, 26), t(2, 46), t(3, 7), t(3, 21)],
    female: [t(2, 2), t(2, 14), t(2, 24), t(2, 31), t(2, 38), t(2, 44), t(2, 52), t(3, 7), t(3, 27), t(3, 32)],
  },
  '42_46': {
    male: [t(1, 53), t(2, 5), t(2, 10), t(2, 15), t(2, 20), t(2, 25), t(2, 30), t(2, 50), t(3, 11), t(3, 25)],
    female: [t(2, 9), t(2, 20), t(2, 30), t(2, 37), t(2, 44), t(2, 51), t(2, 58), t(3, 15), t(3, 42), t(3, 47)],
  },
  '47_51': {
    male: [t(1, 57), t(2, 9), t(2, 14), t(2, 19), t(2, 24), t(2, 29), t(2, 34), t(2, 54), t(3, 15), t(3, 29)],
    female: [t(2, 11), t(2, 26), t(2, 36), t(2, 43), t(2, 50), t(2, 55), t(3, 5), t(3, 20), t(3, 51), t(3, 56)],
  },
  '52_55': {
    male: [t(1, 59), t(2, 11), t(2, 16), t(2, 21), t(2, 26), t(2, 31), t(2, 36), t(2, 56), t(3, 17), t(3, 31)],
    female: [t(2, 18), t(2, 34), t(2, 44), t(2, 51), t(2, 58), t(3, 8), t(3, 18), t(3, 35), t(4, 3), t(4, 8)],
  },
  '56_60': {
    male: [t(2, 1), t(2, 13), t(2, 18), t(2, 23), t(2, 26), t(2, 34), t(2, 36), t(2, 58), t(3, 17), t(3, 31)],
    female: [t(2, 26), t(2, 43), t(2, 53), t(3, 0), t(3, 6), t(3, 21), t(3, 36), t(4, 0), t(4, 48), t(4, 53)],
  },
};

// 10.5 ท่ากระดานคว่ำ (วินาที — เอกสารแสดงเป็น นาที.วินาที)
const PLK_TABLE: GenderTable = {
  '14_16': {
    male: [t(3, 30), t(3, 14), t(2, 59), t(2, 41), t(2, 27), t(2, 9), t(1, 55), t(1, 36), t(1, 22), t(1, 18)],
    female: [t(3, 30), t(3, 14), t(2, 59), t(2, 41), t(2, 25), t(2, 9), t(1, 52), t(1, 36), t(1, 20), t(1, 18)],
  },
  '17_21': {
    male: [t(3, 40), t(3, 24), t(3, 7), t(2, 51), t(2, 35), t(2, 19), t(2, 2), t(1, 46), t(1, 30), t(1, 28)],
    female: [t(3, 40), t(3, 24), t(3, 7), t(2, 51), t(2, 35), t(2, 19), t(2, 2), t(1, 46), t(1, 30), t(1, 28)],
  },
  '22_26': {
    male: [t(3, 35), t(3, 19), t(3, 2), t(2, 46), t(2, 32), t(2, 14), t(2, 0), t(1, 41), t(1, 27), t(1, 23)],
    female: [t(3, 35), t(3, 19), t(3, 2), t(2, 46), t(2, 30), t(2, 14), t(1, 58), t(1, 41), t(1, 25), t(1, 23)],
  },
  '27_31': {
    male: [t(3, 30), t(3, 14), t(2, 59), t(2, 41), t(2, 27), t(2, 9), t(1, 55), t(1, 36), t(1, 22), t(1, 18)],
    female: [t(3, 30), t(3, 14), t(2, 59), t(2, 41), t(2, 25), t(2, 9), t(1, 52), t(1, 36), t(1, 20), t(1, 18)],
  },
  '32_36': {
    male: [t(3, 25), t(3, 9), t(2, 52), t(2, 36), t(2, 22), t(2, 4), t(1, 50), t(1, 31), t(1, 17), t(1, 13)],
    female: [t(3, 25), t(3, 9), t(2, 52), t(2, 36), t(2, 20), t(2, 4), t(1, 47), t(1, 31), t(1, 15), t(1, 13)],
  },
  '37_41': {
    male: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 17), t(1, 59), t(1, 45), t(1, 26), t(1, 12), t(1, 8)],
    female: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 15), t(1, 59), t(1, 42), t(1, 26), t(1, 10), t(1, 8)],
  },
  '42_46': {
    male: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 17), t(1, 59), t(1, 45), t(1, 26), t(1, 12), t(1, 8)],
    female: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 15), t(1, 59), t(1, 42), t(1, 26), t(1, 10), t(1, 8)],
  },
  '47_51': {
    male: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 17), t(1, 59), t(1, 45), t(1, 26), t(1, 12), t(1, 8)],
    female: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 15), t(1, 59), t(1, 42), t(1, 26), t(1, 10), t(1, 8)],
  },
  '52_55': {
    male: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 17), t(1, 59), t(1, 45), t(1, 26), t(1, 12), t(1, 8)],
    female: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 15), t(1, 59), t(1, 42), t(1, 26), t(1, 10), t(1, 8)],
  },
  '56_60': {
    male: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 17), t(1, 59), t(1, 45), t(1, 26), t(1, 12), t(1, 8)],
    female: [t(3, 20), t(3, 4), t(2, 47), t(2, 31), t(2, 15), t(1, 59), t(1, 42), t(1, 26), t(1, 10), t(1, 8)],
  },
};

// Optional Leg Tuck fallback table (when Station 5 mode is set to 'legtuck')
const LTK_TABLE: GenderTable = {
  '14_16': { male: [19, 17, 15, 13, 11, 9, 7, 5, 3, 2], female: [14, 12, 10, 8, 6, 5, 4, 3, 2, 1] },
  '17_21': { male: [20, 18, 16, 14, 12, 10, 8, 5, 3, 2], female: [15, 13, 11, 9, 7, 5, 4, 3, 2, 1] },
  '22_26': { male: [20, 18, 16, 14, 12, 10, 8, 5, 3, 2], female: [15, 13, 11, 9, 7, 5, 4, 3, 2, 1] },
  '27_31': { male: [19, 17, 15, 13, 11, 9, 7, 5, 3, 2], female: [14, 12, 10, 8, 6, 5, 4, 3, 2, 1] },
  '32_36': { male: [18, 16, 14, 12, 10, 8, 6, 4, 2, 1], female: [13, 11, 9, 7, 5, 4, 3, 2, 1, 1] },
  '37_41': { male: [17, 15, 13, 11, 9, 7, 5, 4, 2, 1], female: [12, 10, 8, 6, 5, 4, 3, 2, 1, 1] },
  '42_46': { male: [16, 14, 12, 10, 8, 6, 5, 3, 2, 1], female: [11, 9, 7, 6, 5, 4, 3, 2, 1, 1] },
  '47_51': { male: [15, 13, 11, 9, 7, 6, 5, 3, 2, 1], female: [10, 8, 7, 5, 4, 3, 2, 2, 1, 1] },
  '52_55': { male: [14, 12, 10, 8, 7, 5, 4, 3, 2, 1], female: [9, 8, 6, 5, 4, 3, 2, 2, 1, 1] },
  '56_60': { male: [13, 11, 9, 8, 6, 5, 4, 3, 2, 1], female: [8, 7, 6, 5, 4, 3, 2, 1, 1, 1] },
};

// 10.6 วิ่ง 2 กม. (วินาที — เอกสารแสดงเป็น นาที.วินาที)
const RUN2K_TABLE: GenderTable = {
  '14_16': {
    male: [t(7, 45), t(8, 10), t(8, 35), t(9, 0), t(9, 25), t(9, 50), t(10, 15), t(10, 40), t(11, 5), t(11, 30)],
    female: [t(9, 45), t(10, 10), t(10, 35), t(11, 0), t(11, 25), t(11, 50), t(12, 15), t(12, 40), t(13, 5), t(13, 30)],
  },
  '17_21': {
    male: [t(6, 50), t(7, 15), t(7, 40), t(8, 5), t(8, 30), t(8, 55), t(9, 20), t(9, 45), t(10, 10), t(10, 35)],
    female: [t(8, 50), t(9, 15), t(9, 40), t(10, 5), t(10, 30), t(10, 55), t(11, 20), t(11, 45), t(12, 10), t(12, 35)],
  },
  '22_26': {
    male: [t(7, 15), t(7, 40), t(8, 5), t(8, 30), t(8, 55), t(9, 20), t(9, 45), t(10, 10), t(10, 35), t(11, 0)],
    female: [t(9, 15), t(9, 40), t(10, 5), t(10, 30), t(10, 55), t(11, 20), t(11, 45), t(12, 10), t(12, 35), t(13, 0)],
  },
  '27_31': {
    male: [t(7, 45), t(8, 10), t(8, 35), t(9, 0), t(9, 25), t(9, 50), t(10, 15), t(10, 40), t(11, 5), t(11, 30)],
    female: [t(9, 45), t(10, 10), t(10, 35), t(11, 0), t(11, 25), t(11, 50), t(12, 15), t(12, 40), t(13, 5), t(13, 30)],
  },
  '32_36': {
    male: [t(8, 15), t(8, 40), t(9, 5), t(9, 30), t(9, 55), t(10, 20), t(10, 45), t(11, 10), t(11, 35), t(12, 0)],
    female: [t(10, 15), t(10, 40), t(11, 5), t(11, 30), t(11, 55), t(12, 20), t(12, 45), t(13, 10), t(13, 35), t(14, 0)],
  },
  '37_41': {
    male: [t(8, 50), t(9, 15), t(9, 40), t(10, 5), t(10, 30), t(10, 55), t(11, 20), t(11, 45), t(12, 10), t(12, 35)],
    female: [t(11, 5), t(11, 30), t(11, 55), t(12, 20), t(12, 45), t(13, 10), t(13, 35), t(14, 0), t(14, 25), t(14, 50)],
  },
  '42_46': {
    male: [t(9, 25), t(9, 50), t(10, 15), t(10, 40), t(11, 5), t(11, 30), t(11, 55), t(12, 20), t(12, 45), t(13, 10)],
    female: [t(11, 35), t(12, 0), t(12, 25), t(12, 50), t(13, 15), t(13, 40), t(14, 5), t(14, 30), t(14, 55), t(15, 20)],
  },
  '47_51': {
    male: [t(10, 0), t(10, 25), t(10, 50), t(11, 15), t(11, 40), t(12, 5), t(12, 30), t(12, 55), t(13, 20), t(13, 45)],
    female: [t(12, 0), t(12, 25), t(12, 50), t(13, 15), t(13, 40), t(14, 5), t(14, 30), t(14, 55), t(15, 20), t(15, 45)],
  },
  '52_55': {
    male: [t(10, 35), t(11, 0), t(11, 25), t(11, 50), t(12, 15), t(12, 40), t(13, 5), t(13, 30), t(13, 55), t(14, 20)],
    female: [t(12, 40), t(13, 5), t(13, 30), t(13, 55), t(14, 20), t(14, 45), t(15, 10), t(15, 35), t(16, 0), t(16, 25)],
  },
  '56_60': {
    male: [t(11, 10), t(11, 35), t(12, 0), t(12, 25), t(12, 50), t(13, 15), t(13, 40), t(14, 5), t(14, 30), t(14, 55)],
    female: [t(13, 10), t(13, 35), t(14, 0), t(14, 25), t(14, 50), t(15, 15), t(15, 40), t(16, 5), t(16, 30), t(16, 55)],
  },
};

function getStationTable(stationId: StationId, station5Mode: Station5Mode = 'plank'): GenderTable {
  switch (stationId) {
    case 1:
      return MDL_TABLE;
    case 2:
      return SPT_TABLE;
    case 3:
      return HRP_TABLE;
    case 4:
      return SDC_TABLE;
    case 5:
      return station5Mode === 'legtuck' ? LTK_TABLE : PLK_TABLE;
    case 6:
      return RUN2K_TABLE;
  }
}

export function getStationMilestoneValues(
  stationId: StationId,
  gender: Gender,
  age: number,
  station5Mode: Station5Mode = 'plank'
): MilestoneValues {
  const bracket = getAgeBracket(age);
  const table = getStationTable(stationId, station5Mode);
  return table[bracket.id][gender];
}

export interface BenchmarkRange {
  min55: number;
  min60: number;
  min70: number;
  max100: number;
  zeroFloor: number;
}

export function getBenchmarkRange(
  stationId: StationId,
  gender: Gender,
  age: number,
  station5Mode: Station5Mode = 'plank'
): BenchmarkRange {
  const station = getStations(station5Mode).find((s) => s.id === stationId)!;
  const values = getStationMilestoneValues(stationId, gender, age, station5Mode);
  const max100 = values[0];
  const min70 = values[6];
  const min60 = values[8];
  const min55 = values[9];

  const zeroFloor = station.higherIsBetter
    ? 0
    : Math.round(min55 + (min55 - max100) * 0.45);

  return { min55, min60, min70, max100, zeroFloor };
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
  const values = getStationMilestoneValues(stationId, gender, age, station5Mode);
  const range = getBenchmarkRange(stationId, gender, age, station5Mode);

  if (station.higherIsBetter) {
    if (rawValue === 0) return 0;
    if (rawValue >= values[0]) return 100;

    // Walk segments from 100% down to 55%
    for (let i = 1; i < SCORE_MILESTONES.length; i++) {
      const vHigh = values[i - 1];
      const vLow = values[i];
      const pHigh = SCORE_MILESTONES[i - 1];
      const pLow = SCORE_MILESTONES[i];

      if (rawValue >= vLow) {
        if (vHigh === vLow) return pHigh;
        const ratio = (rawValue - vLow) / (vHigh - vLow);
        return Math.min(pHigh, Math.max(pLow, pLow + Math.floor(ratio * (pHigh - pLow))));
      }
    }

    // Below 55% milestone: scale smoothly from 0..54
    const ratio = (rawValue - range.zeroFloor) / Math.max(0.1, range.min55 - range.zeroFloor);
    return Math.min(54, Math.max(0, Math.floor(ratio * 55)));
  } else {
    // Lower time is better
    if (rawValue <= 0) return 0;
    if (rawValue <= values[0]) return 100;
    if (rawValue >= range.zeroFloor) return 0;

    for (let i = 1; i < SCORE_MILESTONES.length; i++) {
      const vHigh = values[i - 1]; // faster time (smaller)
      const vLow = values[i]; // slower time (larger)
      const pHigh = SCORE_MILESTONES[i - 1];
      const pLow = SCORE_MILESTONES[i];

      if (rawValue <= vLow) {
        if (vHigh === vLow) return pHigh;
        const ratio = (vLow - rawValue) / (vLow - vHigh);
        return Math.min(pHigh, Math.max(pLow, pLow + Math.floor(ratio * (pHigh - pLow))));
      }
    }

    // Slower than 55% milestone: scale from 54 down to 0
    const ratio = (range.zeroFloor - rawValue) / Math.max(1, range.zeroFloor - range.min55);
    return Math.min(54, Math.max(0, Math.floor(ratio * 55)));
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
  const values = getStationMilestoneValues(stationId, gender, age, station5Mode);
  const range = getBenchmarkRange(stationId, gender, age, station5Mode);

  // Exact match with any official RTA milestone (100, 95, ..., 55)
  const exactIdx = SCORE_MILESTONES.indexOf(clamped as (typeof SCORE_MILESTONES)[number]);
  if (exactIdx !== -1) {
    return values[exactIdx];
  }

  let raw: number;
  if (clamped > 55) {
    let i = 1;
    while (i < SCORE_MILESTONES.length - 1 && clamped < SCORE_MILESTONES[i]) {
      i++;
    }
    const pHigh = SCORE_MILESTONES[i - 1];
    const pLow = SCORE_MILESTONES[i];
    const vHigh = values[i - 1];
    const vLow = values[i];
    const ratio = (clamped - pLow) / (pHigh - pLow);
    raw = vLow + ratio * (vHigh - vLow);
  } else {
    const ratio = clamped / 55;
    raw = range.zeroFloor + ratio * (range.min55 - range.zeroFloor);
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

export const ALL_STATIONS: StationId[] = [1, 2, 3, 4, 5, 6];
export const NORMAL_UNIT_STATIONS: StationId[] = [3, 5, 6];
export const NORMAL_UNIT_LABEL = 'หน่วยปกติ';

export function isNormalUnitExaminee(examinee: Pick<Examinee, 'isocUnit'>): boolean {
  return (examinee.isocUnit ?? '').trim() === NORMAL_UNIT_LABEL;
}

export function getRequiredStations(examinee: Pick<Examinee, 'isocUnit'>): StationId[] {
  return isNormalUnitExaminee(examinee) ? NORMAL_UNIT_STATIONS : ALL_STATIONS;
}

export function isStationRequiredForExaminee(
  examinee: Pick<Examinee, 'isocUnit'>,
  stationId: StationId
): boolean {
  return getRequiredStations(examinee).includes(stationId);
}

export function summarizeExaminee(examinee: Examinee, settings: TestSettings): ExamineeSummary {
  const requiredStations = getRequiredStations(examinee);
  const totalRequiredStations = requiredStations.length;
  const isThreeStationTrack = totalRequiredStations === 3;
  const recordedPoints: number[] = [];

  for (const id of requiredStations) {
    const rec = examinee.scores[id];
    if (rec !== undefined) {
      recordedPoints.push(rec.points);
    }
  }

  const completedStations = recordedPoints.length;
  const isComplete = completedStations === totalRequiredStations;
  const totalPoints = recordedPoints.reduce((acc, p) => acc + p, 0);
  const maxPoints = totalRequiredStations * 100;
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
    totalRequiredStations,
    requiredStations,
    isThreeStationTrack,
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
