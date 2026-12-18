import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  ListOrdered,
  Pencil,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock,
  CircleDashed,
  FileSpreadsheet,
  Link2,
  Check,
} from 'lucide-react';
import { getAgeBracket, getStations, isStationRequiredForExaminee, summarizeExaminee } from '../data/acrptScoring';
import { Examinee, Gender, StationId, TestSettings } from '../types/acrpt';
import { copyTextToClipboard } from '../utils/shareLink';
import { ExamineeFormModal, ExamineeScorecardModal } from './ExamineeModal';

interface AdminDashboardProps {
  examinees: Examinee[];
  settings: TestSettings;
  onAddExaminee: (payload: {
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
  onUpdateExaminee: (
    id: string,
    patch: Partial<
      Pick<
        Examinee,
        | 'queueNo'
        | 'rank'
        | 'firstName'
        | 'lastName'
        | 'unit'
        | 'isocUnit'
        | 'gender'
        | 'age'
        | 'weightKg'
        | 'heightCm'
        | 'waistInches'
      >
    >
  ) => void;
  onDeleteExaminee: (id: string) => void;
  onResequenceQueues: () => void;
  onClearStationScore: (examineeId: string, stationId: StationId) => void;
  onJumpToStation: (stationId: StationId) => void;
  onExportExcel: () => void;
  onCreateShareLink: () => Promise<string>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  examinees,
  settings,
  onAddExaminee,
  onUpdateExaminee,
  onDeleteExaminee,
  onResequenceQueues,
  onClearStationScore,
  onJumpToStation,
  onExportExcel,
  onCreateShareLink,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed' | 'testing' | 'waiting'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExaminee, setEditingExaminee] = useState<Examinee | null>(null);
  const [inspectExamineeId, setInspectExamineeId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const handleCopyShareLink = async () => {
    try {
      const url = await onCreateShareLink();
      await copyTextToClipboard(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy share link:', err);
    }
  };

  const stations = getStations(settings.station5Mode);

  const enriched = useMemo(() => {
    return [...examinees]
      .sort((a, b) => a.queueNo - b.queueNo)
      .map((ex) => ({
        examinee: ex,
        summary: summarizeExaminee(ex, settings),
      }));
  }, [examinees, settings]);

  const stats = useMemo(() => {
    const total = enriched.length;
    const completed = enriched.filter((x) => x.summary.isComplete);
    const completed6Count = completed.filter((x) => !x.summary.isThreeStationTrack).length;
    const completed3Count = completed.filter((x) => x.summary.isThreeStationTrack).length;
    const passed = completed.filter((x) => x.summary.passed).length;
    const failed = completed.filter((x) => !x.summary.passed).length;
    const avgPct =
      completed.length > 0
        ? Number(
            (
              completed.reduce((acc, x) => acc + x.summary.percentage, 0) / completed.length
            ).toFixed(1)
          )
        : 0;

    return {
      total,
      completedCount: completed.length,
      completed6Count,
      completed3Count,
      passed,
      failed,
      avgPct,
    };
  }, [enriched]);

  const stationStats = useMemo(() => {
    const map: Record<StationId, { recorded: number; eligible: number }> = {
      1: { recorded: 0, eligible: 0 },
      2: { recorded: 0, eligible: 0 },
      3: { recorded: 0, eligible: 0 },
      4: { recorded: 0, eligible: 0 },
      5: { recorded: 0, eligible: 0 },
      6: { recorded: 0, eligible: 0 },
    };
    examinees.forEach((ex) => {
      ([1, 2, 3, 4, 5, 6] as StationId[]).forEach((sid) => {
        if (isStationRequiredForExaminee(ex, sid)) {
          map[sid].eligible += 1;
          if (ex.scores[sid]) map[sid].recorded += 1;
        }
      });
    });
    return map;
  }, [examinees]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ examinee, summary }) => {
      if (statusFilter === 'passed' && summary.statusLabel !== 'ผ่านเกณฑ์') return false;
      if (statusFilter === 'failed' && summary.statusLabel !== 'ไม่ผ่านเกณฑ์') return false;
      if (statusFilter === 'testing' && summary.statusLabel !== 'รอทดสอบบางสถานี') return false;
      if (statusFilter === 'waiting' && summary.statusLabel !== 'ยังไม่เริ่มทดสอบ') return false;

      if (!q) return true;
      const queueStr = String(examinee.queueNo);
      const fullName = `${examinee.rank} ${examinee.firstName} ${examinee.lastName}`.toLowerCase();
      return (
        queueStr.includes(q) ||
        fullName.includes(q) ||
        examinee.unit.toLowerCase().includes(q) ||
        (examinee.isocUnit ?? '').toLowerCase().includes(q)
      );
    });
  }, [enriched, searchQuery, statusFilter]);

