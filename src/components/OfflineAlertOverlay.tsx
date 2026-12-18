import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, X, AlertTriangle, CloudUpload } from 'lucide-react';

interface OfflineAlertOverlayProps {
  isOffline: boolean;
  pendingSyncCount: number;
  isFlushingQueue: boolean;
  reconnectedNotice: { syncedCount: number } | null;
  onDismissReconnected: () => void;
  onRetrySync: () => Promise<void>;
}

export const OfflineAlertOverlay: React.FC<OfflineAlertOverlayProps> = ({
  isOffline,
  pendingSyncCount,
  isFlushingQueue,
  reconnectedNotice,
  onDismissReconnected,
  onRetrySync,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // Open popup immediately whenever connection drops
  useEffect(() => {
    if (isOffline) {
      setModalOpen(true);
    } else {
      setModalOpen(false);
    }
  }, [isOffline]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetrySync();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <>
      {/* Persistent Top Alert Strip while offline or flushing pending queue */}
      {(isOffline || pendingSyncCount > 0 || isFlushingQueue) && (
        <div
          className={`no-print fixed top-0 inset-x-0 z-50 px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 shadow-sm ${
            isOffline ? 'bg-red-700 text-white' : 'bg-amber-600 text-white'
          }`}
          role="alert"
        >
          <div className="flex items-center gap-2">
            {isOffline ? (
              <WifiOff className="w-4 h-4 shrink-0" />
            ) : (
              <CloudUpload className="w-4 h-4 shrink-0 animate-pulse" />
            )}
            <span>
              {isOffline
                ? 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต — ข้อมูลที่กรอกถูกบันทึกไว้ในเครื่องและจะส่งอัตโนมัติเมื่อเน็ตกลับมา'
                : 'กำลังส่งข้อมูลที่ค้างไว้ขึ้นระบบกลาง...'}
            </span>
            {pendingSyncCount > 0 && (
              <span className="font-mono-tabular font-bold underline decoration-white/60">
                (รอส่ง {pendingSyncCount} รายการ)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isOffline && !modalOpen && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-medium transition-colors"
              >
                รายละเอียด
              </button>
            )}
            <button
              type="button"
              disabled={retrying || isFlushingQueue}
              onClick={handleRetry}
              className="px-2.5 py-1 rounded bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${retrying || isFlushingQueue ? 'animate-spin' : ''}`} />
              <span>{retrying || isFlushingQueue ? 'กำลังเชื่อมต่อ...' : 'ลองเชื่อมต่อใหม่'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Brief Reconnected Confirmation Toast */}
      {!isOffline && reconnectedNotice && (
        <div
          className="no-print fixed top-4 right-4 z-[60] max-w-md bg-emerald-800 text-white rounded-xl shadow-lg border border-emerald-600 px-4 py-3 flex items-start gap-3"
          role="status"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed flex-1">
            <div className="font-bold text-sm">เชื่อมต่ออินเทอร์เน็ตแล้ว</div>
            <p className="text-emerald-100 mt-0.5">
              {reconnectedNotice.syncedCount > 0
                ? `ส่งข้อมูลที่ค้างไว้จำนวน ${reconnectedNotice.syncedCount} รายการขึ้นฐานข้อมูลกลางเรียบร้อยแล้ว`
                : 'ระบบกลับมาเชื่อมต่อและซิงค์ข้อมูลกับฐานข้อมูลกลางตามปกติแล้ว'}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissReconnected}
            className="p-1 text-emerald-200 hover:text-white rounded"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* High-Visibility Offline Alert Popup Modal */}
      {isOffline && modalOpen && (
        <div
          className="no-print fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-modal-title"
        >
          <div className="bg-white border-2 border-red-300 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-red-50 px-6 py-5 border-b border-red-200 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                <WifiOff className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 id="offline-modal-title" className="text-base font-bold text-red-950">
                  ขาดการเชื่อมต่ออินเทอร์เน็ต
                </h2>
                <p className="text-xs text-red-800 mt-0.5">
                  ไม่สามารถเชื่อมต่อฐานข้อมูลกลาง (Supabase) ได้ในขณะนี้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-red-400 hover:text-red-700 rounded-lg hover:bg-red-100"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-700">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">ยังสามารถกรอกและบันทึกข้อมูลต่อได้</p>
                  <p className="mt-1 text-amber-900">
                    ข้อมูลที่ท่านลงทะเบียนหรือบันทึกคะแนนระหว่างที่เน็ตหลุด จะถูกเก็บไว้ในเครื่องนี้อย่างปลอดภัย
                    และระบบจะ<strong>ส่งขึ้นฐานข้อมูลกลางให้อัตโนมัติ</strong>ทันทีที่อินเทอร์เน็ตกลับมาเชื่อมต่อ
                  </p>
                </div>
              </div>

              {pendingSyncCount > 0 && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-600">รายการที่รอส่งขึ้นระบบกลาง</span>
                  <span className="font-mono-tabular font-bold text-red-700">
                    {pendingSyncCount} รายการ
                  </span>
                </div>
              )}

              <p className="text-xs text-slate-500">
                คำแนะนำ: กรุณาตรวจสอบสัญญาณ Wi-Fi / 4G/5G ของเครื่อง และอย่าเพิ่งล้างข้อมูลเบราว์เซอร์ก่อนที่คิวรอส่งจะถูกซิงค์เสร็จสมบูรณ์
              </p>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={retrying}
                  onClick={handleRetry}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
                  <span>{retrying ? 'กำลังตรวจสอบ...' : 'ลองเชื่อมต่อใหม่'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg"
                >
                  รับทราบ (ทำงานแบบออฟไลน์ต่อ)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
