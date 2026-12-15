import React, { useState } from 'react';
import {
  AGE_BRACKETS,
  formatRawValue,
  getBenchmarkRange,
  getStations,
} from '../data/acrptScoring';
import { Gender, Station5Mode, StationId } from '../types/acrpt';

interface ScoringTableViewProps {
  station5Mode: Station5Mode;
  initialStation?: StationId;
  minStationScore?: number;
}

export const ScoringTableView: React.FC<ScoringTableViewProps> = ({
  station5Mode,
  initialStation = 1,
  minStationScore = 70,
}) => {
  const [selectedStation, setSelectedStation] = useState<StationId>(initialStation);
  const [gender, setGender] = useState<Gender>('male');

  const stations = getStations(station5Mode);
  const station = stations.find((s) => s.id === selectedStation)!;

  const pointMilestones = [100, 90, 80, 70, 60];

  function interpolateRawForScore(
    stationId: StationId,
    targetPoints: number,
    g: Gender,
    ageSample: number
  ): string {
    const range = getBenchmarkRange(stationId, g, ageSample, station5Mode);
    const ratio = (targetPoints - 60) / 40;
    let raw: number;
    if (station.higherIsBetter) {
      raw = range.min60 + ratio * (range.max100 - range.min60);
    } else {
      raw = range.min60 - ratio * (range.min60 - range.max100);
    }

    if (stationId === 2) {
      return formatRawValue(stationId, Number(raw.toFixed(1)), station5Mode);
    }
    return formatRawValue(stationId, Math.round(raw), station5Mode);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ตารางเกณฑ์คะแนนมาตรฐาน ทบ. ACRPT (6 สถานี)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              แสดงค่าผลทดสอบดิบเทียบเคียงระดับคะแนน 60–100 คะแนน แยกตามกลุ่มอายุและเพศ
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setGender('male')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                gender === 'male'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เกณฑ์กำลังพลชาย
            </button>
            <button
              type="button"
              onClick={() => setGender('female')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${
                gender === 'female'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เกณฑ์กำลังพลหญิง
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
                สถานี {st.id} · {st.code}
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
            หน่วยวัด: {station.unitLabel} ·{' '}
            {station.higherIsBetter
              ? 'ค่ายิ่งมากยิ่งได้คะแนนสูง'
              : 'ใช้เวลายิ่งน้อยยิ่งได้คะแนนสูง'}
          </p>
        </div>

        {/* Reference Matrix */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="text-left font-semibold px-4 py-3">ระดับคะแนน</th>
                {AGE_BRACKETS.map((b) => (
                  <th key={b.id} className="text-right font-semibold px-3 py-3 whitespace-nowrap">
                    {b.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {pointMilestones.map((pts) => (
                <tr key={pts} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono-tabular font-semibold whitespace-nowrap">
                    <span
                      className={
                        pts === 100
                          ? 'text-emerald-700'
                          : pts === minStationScore
                            ? 'text-amber-700'
                            : 'text-slate-900'
                      }
                    >
                      {pts} คะแนน
                    </span>
                    {pts === minStationScore && (
                      <span className="ml-2 text-xs font-normal text-slate-500">(ขั้นต่ำผ่าน)</span>
                    )}
                    {pts === 100 && (
                      <span className="ml-2 text-xs font-normal text-slate-500">(เต็ม)</span>
                    )}
                  </td>
                  {AGE_BRACKETS.map((b) => (
                    <td
                      key={b.id}
                      className="px-3 py-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap"
                    >
                      {interpolateRawForScore(selectedStation, pts, gender, b.min)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