  const nextQueueNo = useMemo(
    () => examinees.reduce((max, ex) => Math.max(max, ex.queueNo), 0) + 1,
    [examinees]
  );

  const [persistedUnits, setPersistedUnits] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rta_acrpt_saved_units_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [persistedIsocUnits, setPersistedIsocUnits] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rta_acrpt_saved_isoc_units_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const savedUnits = useMemo(() => {
    const set = new Set<string>();
    persistedUnits.forEach((u) => {
      if (u && u !== '-') set.add(u);
    });
    examinees.forEach((ex) => {
      if (ex.unit && ex.unit !== '-') set.add(ex.unit);
    });
    return Array.from(set);
  }, [persistedUnits, examinees]);

  const savedIsocUnits = useMemo(() => {
    const set = new Set<string>();
    persistedIsocUnits.forEach((u) => {
      if (u && u !== '-') set.add(u);
    });
    examinees.forEach((ex) => {
      if (ex.isocUnit && ex.isocUnit !== '-') set.add(ex.isocUnit);
    });
    return Array.from(set);
  }, [persistedIsocUnits, examinees]);

  const rememberUnits = (unitVal: string, isocVal?: string) => {
    if (unitVal && unitVal !== '-') {
      setPersistedUnits((prev) => {
        const next = [unitVal, ...prev.filter((u) => u !== unitVal)].slice(0, 20);
        try {
          localStorage.setItem('rta_acrpt_saved_units_v1', JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    }
    if (isocVal && isocVal !== '-') {
      setPersistedIsocUnits((prev) => {
        const next = [isocVal, ...prev.filter((u) => u !== isocVal)].slice(0, 20);
        try {
          localStorage.setItem('rta_acrpt_saved_isoc_units_v1', JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    }
  };

  const inspectExaminee = useMemo(
    () => examinees.find((ex) => ex.id === inspectExamineeId) ?? null,
    [examinees, inspectExamineeId]
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">กำลังพลในคิวทั้งหมด</div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
            {stats.total} <span className="text-sm font-normal text-slate-500">นาย</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono-tabular">
            ทดสอบครบแล้ว {stats.completedCount} นาย
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">ผ่านเกณฑ์ (≥ {settings.passingPercent}%)</div>
          <div className="text-2xl font-bold font-mono-tabular text-emerald-700 mt-1">
            {stats.passed} <span className="text-sm font-normal text-slate-500">นาย</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {stats.completedCount > 0
              ? `คิดเป็น ${Math.round((stats.passed / stats.completedCount) * 100)}% ของผู้จบคิว`
              : 'ยังไม่มีผู้ทดสอบครบ'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">ไม่ผ่านเกณฑ์</div>
          <div className="text-2xl font-bold font-mono-tabular text-red-700 mt-1">
            {stats.failed} <span className="text-sm font-normal text-slate-500">นาย</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            รวมผู้มีสถานีใดสถานีหนึ่งต่ำกว่า {settings.minStationScore}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">คะแนนเฉลี่ยรวม</div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
            <span className="text-sm font-normal text-slate-500">เฉลี่ยร้อยละ </span>
            {stats.avgPct}%
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono-tabular">
            {stats.completedCount > 0
              ? `6 สถานี ${stats.completed6Count} · 3 สถานี ${stats.completed3Count} นาย`
              : 'ยังไม่มีผู้ทดสอบครบ'}
          </div>
        </div>
      </div>

      {/* 6 Stations Live Progress Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">ความคืบหน้าการบันทึกผลรายสถานี (6 สถานี)</h2>
            <p className="text-xs text-slate-500">คลิกที่สถานีเพื่อเข้าหน้าจอบันทึกผลของสถานีนั้นทันที</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stations.map((st) => {
            const { recorded, eligible } = stationStats[st.id];
            const pct = eligible > 0 ? Math.round((recorded / eligible) * 100) : 0;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onJumpToStation(st.id)}
                className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-emerald-700 hover:bg-emerald-50/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular font-semibold text-emerald-800">
                    สถานี {st.id} · {st.code}
                  </span>
                  <span className="font-mono-tabular text-slate-500">{pct}%</span>
                </div>
                <div className="text-xs font-medium text-slate-800 mt-1 truncate">
                  {st.shortName.replace(`สถานี ${st.id} · `, '')}
                </div>
                <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono-tabular text-slate-500 mt-1.5">
                  บันทึกแล้ว {recorded}/{eligible} นาย
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Queue & Examinee Management Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาเลขคิว, ยศ, ชื่อ, นามสกุล, สังกัด..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'waiting', label: 'รอทดสอบ' },
                  { id: 'testing', label: 'กำลังทดสอบ' },
                  { id: 'passed', label: 'ผ่านเกณฑ์' },
                  { id: 'failed', label: 'ไม่ผ่าน' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className={`px-3.5 py-2 text-xs font-medium border rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                shareCopied
                  ? 'text-emerald-900 bg-emerald-100 border-emerald-300'
                  : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
              }`}
              title="คัดลอกลิงก์ที่มีข้อมูลรายชื่อ คะแนน และการตั้งค่าทั้งหมดติดไปด้วย"
            >
              {shareCopied ? <Check className="w-4 h-4 text-emerald-700" /> : <Link2 className="w-4 h-4" />}
              <span>{shareCopied ? 'คัดลอกลิงก์แล้ว' : 'แชร์ลิงก์พร้อมข้อมูล'}</span>
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 flex items-center gap-1.5 whitespace-nowrap"
              title="ส่งออกตารางผลทดสอบทั้งหมดเป็นไฟล์ Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>ส่งออก Excel</span>
            </button>
            <button
              type="button"
              onClick={onResequenceQueues}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
              title="เรียงลำดับหมายเลขคิวใหม่ตั้งแต่ 1 ถึง N"
            >
              <ListOrdered className="w-4 h-4" />
              <span>เรียงคิวใหม่ 1–{examinees.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingExaminee(null);
                setIsFormOpen(true);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 flex items-center gap-1.5 whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>ลงทะเบียนกำลังพลใหม่</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              {examinees.length === 0
                ? 'ยังไม่มีรายชื่อกำลังพลในระบบ'
                : 'ไม่พบรายชื่อที่ตรงกับเงื่อนไขการค้นหา'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {examinees.length === 0
                ? 'กดปุ่ม "ลงทะเบียนกำลังพลใหม่" เพื่อสร้างลำดับคิวทดสอบ'
                : 'ลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะ'}
            </p>
            {examinees.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingExaminee(null);
                  setIsFormOpen(true);
                }}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900"
              >
                ลงทะเบียนรายแรก
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">ลำดับคิว</th>
                  <th className="text-left font-medium px-4 py-3">ยศ ชื่อ - สกุล</th>
                  <th className="text-left font-medium px-4 py-3">สังกัด</th>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">เพศ / อายุ</th>
                  <th className="text-center font-medium px-4 py-3 whitespace-nowrap">สถานี 1–6</th>
                  <th className="text-right font-medium px-4 py-3 whitespace-nowrap">คะแนนรวม</th>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">สถานะ</th>
                  <th className="text-right font-medium px-4 py-3 whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map(({ examinee, summary }) => {
                  const bracket = getAgeBracket(examinee.age);
                  return (
                    <tr key={examinee.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                        #{String(examinee.queueNo).padStart(3, '0')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 whitespace-nowrap">
                          {examinee.rank} {examinee.firstName} {examinee.lastName}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-slate-800">{examinee.unit}</div>
                        {examinee.isocUnit && examinee.isocUnit !== '-' && (
                          <div className="text-[11px] text-slate-500">
                            กอ.รมน.: {examinee.isocUnit}
                            {summary.isThreeStationTrack ? ' (สอบ 3 สถานี)' : ''}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        <div>
                          {examinee.gender === 'male' ? 'ชาย' : 'หญิง'} ·{' '}
                          <span className="font-mono-tabular">{examinee.age} ปี</span>{' '}
                          <span className="text-slate-400">({bracket.label})</span>
                        </div>
                        {(examinee.weightKg || examinee.heightCm || examinee.waistInches) && (
                          <div className="text-[11px] font-mono-tabular text-slate-500 mt-0.5">
                            {examinee.weightKg ? `${examinee.weightKg} กก.` : '—'} ·{' '}
                            {examinee.heightCm ? `${examinee.heightCm} ซม.` : '—'} ·{' '}
                            เอว {examinee.waistInches ? `${examinee.waistInches}"` : '—'}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {([1, 2, 3, 4, 5, 6] as StationId[]).map((sid) => {
                            const isRequired = summary.requiredStations.includes(sid);
                            const rec = examinee.scores[sid];
                            const isLow = isRequired && rec && rec.points < settings.minStationScore;
                            if (!isRequired) {
                              return (
                                <button
                                  key={sid}
                                  type="button"
                                  onClick={() => onJumpToStation(sid)}
                                  title={`สถานี ${sid}: หน่วยปกติ (ไม่ต้องสอบ)`}
                                  className="w-7 h-7 rounded text-xs font-mono-tabular font-medium border bg-slate-100 border-slate-200 text-slate-300"
                                >
                                  —
                                </button>
                              );
                            }
                            return (
                              <button
                                key={sid}
                                type="button"
                                onClick={() => onJumpToStation(sid)}
                                title={
                                  rec
                                    ? `สถานี ${sid}: ${rec.points} คะแนน (คลิกเพื่อไปสถานี ${sid})`
                                    : `สถานี ${sid}: ยังไม่บันทึก`
                                }
                                className={`w-7 h-7 rounded text-xs font-mono-tabular font-semibold border transition-colors ${
                                  !rec
                                    ? 'bg-white border-slate-200 text-slate-400 hover:border-slate-400'
                                    : isLow
                                      ? 'bg-red-50 border-red-200 text-red-700'
                                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                }`}
                              >
                                {rec ? rec.points : sid}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {summary.completedStations > 0 ? (
                          <div>
                            <span className="font-semibold text-slate-900">
                              {summary.totalPoints}
                            </span>
                            <span className="text-xs text-slate-400"> / {summary.maxPoints}</span>
                            <div className="text-[11px] text-slate-500">{summary.percentage}%</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">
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
                        {summary.statusLabel === 'รอทดสอบบางสถานี' && (
                          <span className="text-amber-700 flex items-center gap-1.5">
                            <Clock className="w-4 h-4 shrink-0" />
                            รอสถานี ({summary.completedStations}/{summary.totalRequiredStations})
                          </span>
                        )}
                        {summary.statusLabel === 'ยังไม่เริ่มทดสอบ' && (
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <CircleDashed className="w-4 h-4 shrink-0" />
                            รอเข้าทดสอบ
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectExamineeId(examinee.id)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            title="ดูใบคะแนน 6 สถานี"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExaminee(examinee);
                              setIsFormOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            title="แก้ไขข้อมูล / คิว"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === examinee.id ? (
                            <div className="inline-flex items-center gap-1 ml-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteExaminee(examinee.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                              >
                                ยืนยันลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded hover:bg-slate-200"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(examinee.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                              title="ลบรายชื่อ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ExamineeFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editingExaminee={editingExaminee}
        nextQueueNo={nextQueueNo}
        savedUnits={savedUnits}
        savedIsocUnits={savedIsocUnits}
        onSave={(payload) => {
          rememberUnits(payload.unit, payload.isocUnit);
          if (editingExaminee) {
            onUpdateExaminee(editingExaminee.id, payload);
          } else {
            onAddExaminee(payload);
          }
        }}
      />

      <ExamineeScorecardModal
        examinee={inspectExaminee}
        settings={settings}
        onClose={() => setInspectExamineeId(null)}
        onClearStation={onClearStationScore}
      />
    </div>
  );
};
