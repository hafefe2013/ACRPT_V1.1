import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Save,
  RotateCcw,
  Users,
  Clock,
} from 'lucide-react';
import {
  calculateStationPoints,
  formatRawValue,
  formatSecondsToMMSS,
  getAgeBracket,
  getBenchmarkRange,
  getRawValueForPoints,
  getStations,
  isStationRequiredForExaminee,
} from '../data/acrptScoring';
import { Examinee, StationId, TestSettings } from '../types/acrpt';

interface StationTerminalProps {
  stationId: StationId;
  examinees: Examinee[];
  settings: TestSettings;
  operatorLabel: string;
  isAdminPreview?: boolean;
  onChangeStationPreview?: (stationId: StationId) => void;
  onRecordScore: (
    examineeId: string,
    stationId: StationId,
    rawValue: number,
    recordedBy: string,
    note?: string
  ) => void;
  onClearScore: (examineeId: string, stationId: StationId) => void;
}

export const StationTerminal: React.FC<StationTerminalProps> = ({
  stationId,
  examinees,
  settings,
  operatorLabel,
  isAdminPreview = false,
  onChangeStationPreview,
  onRecordScore,
  onClearScore,
}) => {
  const stations = getStations(settings.station5Mode);
  const station = stations.find((s) => s.id === stationId)!;

  const [queueFilter, setQueueFilter] = useState<'pending' | 'recorded' | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Form inputs for raw value
  const [numericInput, setNumericInput] = useState<string>('');
  const [minutesInput, setMinutesInput] = useState<string>('');
  const [secondsInput, setSecondsInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const sortedExaminees = useMemo(
    () => [...examinees].sort((a, b) => a.queueNo - b.queueNo),
    [examinees]
  );

  const eligibleExaminees = useMemo(
    () => sortedExaminees.filter((ex) => isStationRequiredForExaminee(ex, stationId)),
    [sortedExaminees, stationId]
  );

  const pendingList = useMemo(
    () => eligibleExaminees.filter((ex) => ex.scores[stationId] === undefined),
    [eligibleExaminees, stationId]
  );

  const recordedList = useMemo(
    () => eligibleExaminees.filter((ex) => ex.scores[stationId] !== undefined),
    [eligibleExaminees, stationId]
  );

  const displayedQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      queueFilter === 'pending'
        ? q
          ? sortedExaminees.filter(
              (ex) => !isStationRequiredForExaminee(ex, stationId) || ex.scores[stationId] === undefined
            )
          : pendingList
        : queueFilter === 'recorded'
          ? recordedList
          : sortedExaminees;

    if (!q) return base;
    return base.filter((ex) => {
      const full = `${ex.queueNo} ${ex.rank} ${ex.firstName} ${ex.lastName} ${ex.unit} ${ex.isocUnit ?? ''}`.toLowerCase();
      return full.includes(q);
    });
  }, [queueFilter, pendingList, recordedList, sortedExaminees, searchQuery, stationId]);

  // Select first pending examinee automatically if none selected or station switched
  useEffect(() => {
    if (!selectedId || !sortedExaminees.some((e) => e.id === selectedId)) {
      const first = pendingList[0] ?? eligibleExaminees[0] ?? null;
      setSelectedId(first ? first.id : null);
    }
  }, [stationId, sortedExaminees, eligibleExaminees, pendingList, selectedId]);

  const selectedExaminee = useMemo(
    () => sortedExaminees.find((ex) => ex.id === selectedId) ?? null,
    [sortedExaminees, selectedId]
  );
  const isExemptForStation = selectedExaminee
    ? !isStationRequiredForExaminee(selectedExaminee, stationId)
    : false;

  // Clear status banner only when switching examinee or station
  useEffect(() => {
    setSaveMessage(null);
    setInputError(null);
  }, [selectedId, stationId]);

  const currentStationRecord = selectedExaminee?.scores[stationId];
  const currentRawValue = currentStationRecord?.rawValue;
  const currentNote = currentStationRecord?.note ?? '';

  // Sync form inputs whenever selected examinee or this station's stored score changes
  useEffect(() => {
    if (!selectedExaminee) {
      setNumericInput('');
      setMinutesInput('');
      setSecondsInput('');
      setNoteInput('');
      return;
    }

    if (currentRawValue !== undefined) {
      if (station.inputType === 'time') {
        const mins = Math.floor(currentRawValue / 60);
        const secs = Math.round(currentRawValue % 60);
        setMinutesInput(String(mins));
        setSecondsInput(String(secs).padStart(2, '0'));
      } else {
        setNumericInput(String(currentRawValue));
      }
      setNoteInput(currentNote);
    } else {
      setNumericInput('');
      setMinutesInput('');
      setSecondsInput('');
      setNoteInput('');
    }
  }, [selectedId, stationId, station.inputType, currentRawValue, currentNote]);

  // Compute live rawValue and preview points
  const parsedRawValue = useMemo(() => {
    if (station.inputType === 'time') {
      if (minutesInput.trim() === '' && secondsInput.trim() === '') return null;
      const mins = Number(minutesInput || 0);
      const secs = Number(secondsInput || 0);
      if (Number.isNaN(mins) || Number.isNaN(secs) || mins < 0 || secs < 0 || secs >= 60) {
        return null;
      }
      const total = mins * 60 + secs;
      return total > 0 ? total : null;
    } else {
      if (numericInput.trim() === '') return null;
      const val = Number(numericInput);
      if (Number.isNaN(val) || val < 0) return null;
      return val;
    }
  }, [station.inputType, minutesInput, secondsInput, numericInput]);

  const previewPoints = useMemo(() => {
    if (!selectedExaminee || parsedRawValue === null) return null;
    return calculateStationPoints(
      stationId,
      parsedRawValue,
      selectedExaminee.gender,
      selectedExaminee.age,
      settings.station5Mode
    );
  }, [selectedExaminee, parsedRawValue, stationId, settings.station5Mode]);

  const handleCallNextQueue = () => {
    if (pendingList.length === 0) return;
    const currentIndex = pendingList.findIndex((e) => e.id === selectedId);
    const nextItem =
      currentIndex >= 0 && currentIndex + 1 < pendingList.length
        ? pendingList[currentIndex + 1]
        : pendingList[0];
    setSelectedId(nextItem.id);
    setQueueFilter('pending');
  };

  const handleSave = (advanceToNext: boolean) => {
    setInputError(null);
    setSaveMessage(null);
    if (!selectedExaminee || isExemptForStation) return;

    if (parsedRawValue === null) {
      setInputError(
        station.inputType === 'time'
          ? 'กรุณากรอกเวลาให้ถูกต้อง (วินาที 0–59 และเวลารวมมากกว่า 0)'
          : `กรุณากรอกค่าผลทดสอบเป็นตัวเลข (${station.unitLabel})`
      );
      return;
    }

    const pts = calculateStationPoints(
      stationId,
      parsedRawValue,
      selectedExaminee.gender,
      selectedExaminee.age,
      settings.station5Mode
    );

    onRecordScore(selectedExaminee.id, stationId, parsedRawValue, operatorLabel, noteInput);

    if (advanceToNext) {
      const remaining = pendingList.filter((e) => e.id !== selectedExaminee.id);
      if (remaining.length > 0) {
        setSelectedId(remaining[0].id);
        setSaveMessage(
          `บันทึกคิว #${String(selectedExaminee.queueNo).padStart(3, '0')} (${pts} คะแนน) และเลื่อนไปคิวถัดไปแล้ว`
        );
      } else {
        setSaveMessage(
          `บันทึกคิว #${String(selectedExaminee.queueNo).padStart(3, '0')} (${pts} คะแนน) เรียบร้อย — ครบทุกคิวในสถานีนี้แล้ว`
        );
      }
    } else {
      setSaveMessage(
        `บันทึกผลคิว #${String(selectedExaminee.queueNo).padStart(3, '0')} (${pts} คะแนน) เรียบร้อยแล้ว`
      );
    }
  };

  const benchmark = selectedExaminee
    ? getBenchmarkRange(stationId, selectedExaminee.gender, selectedExaminee.age, settings.station5Mode)
    : null;

  return (
    <div className="space-y-6">
      {/* Station Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono-tabular font-semibold text-emerald-800">
              สถานีที่ {station.id} / 6 · {station.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>หน่วยวัด: {station.unitLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              บันทึกแล้ว {recordedList.length}/{eligibleExaminees.length} นาย
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">{station.thaiName}</h2>
          <p className="text-xs text-slate-600">{station.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdminPreview && onChangeStationPreview && (
            <select
              value={stationId}
              onChange={(e) => onChangeStationPreview(Number(e.target.value) as StationId)}
              className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              aria-label="เลือกสถานีที่ต้องการบันทึกผล"
            >
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  สถานี {s.id}: {s.code} ({s.shortName.replace(`สถานี ${s.id} · `, '')})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={pendingList.length === 0}
            onClick={handleCallNextQueue}
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg flex items-center gap-2 whitespace-nowrap"
          >
            <span>เรียกคิวถัดไป ({pendingList.length} รอคิว)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Queue List + Right Score Recorder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500" />
                <span>รายชื่อคิวทดสอบ</span>
              </h3>
              <span className="text-xs font-mono-tabular text-slate-500">
                รอ {pendingList.length} · เสร็จ {recordedList.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาเลขคิว หรือ ชื่อ..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setQueueFilter('pending')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  queueFilter === 'pending'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                รอลงผล ({pendingList.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('recorded')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  queueFilter === 'recorded'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ลงผลแล้ว ({recordedList.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('all')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  queueFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ทั้งหมด ({sortedExaminees.length})
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 max-h-[520px] overflow-y-auto">
            {displayedQueue.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {sortedExaminees.length === 0
                  ? 'ยังไม่มีผู้รับการทดสอบในระบบ (ให้ Admin ลงทะเบียนคิว)'
                  : queueFilter === 'pending'
                    ? 'ไม่มีคิวที่รอลงผลในสถานีนี้แล้ว'
                    : 'ไม่พบรายชื่อที่ค้นหา'}
              </div>
            ) : (
              displayedQueue.map((ex) => {
                const rec = ex.scores[stationId];
                const isSelected = ex.id === selectedId;
                const isLow = rec && rec.points < settings.minStationScore;
                const isExempt = !isStationRequiredForExaminee(ex, stationId);

                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedId(ex.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/80'
                        : isExempt
                          ? 'bg-slate-50/60 hover:bg-slate-100/70'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-slate-900">
                          #{String(ex.queueNo).padStart(3, '0')}
                        </span>
                        <span className={`text-sm font-semibold truncate ${isExempt ? 'text-slate-600' : 'text-slate-900'}`}>
                          {ex.rank} {ex.firstName} {ex.lastName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {ex.unit} · {ex.gender === 'male' ? 'ชาย' : 'หญิง'} {ex.age} ปี
                        {isExempt ? ' · หน่วยปกติ (สอบ 3, 5, 6)' : ''}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {isExempt ? (
                        <span className="text-xs text-slate-400 font-medium">
                          ไม่ต้องสอบ
                        </span>
                      ) : rec ? (
                        <div>
                          <div
                            className={`text-sm font-mono-tabular font-bold ${
                              isLow ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {rec.points} คะแนน
                          </div>
                          <div className="text-[11px] font-mono-tabular text-slate-500">
                            {formatRawValue(stationId, rec.rawValue, settings.station5Mode)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-700 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          รอลงผล
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Score Entry Terminal */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {!selectedExaminee ? (
            <div className="py-16 text-center text-sm text-slate-500">
              กรุณาเลือกผู้รับการทดสอบจากรายการคิวด้านซ้ายเพื่อบันทึกผล
            </div>
          ) : (
            <div className="space-y-6">
              {/* Selected Examinee Identity Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono-tabular font-bold text-emerald-800">
                      คิวที่ #{String(selectedExaminee.queueNo).padStart(3, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedExaminee.unit}</span>
                    {selectedExaminee.isocUnit && selectedExaminee.isocUnit !== '-' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>กอ.รมน.: {selectedExaminee.isocUnit}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {selectedExaminee.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ{' '}
                      {selectedExaminee.age} ปี
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-1">
                    {selectedExaminee.rank} {selectedExaminee.firstName} {selectedExaminee.lastName}
                  </h3>
                  {(selectedExaminee.weightKg || selectedExaminee.heightCm || selectedExaminee.waistInches) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-1 font-mono-tabular">
                      <span>น้ำหนัก {selectedExaminee.weightKg ?? '—'} กก.</span>
                      <span aria-hidden="true">·</span>
                      <span>ส่วนสูง {selectedExaminee.heightCm ?? '—'} ซม.</span>
                      <span aria-hidden="true">·</span>
                      <span>รอบเอว {selectedExaminee.waistInches ?? '—'} นิ้ว</span>
                    </div>
                  )}
                </div>

                {selectedExaminee.scores[stationId] && (
                  <button
                    type="button"
                    onClick={() => onClearScore(selectedExaminee.id, stationId)}
                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>ล้างผลที่บันทึกไว้</span>
                  </button>
                )}
              </div>

              {isExemptForStation && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 space-y-0.5">
                    <div className="font-bold text-sm">หน่วยปกติ (สอบเฉพาะสถานี 3, 5, 6)</div>
                    <p>
                      กำลังพลรายนี้ไม่ต้องเข้ารับการทดสอบในสถานีที่ {station.id} ({station.code}) ระบบจึงล็อกการบันทึกคะแนนไว้
                    </p>
                  </div>
                </div>
              )}

              {/* Calibrated Benchmark Guide for this Examinee */}
              {benchmark && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">เกณฑ์กลุ่มอายุ / เพศ</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedExaminee.gender === 'male' ? 'ชาย' : 'หญิง'} ·{' '}
                      {getAgeBracket(selectedExaminee.age).label}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">
                      ขั้นต่ำผ่านสถานี ({settings.minStationScore} คะแนน)
                    </div>
                    <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {formatRawValue(
                        stationId,
                        getRawValueForPoints(
                          stationId,
                          settings.minStationScore,
                          selectedExaminee.gender,
                          selectedExaminee.age,
                          settings.station5Mode
                        ),
                        settings.station5Mode
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">เกณฑ์คะแนนเต็ม (100 คะแนน)</div>
                    <div className="font-mono-tabular font-semibold text-emerald-800 mt-0.5">
                      {formatRawValue(stationId, benchmark.max100, settings.station5Mode)}
                    </div>
                  </div>
                </div>
              )}

              {/* Raw Value Input + Live Score Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
                <div className="sm:col-span-7 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      บันทึกผลทดสอบดิบ ({station.unitLabel})
                    </label>
                    <p className="text-xs text-slate-500 mb-3">{station.scoringHint}</p>

                    {station.inputType === 'time' ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <label className="block text-[11px] text-slate-500 mb-1">นาที</label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            disabled={isExemptForStation}
                            value={minutesInput}
                            onChange={(e) => {
                              setMinutesInput(e.target.value);
                              setInputError(null);
                            }}
                            placeholder="00"
                            className="w-full px-3.5 py-3 text-xl font-mono-tabular font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          />
                        </div>
                        <span className="text-2xl font-mono-tabular font-bold text-slate-400 pt-5">
                          :
                        </span>
                        <div className="flex-1">
                          <label className="block text-[11px] text-slate-500 mb-1">
                            วินาที (00–59)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            disabled={isExemptForStation}
                            value={secondsInput}
                            onChange={(e) => {
                              setSecondsInput(e.target.value);
                              setInputError(null);
                            }}
                            placeholder="00"
                            className="w-full px-3.5 py-3 text-xl font-mono-tabular font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="number"
                          step={station.step}
                          min={0}
                          max={station.maxValid}
                          disabled={isExemptForStation}
                          value={numericInput}
                          onChange={(e) => {
                            setNumericInput(e.target.value);
                            setInputError(null);
                          }}
                          placeholder="0"
                          className="w-full px-4 py-3 pr-16 text-2xl font-mono-tabular font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
                          {station.unitLabel}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      หมายเหตุเพิ่มเติม (ถ้ามี)
                    </label>
                    <input
                      type="text"
                      disabled={isExemptForStation}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="เช่น ปฏิบัติถูกต้องครบถ้วน / ขอทดสอบซ่อม"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Live Calculated Score Card */}
                <div className="sm:col-span-5 border border-slate-200 rounded-xl p-5 bg-slate-50 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-500">คะแนนคำนวณอัตโนมัติ (ACRPT)</div>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span
                        className={`text-4xl font-bold font-mono-tabular ${
                          previewPoints === null
                            ? 'text-slate-300'
                            : previewPoints >= settings.minStationScore
                              ? 'text-emerald-700'
                              : 'text-red-700'
                        }`}
                      >
                        {previewPoints !== null ? previewPoints : '--'}
                      </span>
                      <span className="text-sm font-mono-tabular text-slate-400">/ 100</span>
                    </div>

                    {parsedRawValue !== null && station.inputType === 'time' && (
                      <div className="text-xs font-mono-tabular text-slate-500 mt-1">
                        เวลาที่บันทึก: {formatSecondsToMMSS(parsedRawValue)}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200">
                    {previewPoints === null ? (
                      <span className="text-xs text-slate-500">
                        กรอกผลทดสอบเพื่อดูผลคะแนนทันที
                      </span>
                    ) : previewPoints >= settings.minStationScore ? (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ผ่านเกณฑ์สถานี (≥ {settings.minStationScore} คะแนน)
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        ต่ำกว่าเกณฑ์ขั้นต่ำสถานี ({settings.minStationScore} คะแนน)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {inputError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {inputError}
                </div>
              )}

              {saveMessage && (
                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isExemptForStation}
                  onClick={() => handleSave(false)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกผล</span>
                </button>
                <button
                  type="button"
                  disabled={isExemptForStation}
                  onClick={() => handleSave(true)}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <span>บันทึกและไปคิวถัดไป</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
