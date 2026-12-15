import React, { useMemo, useState } from 'react';
import {
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Clock,
  CircleDashed,
  Eye,
  FileSpreadsheet,
} from 'lucide-react';
import { formatRawValue, getStations, summarizeExaminee } from '../data/acrptScoring';
import { Examinee, StationId, TestSettings } from '../types/acrpt';
import { ExamineeScorecardModal } from './ExamineeModal';

interface SummaryReportProps {
  examinees: Examinee[];
  settings: TestSettings;
  onExportCsv: () => void;
  onExportExcel: () => void;
}

export const SummaryReport: React.FC<SummaryReportProps> = ({
  examinees,
  settings,
  onExportCsv,
  onExportExcel,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'completed' | 'passed' | 'failed'>('all');
  const [inspectId, setInspectId] = useState<string | null>(null);
  const stations = getStations(settings.station5Mode);

  const sortedRows = useMemo(() => {
    return [...examinees]
      .sort((a, b) => a.queueNo - b.queueNo)
      .map((ex) => ({
        examinee: ex,
        summary: summarizeExaminee(ex, settings),
      }));
  }, [examinees, settings]);

  const filteredRows = useMemo(() => {
    return sortedRows.filter(({ summary }) => {
      if (filterMode === 'completed') return summary.isComplete;
      if (filterMode === 'passed') return summary.statusLabel === 'ผ่านเกณฑ์';
      if (filterMode === 'failed') return summary.statusLabel === 'ไม่ผ่านเกณฑ์';
      return true;
    });
  }, [sortedRows, filterMode]);

  const cohortStats = useMemo(() => {
    const total = sortedRows.length;
    const completed = sortedRows.filter((r) => r.summary.isComplete);
    const passed = completed.filter((r) => r.summary.passed).length;
    const failed = completed.filter((r) => !r.summary.passed).length;
    const passRate =
      completed.length > 0 ? Number(((passed / completed.length) * 100).toFixed(1)) : 0;
    const avgTotal =
      completed.length > 0
        ? Math.round(
            completed.reduce((acc, r) => acc + r.summary.totalPoints, 0) / completed.length
          )
        : 0;

    const stationAverages = stations.map((st) => {
      const records = sortedRows
        .map((r) => r.examinee.scores[st.id])
        .filter((rec): rec is NonNullable<typeof rec> => rec !== undefined);
      const avg =
        records.length > 0
          ? Number((records.reduce((acc, rec) => acc + rec.points, 0) / records.length).toFixed(1))
          : 0;
      return {
        station: st,
        count: records.length,
        avgPoints: avg,
      };
    });

    return {
      total,
      completedCount: completed.length,
      passed,
      failed,
      passRate,
      avgTotal,
      stationAverages,
    };
  }, [sortedRows, stations]);

  const inspectExaminee = useMemo(
    () => examinees.find((e) => e.id === inspectId) ?? null,
    [examinees, inspectId]
  );

  return (
    <div className="space-y-6 print-container">
      {/* Report Header & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">รายงานสรุปผลการทดสอบสมรรถภาพทางกาย · กองทัพบก (ACRPT)</p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{settings.sessionTitle}</h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-2">
              <span>หน่วย: {settings.unitName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">วันที่ทดสอบ: {settings.testDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                เกณฑ์ผ่าน: รวม ≥ {settings.passingPercent}% และรายสถานี ≥ {settings.minStationScore} คะแนน
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
            <button
              type="button"
              onClick={onExportExcel}
              className="px-4 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>ส่งออก Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>ส่งออก CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์รายงาน</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics & Per-Station Average Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 pt-6 border-t border-slate-200">
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">ยอดกำลังพลทั้งหมด</div>
              <div className="text-2xl font-bold font-mono-tabular text-slate-900 mt-1">
                {cohortStats.total} <span className="text-xs font-normal text-slate-500">นาย</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                ทดสอบครบ 6 สถานี {cohortStats.completedCount} นาย
              </div>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-xs text-slate-500">อัตราผ่านเกณฑ์</div>
              <div className="text-2xl font-bold font-mono-tabular text-emerald-700 mt-1">
                {cohortStats.passRate}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                ผ่าน {cohortStats.passed} · ไม่ผ่าน {cohortStats.failed}
              </div>
            </div>

            <div className="col-span-2 p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500">คะแนนเฉลี่ยรวม (ผู้ทดสอบครบ)</div>
                <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {cohortStats.avgTotal} <span className="text-xs font-normal text-slate-400">/ 600</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">ร้อยละเฉลี่ย</div>
                <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                  {cohortStats.completedCount > 0
                    ? `${((cohortStats.avgTotal / 600) * 100).toFixed(1)}%`
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              คะแนนเฉลี่ยแยกตามสถานีทดสอบ (เต็ม 100 คะแนน)
            </div>
            {cohortStats.stationAverages.map(({ station, count, avgPoints }) => (
              <div key={station.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                <div className="col-span-4 sm:col-span-4 text-slate-700 truncate font-medium">
                  {station.id}. {station.code} · {station.shortName.replace(`สถานี ${station.id} · `, '')}
                </div>
                <div className="col-span-6 sm:col-span-6 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      avgPoints >= settings.minStationScore ? 'bg-emerald-700' : 'bg-amber-600'
                    }`}
                    style={{ width: `${Math.min(100, avgPoints)}%` }}
                  />
                </div>
                <div className="col-span-2 text-right font-mono-tabular font-semibold text-slate-900">
                  {count > 0 ? avgPoints : '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
          <div className="text-sm font-bold text-slate-900">
            บัญชีสรุปคะแนนรายบุคคล ({filteredRows.length} นาย)
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'completed', label: 'ครบ 6 สถานี' },
                { id: 'passed', label: 'ผ่านเกณฑ์' },
                { id: 'failed', label: 'ไม่ผ่านเกณฑ์' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left font-semibold px-3 py-3 whitespace-nowrap">คิว</th>
                <th className="text-left font-semibold px-3 py-3 whitespace-nowrap">ยศ ชื่อ - สกุล</th>
                <th className="text-left font-semibold px-3 py-3 whitespace-nowrap">เพศ/อายุ</th>
                {stations.map((st) => (
                  <th key={st.id} className="text-right font-semibold px-3 py-3 whitespace-nowrap">
                    {st.id}. {st.code}
                  </th>
                ))}
                <th className="text-right font-semibold px-3 py-3 whitespace-nowrap">รวม (600)</th>
                <th className="text-right font-semibold px-3 py-3 whitespace-nowrap">ร้อยละ</th>
                <th className="text-left font-semibold px-3 py-3 whitespace-nowrap">ผลการประเมิน</th>
                <th className="text-right font-semibold px-3 py-3 whitespace-nowrap no-print">
                  ใบคะแนน
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-10 text-center text-slate-500">
                    ไม่มีข้อมูลตามตัวกรองที่เลือก
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ examinee, summary }) => (
                  <tr key={examinee.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono-tabular font-semibold text-slate-900">
                      #{String(examinee.queueNo).padStart(3, '0')}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-medium text-slate-900">
                        {examinee.rank} {examinee.firstName} {examinee.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {examinee.unit}
                        {examinee.isocUnit && examinee.isocUnit !== '-'
                          ? ` · กอ.รมน.: ${examinee.isocUnit}`
                          : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap font-mono-tabular">
                      <div>
                        {examinee.gender === 'male' ? 'ช' : 'ญ'} · {examinee.age}
                      </div>
                      {(examinee.weightKg || examinee.heightCm || examinee.waistInches) && (
                        <div className="text-[10px] text-slate-500">
                          {examinee.weightKg ?? '-'}กก./{examinee.heightCm ?? '-'}ซม./เอว{examinee.waistInches ?? '-'}"
                        </div>
                      )}
                    </td>
                    {([1, 2, 3, 4, 5, 6] as StationId[]).map((sid) => {
                      const rec = examinee.scores[sid];
                      if (!rec) {
                        return (
                          <td key={sid} className="px-3 py-2.5 text-right text-slate-300 font-mono-tabular">
                            —
                          </td>
                        );
                      }
                      const low = rec.points < settings.minStationScore;
                      return (
                        <td key={sid} className="px-3 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                          <div className={`font-semibold ${low ? 'text-red-700' : 'text-slate-900'}`}>
                            {rec.points}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {formatRawValue(sid, rec.rawValue, settings.station5Mode)}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right font-mono-tabular font-bold text-slate-900">
                      {summary.completedStations > 0 ? summary.totalPoints : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular text-slate-700">
                      {summary.completedStations > 0 ? `${summary.percentage}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap font-medium">
                      {summary.statusLabel === 'ผ่านเกณฑ์' && (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ผ่านเกณฑ์
                        </span>
                      )}
                      {summary.statusLabel === 'ไม่ผ่านเกณฑ์' && (
                        <span className="text-red-700 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          ไม่ผ่านเกณฑ์
                        </span>
                      )}
                      {summary.statusLabel === 'รอทดสอบบางสถานี' && (
                        <span className="text-amber-700 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          รอสถานี ({summary.completedStations}/6)
                        </span>
                      )}
                      {summary.statusLabel === 'ยังไม่เริ่มทดสอบ' && (
                        <span className="text-slate-500 flex items-center gap-1">
                          <CircleDashed className="w-3.5 h-3.5 shrink-0" />
                          ยังไม่เริ่ม
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right no-print">
                      <button
                        type="button"
                        onClick={() => setInspectId(examinee.id)}
                        className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                        title="ดูรายละเอียดรายสถานี"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Official Print Sign-off Footer */}
        <div className="hidden print-only p-8 mt-6 border-t border-slate-300">
          <div className="grid grid-cols-2 gap-12 text-xs text-slate-800 pt-4">
            <div className="text-center space-y-8">
              <p>ตรวจถูกต้อง</p>
              <p>ลงชื่อ ....................................................... ประธานกรรมการทดสอบ</p>
              <p>(.......................................................)</p>
            </div>
            <div className="text-center space-y-8">
              <p>รับทราบผลการทดสอบ</p>
              <p>ลงชื่อ ....................................................... ผู้บังคับหน่วย / ผู้แทน</p>
              <p>(.......................................................)</p>
            </div>
          </div>
        </div>
      </div>

      <ExamineeScorecardModal
        examinee={inspectExaminee}
        settings={settings}
        onClose={() => setInspectId(null)}
      />
    </div>
  );
};
