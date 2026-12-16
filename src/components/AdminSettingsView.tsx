import React, { useRef, useState } from 'react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Database,
  Link2,
  Copy,
} from 'lucide-react';
import { getStations } from '../data/acrptScoring';
import { Examinee, Station5Mode, StationId, TestSettings } from '../types/acrpt';
import { copyTextToClipboard, SUPABASE_SYNC_SQL } from '../utils/shareLink';

interface AdminSettingsViewProps {
  settings: TestSettings;
  examinees: Examinee[];
  onUpdateSettings: (patch: Partial<TestSettings>) => void;
  onResetEmpty: () => void;
  onLoadSample: () => void;
  onImportJson: (jsonText: string) => { ok: boolean; message: string };
  onCreateShareLink: () => Promise<string>;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  settings,
  examinees,
  onUpdateSettings,
  onResetEmpty,
  onLoadSample,
  onImportJson,
  onCreateShareLink,
}) => {
  const [sessionTitle, setSessionTitle] = useState(settings.sessionTitle);
  const [unitName, setUnitName] = useState(settings.unitName);
  const [testDate, setTestDate] = useState(settings.testDate);
  const [passingPercent, setPassingPercent] = useState(settings.passingPercent);
  const [minStationScore, setMinStationScore] = useState(settings.minStationScore);
  const [station5Mode, setStation5Mode] = useState<Station5Mode>(settings.station5Mode);
  const [adminPin, setAdminPin] = useState(settings.adminPin);
  const [stationPins, setStationPins] = useState<Record<StationId, string>>(settings.stationPins);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stations = getStations(station5Mode);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPin.trim()) {
      setFeedback({ type: 'err', text: 'กรุณาระบุรหัสผ่าน Admin' });
      return;
    }
    onUpdateSettings({
      sessionTitle: sessionTitle.trim() || settings.sessionTitle,
      unitName: unitName.trim() || settings.unitName,
      testDate,
      passingPercent,
      minStationScore,
      station5Mode,
      adminPin: adminPin.trim(),
      stationPins,
    });
    setFeedback({ type: 'ok', text: 'บันทึกการตั้งค่าระบบและรหัสผ่านเรียบร้อยแล้ว' });
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ examinees, settings }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ACRPT_Backup_${settings.testDate || 'data'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = onImportJson(text);
      setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">ตั้งค่ารอบการทดสอบและเกณฑ์ประเมิน ทบ. ACRPT</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            กำหนดหัวข้อรายงาน เกณฑ์ผ่านร้อยละ และรหัสผ่านของเจ้าหน้าที่ประจำทั้ง 6 สถานี
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อรอบการทดสอบ (แสดงในหัวรายงาน)
            </label>
            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              หน่วยรับการทดสอบ
            </label>
            <input
              type="text"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">วันที่ทดสอบ</label>
            <input
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              เกณฑ์คะแนนรวมผ่าน (ร้อยละ)
            </label>
            <select
              value={passingPercent}
              onChange={(e) => setPassingPercent(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value={60}>ร้อยละ 60 (360/600)</option>
              <option value={70}>ร้อยละ 70 (420/600)</option>
              <option value={75}>ร้อยละ 75 (450/600)</option>
              <option value={80}>ร้อยละ 80 (480/600)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              คะแนนขั้นต่ำต่อสถานี (0–100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={minStationScore}
              onChange={(e) => setMinStationScore(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              รูปแบบสถานีที่ 5
            </label>
            <select
              value={station5Mode}
              onChange={(e) => setStation5Mode(e.target.value as Station5Mode)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="plank">กระดานคว่ำ (Plank · จับเวลา)</option>
              <option value="legtuck">ยกเข่าแตะศอก (Leg Tuck · ครั้ง)</option>
            </select>
          </div>
        </div>

        {/* Access PINs */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            รหัสผ่านเข้าใช้งานระบบ (Admin และ สถานี 1–6)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัส Admin กลาง
              </label>
              <input
                type="text"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {stations.map((st) => (
              <div key={st.id}>
                <label className="block text-xs font-medium text-slate-700 mb-1 truncate">
                  สถานี {st.id} ({st.code})
                </label>
                <input
                  type="text"
                  value={stationPins[st.id]}
                  onChange={(e) =>
                    setStationPins((prev) => ({ ...prev, [st.id]: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            className={`text-xs rounded-lg px-3.5 py-2.5 flex items-center gap-2 border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>บันทึกการตั้งค่า</span>
          </button>
        </div>
      </form>

      {/* Data Backup & Session Reset */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-slate-500" />
            <span>สำรองข้อมูล (JSON) และจัดการรอบทดสอบ</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            ส่งออกข้อมูลทั้งหมดเป็นไฟล์ JSON เพื่อสำรองหรือย้ายเครื่อง หรือล้างรายชื่อเพื่อเริ่มรอบการทดสอบใหม่
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              try {
                const url = await onCreateShareLink();
                await copyTextToClipboard(url);
                setFeedback({
                  type: 'ok',
                  text: 'คัดลอกลิงก์พร้อมข้อมูลกำลังพลและรหัสผ่านเรียบร้อยแล้ว ส่งให้เครื่องอื่นเปิดใช้งานได้ทันที',
                });
              } catch {
                setFeedback({ type: 'err', text: 'ไม่สามารถคัดลอกลิงก์ได้' });
              }
            }}
            className="px-4 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 flex items-center gap-1.5"
          >
            <Link2 className="w-4 h-4" />
            <span>แชร์ลิงก์พร้อมข้อมูล</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                await copyTextToClipboard(SUPABASE_SYNC_SQL);
                setFeedback({
                  type: 'ok',
                  text: 'คัดลอกคำสั่ง SQL แล้ว นำไปวางและกด Run ใน Supabase > SQL Editor เพื่อเปิดซิงค์ Realtime',
                });
              } catch {
                setFeedback({ type: 'err', text: 'ไม่สามารถคัดลอกคำสั่ง SQL ได้' });
              }
            }}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            <span>คัดลอก SQL เปิดซิงค์ Supabase</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>สำรองข้อมูล (.JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            <span>นำเข้าไฟล์สำรอง (.JSON)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onLoadSample();
              setFeedback({ type: 'ok', text: 'โหลดข้อมูลตัวอย่างกำลังพล 8 นายเรียบร้อยแล้ว' });
            }}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>โหลดข้อมูลตัวอย่าง</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetEmpty();
                  setConfirmReset(false);
                  setFeedback({ type: 'ok', text: 'ล้างรายชื่อผู้รับการทดสอบทั้งหมดแล้ว' });
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                ยืนยันล้างรายชื่อทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
            >
              ล้างรายชื่อเพื่อเริ่มรอบใหม่
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
