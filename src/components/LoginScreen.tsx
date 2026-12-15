import React, { useState } from 'react';
import { KeyRound, ShieldCheck, ClipboardCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { getStations } from '../data/acrptScoring';
import { StationId, TestSettings, UserRole } from '../types/acrpt';

interface LoginScreenProps {
  settings: TestSettings;
  onLogin: (role: UserRole) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ settings, onLogin }) => {
  const [selectedMode, setSelectedMode] = useState<'admin' | 'station'>('station');
  const [selectedStation, setSelectedStation] = useState<StationId>(1);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const stations = getStations(settings.station5Mode);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedMode === 'admin') {
      if (pin.trim() === settings.adminPin) {
        onLogin({ type: 'admin', label: 'ผู้ดูแลระบบ (Admin)' });
      } else {
        setError('รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง');
      }
    } else {
      const expected = settings.stationPins[selectedStation];
      if (pin.trim() === expected) {
        const st = stations.find((s) => s.id === selectedStation)!;
        onLogin({
          type: 'station',
          stationId: selectedStation,
          label: `กรรมการสถานีที่ ${selectedStation} (${st.code})`,
        });
      } else {
        setError(`รหัสผ่านสถานีที่ ${selectedStation} ไม่ถูกต้อง`);
      }
    }
  };

  const handleQuickDemoFill = () => {
    setError(null);
    if (selectedMode === 'admin') {
      setPin(settings.adminPin);
      onLogin({ type: 'admin', label: 'ผู้ดูแลระบบ (Admin)' });
    } else {
      const st = stations.find((s) => s.id === selectedStation)!;
      setPin(settings.stationPins[selectedStation]);
      onLogin({
        type: 'station',
        stationId: selectedStation,
        label: `กรรมการสถานีที่ ${selectedStation} (${st.code})`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Left institutional context column */}
        <div className="lg:col-span-5 bg-slate-900 text-slate-100 p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-slate-400 tracking-wide">กองทัพบก · Royal Thai Army</p>
                <h1 className="text-lg font-semibold text-white">ระบบบันทึกผล ACRPT</h1>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white leading-snug mb-3 text-balance">
              การทดสอบสมรรถภาพร่างกายเพื่อความพร้อมรบ 6 สถานี
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              {settings.sessionTitle}
            </p>

            <div className="border-t border-slate-800 pt-5 space-y-2.5 text-xs text-slate-300">
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">หน่วยรับการทดสอบ</span>
                <span className="text-right font-medium text-slate-200">{settings.unitName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">เกณฑ์ผ่านภาพรวม</span>
                <span className="font-mono-tabular font-medium text-emerald-400">
                  ร้อยละ {settings.passingPercent}% (ขั้นต่ำ {settings.minStationScore}/สถานี)
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">รูปแบบสถานีที่ 5</span>
                <span className="font-medium text-slate-200">
                  {settings.station5Mode === 'plank' ? 'กระดานคว่ำ (Plank)' : 'ยกเข่าแตะศอก (Leg Tuck)'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-800 text-xs text-slate-400 space-y-1">
            <p className="font-medium text-slate-300">รหัสเข้าใช้งานเริ่มต้น</p>
            <p className="font-mono-tabular">
              Admin: {settings.adminPin} · สถานี 1–6: 0001–0006
            </p>
          </div>
        </div>

        {/* Right login panel */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-slate-900">เข้าสู่ระบบปฏิบัติงาน</h3>
            <p className="text-sm text-slate-500 mt-1">
              เลือกบทบาทผู้ใช้งาน (Admin กลาง หรือ กรรมการประจำสถานี 1–6)
            </p>
          </div>

          {/* Segmented Role Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setSelectedMode('station');
                setPin('');
                setError(null);
              }}
              className={`py-2.5 px-3 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                selectedMode === 'station'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>เจ้าหน้าที่ประจำสถานี</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedMode('admin');
                setPin('');
                setError(null);
              }}
              className={`py-2.5 px-3 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                selectedMode === 'admin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>ผู้ดูแลระบบ (Admin)</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {selectedMode === 'station' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  เลือกสถานีทดสอบที่รับผิดชอบ (6 สถานี)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {stations.map((st) => {
                    const active = selectedStation === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStation(st.id);
                          setError(null);
                        }}
                        className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'border-emerald-700 bg-emerald-50/70 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono-tabular font-semibold text-emerald-800">
                            สถานีที่ {st.id} · {st.code}
                          </span>
                          <span className="text-xs text-slate-400 font-mono-tabular">
                            {st.unitLabel}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-slate-800 mt-0.5 truncate">
                          {st.shortName.replace(`สถานี ${st.id} · `, '')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedMode === 'admin' && (
              <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">สิทธิ์ผู้ดูแลระบบ / กรรมการกลาง</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  ลงทะเบียนกำลังพล จัดลำดับคิวทดสอบ ตั้งค่าเกณฑ์คะแนนและรหัสผ่านทุกสถานี
                  ติดตามผลแบบเรียลไทม์ และออกรายงานสรุปผล ACRPT
                </p>
              </div>
            )}

            <div>
              <label htmlFor="login-pin" className="block text-sm font-medium text-slate-700 mb-1.5">
                รหัสผ่าน (PIN)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-pin"
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setError(null);
                  }}
                  placeholder={
                    selectedMode === 'admin'
                      ? `กรอกรหัส Admin (ค่าเริ่มต้น ${settings.adminPin})`
                      : `กรอกรหัสสถานี ${selectedStation} (ค่าเริ่มต้น ${settings.stationPins[selectedStation]})`
                  }
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>เข้าสู่ระบบ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleQuickDemoFill}
                className="py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                เข้าใช้งานทันที (รหัสเริ่มต้น)
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
