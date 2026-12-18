import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import {
  formatRawValue,
  getAgeBracket,
  getRawValueForPoints,
  getStations,
  NORMAL_UNIT_LABEL,
  summarizeExaminee,
} from '../data/acrptScoring';
import { Examinee, Gender, StationId, TestSettings, THAI_ARMY_RANKS } from '../types/acrpt';

const LAST_UNIT_KEY = 'rta_acrpt_last_unit_v1';
const LAST_ISOC_UNIT_KEY = 'rta_acrpt_last_isoc_unit_v1';
const NON_GENDERED_TITLES = new Set(['พนักงานราชการ', 'ลูกจ้างประจำ']);

function formatRankForGender(rawRank: string, targetGender: Gender): string {
  const trimmed = rawRank.trim();
  if (!trimmed || NON_GENDERED_TITLES.has(trimmed)) return trimmed;
  const base = trimmed.replace(/\s*\(หญิง\)$/, '');
  return targetGender === 'female' ? `${base}(หญิง)` : base;
}

interface ExamineeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingExaminee: Examinee | null;
  nextQueueNo: number;
  savedUnits?: string[];
  savedIsocUnits?: string[];
  onSave: (payload: {
    queueNo?: number;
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
  }) => void;
}

export const ExamineeFormModal: React.FC<ExamineeFormModalProps> = ({
  isOpen,
  onClose,
  editingExaminee,
  nextQueueNo,
  savedUnits = [],
  savedIsocUnits = [],
  onSave,
}) => {
  const [queueNo, setQueueNo] = useState(nextQueueNo);
  const [rank, setRank] = useState('ร.ต.');
  const [customRank, setCustomRank] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [unit, setUnit] = useState('');
  const [isocUnit, setIsocUnit] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState(25);
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [waistInches, setWaistInches] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingExaminee) {
      setQueueNo(editingExaminee.queueNo);
      const genderedDefaults = THAI_ARMY_RANKS.map((r) =>
        formatRankForGender(r, editingExaminee.gender)
      );
      if (genderedDefaults.includes(editingExaminee.rank)) {
        setRank(editingExaminee.rank);
        setCustomRank('');
      } else {
        setRank('__custom__');
        setCustomRank(editingExaminee.rank);
      }
      setFirstName(editingExaminee.firstName);
      setLastName(editingExaminee.lastName);
      setUnit(editingExaminee.unit && editingExaminee.unit !== '-' ? editingExaminee.unit : '');
      setIsocUnit(editingExaminee.isocUnit && editingExaminee.isocUnit !== '-' ? editingExaminee.isocUnit : '');
      setGender(editingExaminee.gender);
      setAge(editingExaminee.age);
      setWeightKg(editingExaminee.weightKg !== undefined ? String(editingExaminee.weightKg) : '');
      setHeightCm(editingExaminee.heightCm !== undefined ? String(editingExaminee.heightCm) : '');
      setWaistInches(editingExaminee.waistInches !== undefined ? String(editingExaminee.waistInches) : '');
    } else {
      let lastUnit = '';
      let lastIsoc = '';
      try {
        lastUnit = localStorage.getItem(LAST_UNIT_KEY) ?? '';
        lastIsoc = localStorage.getItem(LAST_ISOC_UNIT_KEY) ?? '';
      } catch {
        // Ignore storage read error
      }
      setQueueNo(nextQueueNo);
      setRank('ร.ต.');
      setCustomRank('');
      setFirstName('');
      setLastName('');
      setUnit(lastUnit);
      setIsocUnit(lastIsoc);
      setGender('male');
      setAge(25);
      setWeightKg('');
      setHeightCm('');
      setWaistInches('');
    }
  }, [isOpen, editingExaminee]);

  if (!isOpen) return null;

  const parsedWeight = weightKg.trim() ? Number(weightKg) : undefined;
  const parsedHeight = heightCm.trim() ? Number(heightCm) : undefined;
  const parsedWaist = waistInches.trim() ? Number(waistInches) : undefined;

  const liveBmi =
    parsedWeight && parsedHeight && parsedWeight > 0 && parsedHeight > 0
      ? (parsedWeight / Math.pow(parsedHeight / 100, 2)).toFixed(1)
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalRank = rank === '__custom__' ? customRank.trim() : rank;
    if (!finalRank) {
      setError('กรุณาระบุยศ');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError('กรุณากรอกชื่อและนามสกุลให้ครบถ้วน');
      return;
    }
    if (age < 14 || age > 65) {
      setError('กรุณาระบุอายุระหว่าง 14–65 ปี');
      return;
    }
    if (editingExaminee && queueNo < 1) {
      setError('ลำดับคิวต้องมากกว่า 0');
      return;
    }
    if (parsedWeight !== undefined && (Number.isNaN(parsedWeight) || parsedWeight < 30 || parsedWeight > 200)) {
      setError('กรุณาระบุน้ำหนักระหว่าง 30–200 กก.');
      return;
    }
    if (parsedHeight !== undefined && (Number.isNaN(parsedHeight) || parsedHeight < 120 || parsedHeight > 230)) {
      setError('กรุณาระบุส่วนสูงระหว่าง 120–230 ซม.');
      return;
    }
    if (parsedWaist !== undefined && (Number.isNaN(parsedWaist) || parsedWaist < 18 || parsedWaist > 65)) {
      setError('กรุณาระบุรอบเอวระหว่าง 18–65 นิ้ว');
      return;
    }

    const cleanUnit = unit.trim();
    const cleanIsoc = isocUnit.trim();
    try {
      if (cleanUnit && cleanUnit !== '-') {
        localStorage.setItem(LAST_UNIT_KEY, cleanUnit);
      }
      if (cleanIsoc && cleanIsoc !== '-') {
        localStorage.setItem(LAST_ISOC_UNIT_KEY, cleanIsoc);
      } else if (!cleanIsoc) {
        localStorage.removeItem(LAST_ISOC_UNIT_KEY);
      }
    } catch {
      // Ignore storage error
    }

    onSave({
      queueNo: editingExaminee ? queueNo : undefined,
      rank: finalRank,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      unit: cleanUnit || '-',
      isocUnit: cleanIsoc || '-',
      gender,
      age,
      weightKg: parsedWeight,
      heightCm: parsedHeight,
      waistInches: parsedWaist,
    });
    onClose();
  };

  const ageBracket = getAgeBracket(age);
  const rankOptions = THAI_ARMY_RANKS.map((r) => formatRankForGender(r, gender));

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    if (rank === '__custom__') {
      setCustomRank((prev) => formatRankForGender(prev, nextGender));
    } else {
      setRank((prev) => formatRankForGender(prev, nextGender));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {editingExaminee ? 'แก้ไขข้อมูลกำลังพล / ลำดับคิว' : 'ลงทะเบียนกำลังพลเข้ารับการทดสอบ'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ข้อมูลเพศและอายุจะถูกนำไปคำนวณเกณฑ์คะแนน ACRPT อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {editingExaminee ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ลำดับคิว *
                </label>
                <input
                  type="number"
                  min={1}
                  value={queueNo}
                  onChange={(e) => setQueueNo(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">ยศ *</label>
                <select
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {rankOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  <option value="__custom__">ระบุยศอื่นๆ...</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ยศ *</label>
              <select
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {rankOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="__custom__">ระบุยศอื่นๆ...</option>
              </select>
            </div>
          )}

          {rank === '__custom__' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ระบุยศ / คำนำหน้า *
              </label>
              <input
                type="text"
                value={customRank}
                onChange={(e) => setCustomRank(e.target.value)}
                placeholder="เช่น ว่าที่ ร.ต., ร.ท.(หญิง)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อ *</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="กรอกชื่อ"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">นามสกุล *</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="กรอกนามสกุล"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                สังกัด / กองร้อย / แผนก
              </label>
              <div className="relative">
                <input
                  type="text"
                  list="acrpt-unit-history"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="เช่น ร้อย.อวบ.1, บก.พัน."
                  className="w-full px-3 py-2 pr-8 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                {unit && (
                  <button
                    type="button"
                    onClick={() => setUnit('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    title="ล้างข้อความ"
                    aria-label="ล้างช่องสังกัด"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <datalist id="acrpt-unit-history">
                {savedUnits.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              {savedUnits.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {savedUnits.slice(0, 6).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                        unit === u
                          ? 'bg-emerald-50 border-emerald-700 text-emerald-900 font-medium'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                สังกัดใน กอ.รมน.
              </label>
              <div className="relative">
                <input
                  type="text"
                  list="acrpt-isoc-unit-history"
                  value={isocUnit}
                  onChange={(e) => setIsocUnit(e.target.value)}
                  placeholder="เช่น กอ.รมน.ภาค 4 สน., ฉก.นราธิวาส"
                  className="w-full px-3 py-2 pr-8 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                {isocUnit && (
                  <button
                    type="button"
                    onClick={() => setIsocUnit('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    title="ล้างข้อความ"
                    aria-label="ล้างช่องสังกัดใน กอ.รมน."
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <datalist id="acrpt-isoc-unit-history">
                {!savedIsocUnits.includes(NORMAL_UNIT_LABEL) && (
                  <option value={NORMAL_UNIT_LABEL} />
                )}
                {savedIsocUnits.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsocUnit(NORMAL_UNIT_LABEL)}
                  className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                    isocUnit.trim() === NORMAL_UNIT_LABEL
                      ? 'bg-amber-50 border-amber-500 text-amber-900 font-semibold'
                      : 'bg-amber-50/50 border-amber-200 text-amber-800 hover:border-amber-400'
                  }`}
                  title="กดเลือกเพื่อให้กำลังพลนายนี้ทดสอบเฉพาะ 3 สถานี (สถานี 3, 5, 6)"
                >
                  {NORMAL_UNIT_LABEL} (สอบ 3 สถานี)
                </button>
                {savedIsocUnits
                  .filter((u) => u !== NORMAL_UNIT_LABEL)
                  .slice(0, 5)
                  .map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setIsocUnit(u)}
                      className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                        isocUnit === u
                          ? 'bg-emerald-50 border-emerald-700 text-emerald-900 font-medium'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
              </div>
              {isocUnit.trim() === NORMAL_UNIT_LABEL && (
                <p className="mt-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                  หน่วยปกติ: ทดสอบเฉพาะสถานี 3 (ดันพื้น), 5 (กระดานคว่ำ/ยกเข่า), 6 (วิ่ง 2 กม.) · เต็ม 300 คะแนน
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เพศ *</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGenderChange('male')}
                  className={`py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                    gender === 'male'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  ชาย
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange('female')}
                  className={`py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                    gender === 'female'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  หญิง
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                อายุ (ปี) * · <span className="text-slate-500">กลุ่มเกณฑ์ {ageBracket.label}</span>
              </label>
              <input
                type="number"
                min={14}
                max={65}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                น้ำหนัก (กก.)
              </label>
              <input
                type="number"
                step="0.1"
                min={30}
                max={200}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="เช่น 72"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ส่วนสูง (ซม.)
              </label>
              <input
                type="number"
                step="0.5"
                min={120}
                max={230}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="เช่น 174"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รอบเอว (นิ้ว)
              </label>
              <input
                type="number"
                step="0.5"
                min={18}
                max={65}
                value={waistInches}
                onChange={(e) => setWaistInches(e.target.value)}
                placeholder="เช่น 31"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          {liveBmi && (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
              <span>ค่าดัชนีมวลกาย (BMI) คำนวณอัตโนมัติ</span>
              <span className="font-mono-tabular font-semibold text-slate-900">{liveBmi} kg/m²</span>
            </div>
          )}

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900"
            >
              {editingExaminee ? 'บันทึกการแก้ไข' : 'ลงทะเบียนและรับคิว'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ExamineeScorecardModalProps {
  examinee: Examinee | null;
  settings: TestSettings;
  onClose: () => void;
  onClearStation?: (examineeId: string, stationId: StationId) => void;
}

export const ExamineeScorecardModal: React.FC<ExamineeScorecardModalProps> = ({
  examinee,
  settings,
  onClose,
  onClearStation,
}) => {
  if (!examinee) return null;

  const stations = getStations(settings.station5Mode);
  const summary = summarizeExaminee(examinee, settings);
  const ageBracket = getAgeBracket(examinee.age);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-mono-tabular font-semibold text-slate-800">
                คิวที่ #{String(examinee.queueNo).padStart(3, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{examinee.unit}</span>
              {examinee.isocUnit && examinee.isocUnit !== '-' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    กอ.รมน.: {examinee.isocUnit}
                    {summary.isThreeStationTrack ? ' (สอบ 3 สถานี: 3, 5, 6)' : ''}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {examinee.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ {examinee.age} ปี ({ageBracket.label})
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              {examinee.rank} {examinee.firstName} {examinee.lastName}
            </h3>
            {(examinee.weightKg || examinee.heightCm || examinee.waistInches) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600 mt-1 font-mono-tabular">
                <span>น้ำหนัก {examinee.weightKg ?? '—'} กก.</span>
                <span aria-hidden="true">·</span>
                <span>ส่วนสูง {examinee.heightCm ?? '—'} ซม.</span>
                {examinee.weightKg && examinee.heightCm && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      BMI {(examinee.weightKg / Math.pow(examinee.heightCm / 100, 2)).toFixed(1)}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>รอบเอว {examinee.waistInches ?? '—'} นิ้ว</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 shrink-0"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Summary Banner */}
          <div className="grid grid-cols-3 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50">
            <div>
              <div className="text-xs text-slate-500">คะแนนรวม (เต็ม {summary.maxPoints})</div>
              <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                {summary.totalPoints}
                <span className="text-sm font-normal text-slate-400"> / {summary.maxPoints}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">คิดเป็นร้อยละ</div>
              <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                {summary.percentage}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ผลการประเมิน</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                {summary.statusLabel === 'ผ่านเกณฑ์' && (
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ผ่านเกณฑ์
                  </span>
                )}
                {summary.statusLabel === 'ไม่ผ่านเกณฑ์' && (
                  <span className="text-red-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    ไม่ผ่านเกณฑ์
                  </span>
                )}
                {(summary.statusLabel === 'รอทดสอบบางสถานี' ||
                  summary.statusLabel === 'ยังไม่เริ่มทดสอบ') && (
                  <span className="text-amber-700 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 shrink-0" />
                    {summary.statusLabel} ({summary.completedStations}/{summary.totalRequiredStations})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Stations Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">สถานีทดสอบ</th>
                  <th className="text-right font-medium px-4 py-2.5">ผลทดสอบดิบ</th>
                  <th className="text-right font-medium px-4 py-2.5">คะแนน (100)</th>
                  <th className="text-right font-medium px-4 py-2.5">ผู้บันทึก</th>
                  {onClearStation && <th className="text-right font-medium px-3 py-2.5">ล้างผล</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {stations.map((st) => {
                  const isRequired = summary.requiredStations.includes(st.id);
                  const rec = examinee.scores[st.id];
                  const minRaw = getRawValueForPoints(
                    st.id,
                    settings.minStationScore,
                    examinee.gender,
                    examinee.age,
                    settings.station5Mode
                  );
                  const minRequiredText = formatRawValue(st.id, minRaw, settings.station5Mode);
                  const belowMin = isRequired && rec && rec.points < settings.minStationScore;

                  return (
                    <tr
                      key={st.id}
                      className={isRequired ? 'hover:bg-slate-50/70' : 'bg-slate-50/60 text-slate-400'}
                    >
                      <td className="px-4 py-3">
                        <div className={`font-medium ${isRequired ? 'text-slate-900' : 'text-slate-400'}`}>
                          {st.id}. {st.code} · {st.shortName.replace(`สถานี ${st.id} · `, '')}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          {isRequired
                            ? `เกณฑ์ขั้นต่ำ ${settings.minStationScore} คะแนน: ${minRequiredText}`
                            : 'ไม่ต้องสอบ (หน่วยปกติ)'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-slate-800">
                        {!isRequired ? (
                          <span className="text-slate-400">—</span>
                        ) : rec ? (
                          formatRawValue(st.id, rec.rawValue, settings.station5Mode)
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                        {!isRequired ? (
                          <span className="text-xs font-normal text-slate-400">ไม่ต้องสอบ</span>
                        ) : rec ? (
                          <span className={belowMin ? 'text-red-700' : 'text-emerald-700'}>
                            {rec.points}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">รอผล</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">
                        {isRequired && rec ? rec.recordedBy : '—'}
                      </td>
                      {onClearStation && (
                        <td className="px-3 py-3 text-right">
                          {rec ? (
                            <button
                              type="button"
                              onClick={() => onClearStation(examinee.id, st.id)}
                              className="text-xs text-red-600 hover:text-red-800 underline"
                            >
                              ล้าง
                            </button>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
