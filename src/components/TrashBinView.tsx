import React, { useMemo, useState } from 'react';
import { Trash2, RotateCcw, Search, CheckCircle2 } from 'lucide-react';
import { summarizeExaminee } from '../data/acrptScoring';
import { TestSettings, TrashedExaminee } from '../types/acrpt';

interface TrashBinViewProps {
  trash: TrashedExaminee[];
  settings: TestSettings;
  onRestore: (trashId: string) => void;
  onRestoreAll: () => void;
  onPermanentDelete: (trashId: string) => void;
  onEmptyTrash: () => void;
}

function formatDeletedTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const TrashBinView: React.FC<TrashBinViewProps> = ({
  trash,
  settings,
  onRestore,
  onRestoreAll,
  onPermanentDelete,
  onEmptyTrash,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trash;
    return trash.filter(({ examinee }) => {
      const text = `${examinee.queueNo} ${examinee.rank} ${examinee.firstName} ${examinee.lastName} ${examinee.unit} ${examinee.isocUnit ?? ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [trash, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ถังขยะสำรองข้อมูลกำลังพล
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รายชื่อกำลังพลและคะแนนที่ถูกลบจะถูกสำรองไว้ที่นี่ ({trash.length} รายการ) สามารถกู้คืนกลับเข้าทะเบียนคิวได้
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {trash.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const count = trash.length;
                    onRestoreAll();
                    setConfirmEmptyAll(false);
                    setFeedback(`กู้คืนข้อมูลกำลังพลทั้งหมด ${count} นายกลับเข้าทะเบียนคิวเรียบร้อยแล้ว`);
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>กู้คืนทั้งหมด</span>
                </button>

                {confirmEmptyAll ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onEmptyTrash();
                        setConfirmEmptyAll(false);
                        setFeedback('ล้างข้อมูลในถังขยะถาวรทั้งหมดเรียบร้อยแล้ว');
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap shrink-0"
                    >
                      ยืนยันลบถาวรทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEmptyAll(false)}
                      className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEmptyAll(true)}
                    className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>ล้างถังขยะ</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {trash.length > 0 && (
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาเลขคิวเดิม, ยศ, ชื่อ, นามสกุล, สังกัด..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            {feedback && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}
          </div>
        )}

        {feedback && trash.length === 0 && (
          <div className="px-5 py-3 border-b border-slate-200 bg-emerald-50 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              {trash.length === 0
                ? 'ยังไม่มีข้อมูลกำลังพลในถังขยะ'
                : 'ไม่พบรายชื่อที่ตรงกับคำค้นหา'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {trash.length === 0
                ? 'เมื่อมีการลบรายชื่อกำลังพลจากทะเบียนคิว ระบบจะนำข้อมูลและคะแนนที่บันทึกไว้มาสำรองเก็บที่นี่อัตโนมัติ'
                : 'ลองเปลี่ยนคำค้นหาใหม่'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">คิวเดิม</th>
                  <th className="text-left font-medium px-4 py-3">ยศ ชื่อ - สกุล</th>
                  <th className="text-left font-medium px-4 py-3">สังกัด</th>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">ผลคะแนนที่บันทึกไว้</th>
                  <th className="text-left font-medium px-4 py-3 whitespace-nowrap">วัน-เวลาที่ลบ</th>
                  <th className="text-right font-medium px-4 py-3 whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((item) => {
                  const { examinee, deletedAt, trashId } = item;
                  const summary = summarizeExaminee(examinee, settings);

                  return (
                    <tr key={trashId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-slate-700 whitespace-nowrap">
                        #{String(examinee.queueNo).padStart(3, '0')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 whitespace-nowrap">
                          {examinee.rank} {examinee.firstName} {examinee.lastName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono-tabular">
                          {examinee.gender === 'male' ? 'ชาย' : 'หญิง'} · อายุ {examinee.age} ปี
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <div>{examinee.unit}</div>
                        {examinee.isocUnit && examinee.isocUnit !== '-' && (
                          <div className="text-xs text-slate-500">กอ.รมน.: {examinee.isocUnit}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-xs text-slate-700 whitespace-nowrap">
                        {summary.completedStations > 0 ? (
                          <span>
                            {summary.completedStations}/{summary.totalRequiredStations} สถานี · {summary.totalPoints}/{summary.maxPoints} คะแนน ({summary.statusLabel})
                          </span>
                        ) : (
                          <span className="text-slate-400">ยังไม่เริ่มทดสอบ</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                        {formatDeletedTime(deletedAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onRestore(trashId);
                              setConfirmDeleteId(null);
                              setFeedback(
                                `กู้คืน ${examinee.rank} ${examinee.firstName} ${examinee.lastName} กลับเข้าทะเบียนคิวแล้ว`
                              );
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>กู้คืน</span>
                          </button>

                          {confirmDeleteId === trashId ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onPermanentDelete(trashId);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap"
                              >
                                ยืนยันลบถาวร
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(trashId)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>ลบถาวร</span>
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
    </div>
  );
};
