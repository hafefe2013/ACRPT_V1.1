import React, { useState } from 'react';
import {
  AGE_BRACKETS,
  formatSecondsToMMSS,
  getStationMilestoneValues,
  getStations,
  SCORE_MILESTONES,
} from '../data/acrptScoring';
import { Station5Mode, StationId } from '../types/acrpt';

interface ScoringTableViewProps {
  station5Mode: Station5Mode;
  initialStation?: StationId;
  minStationScore?: number;
}

type TableViewMode = 'both' | 'male' | 'female';

export const ScoringTableView: React.FC<ScoringTableViewProps> = ({
  station5Mode,
  initialStation = 1,
  minStationScore = 70,
}) => {
  const [selectedStation, setSelectedStation] = useState<StationId>(initialStation);
  const [viewMode, setViewMode] = useState<TableViewMode>('both');

  const stations = getStations(station5Mode);
  const station = stations.find((s) => s.id === selectedStation)!;

  function formatCellValue(raw: number): string {
    if (station.inputType === 'time') {
      return formatSecondsToMMSS(raw);
    }
    if (selectedStation === 2) {
      return raw.toFixed(1);
    }
    return String(raw);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              เกณฑ์การทดสอบสมรรถภาพร่างกายกำลังพล ทบ. · 10. ACRPT (ข้อมูล ณ ม.ค. 67)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ตารางคะแนน 55%–100% แบ่งตาม 10 ห้วงอายุ (14–60 ปี) และเพศชาย (ช.) / หญิง (ญ.)
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setViewMode('both')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'both'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              แสดงคู่ ช. / ญ.
            </button>
            <button
              type="button"
              onClick={() => setViewMode('male')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'male'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เฉพาะชาย (ช.)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('female')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'female'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เฉพาะหญิง (ญ.)
            </button>
          </div>
        </div>

        {/* Station Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {stations.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStation(st.id)}
              className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                selectedStation === st.id
                  ? 'border-emerald-700 bg-emerald-50/70 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="text-[11px] font-mono-tabular font-semibold text-emerald-800">
                10.{st.id} · {st.code}
              </div>
              <div className="text-xs font-medium truncate mt-0.5">
                {st.shortName.replace(`สถานี ${st.id} · `, '')}
              </div>
            </button>
          ))}
        </div>

        {/* Selected Station Rule Summary */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
          <div className="font-bold text-slate-900 text-sm">{station.thaiName}</div>
          <p>{station.description}</p>
          <p className="text-slate-500">
            หน่วยวัดในตาราง: {station.unitLabel} ·{' '}
            {station.higherIsBetter
              ? 'ค่ายิ่งมากยิ่งได้คะแนนสูง'
              : 'ใช้เวลายิ่งน้อยยิ่งได้คะแนนสูง'}{' '}
            · เกณฑ์ผ่านขั้นต่ำรายสถานีปัจจุบัน: {minStationScore}%
          </p>
          {selectedStation === 2 && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-1.5">
              หมายเหตุข้อมูลต้นฉบับ ทบ. (หน้า 19): ห้วงอายุ 14–16 ปี ในเอกสารพิมพ์ซ้ำค่าน้ำหนัก กก. ของท่า 10.1 และช่อง 37–41 ปี (ญ. 75%) พิมพ์ 52.0 — ระบบปรับแก้เป็นระยะทางเมตรมาตรฐาน (เทียบเกณฑ์ 27–31 ปี และ 5.2 ม.) เพื่อให้คำนวณคะแนนได้ถูกต้อง
            </p>
          )}
        </div>

        {/* Official RTA Matrix (10 Age Brackets x 10 Score Columns) */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-800">
                <th
                  rowSpan={viewMode === 'both' ? 2 : 1}
                  className="text-center font-bold px-3 py-2.5 border-r border-slate-200 whitespace-nowrap sticky left-0 bg-slate-100 z-10"
                >
                  ห้วงอายุ (ปี)
                </th>
                {SCORE_MILESTONES.map((pts) => {
                  const isPassThreshold = pts === minStationScore;
                  const isMax = pts === 100;
                  return (
                    <th
                      key={pts}
                      colSpan={viewMode === 'both' ? 2 : 1}
                      className={`text-center font-bold px-2 py-2 border-r border-slate-200 last:border-r-0 whitespace-nowrap ${
                        isPassThreshold
                          ? 'bg-amber-50 text-amber-900'
                          : isMax
                            ? 'bg-emerald-50 text-emerald-900'
                            : 'text-slate-800'
                      }`}
                    >
                      {pts}%
                      {isPassThreshold && (
                        <span className="block text-[10px] font-normal text-amber-700">
                          ขั้นต่ำผ่าน
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
              {viewMode === 'both' && (
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                  {SCORE_MILESTONES.map((pts) => (
                    <React.Fragment key={pts}>
                      <th className="text-center font-semibold px-2 py-1.5 border-r border-slate-200">
                        ช.
                      </th>
                      <th className="text-center font-semibold px-2 py-1.5 border-r border-slate-200 last:border-r-0 bg-slate-50/70">
                        ญ.
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-200">
              {AGE_BRACKETS.map((b) => {
                const maleVals = getStationMilestoneValues(selectedStation, 'male', b.min, station5Mode);
                const femaleVals = getStationMilestoneValues(selectedStation, 'female', b.min, station5Mode);

                return (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2.5 text-center font-mono-tabular font-semibold text-slate-900 border-r border-slate-200 whitespace-nowrap sticky left-0 bg-white">
                      {b.shortLabel}
                    </td>
                    {SCORE_MILESTONES.map((pts, idx) => {
                      const isPassThreshold = pts === minStationScore;
                      const isMax = pts === 100;
                      const highlightBg = isPassThreshold
                        ? 'bg-amber-50/50'
                        : isMax
                          ? 'bg-emerald-50/40'
                          : '';

                      if (viewMode === 'both') {
                        return (
                          <React.Fragment key={pts}>
                            <td
                              className={`px-2 py-2.5 text-center font-mono-tabular text-slate-800 border-r border-slate-200 whitespace-nowrap ${highlightBg}`}
                            >
                              {formatCellValue(maleVals[idx])}
                            </td>
                            <td
                              className={`px-2 py-2.5 text-center font-mono-tabular text-slate-600 border-r border-slate-200 last:border-r-0 whitespace-nowrap ${highlightBg}`}
                            >
                              {formatCellValue(femaleVals[idx])}
                            </td>
                          </React.Fragment>
                        );
                      }

                      const val = viewMode === 'male' ? maleVals[idx] : femaleVals[idx];
                      return (
                        <td
                          key={pts}
                          className={`px-3 py-2.5 text-center font-mono-tabular text-slate-800 border-r border-slate-200 last:border-r-0 whitespace-nowrap ${highlightBg}`}
                        >
                          {formatCellValue(val)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
