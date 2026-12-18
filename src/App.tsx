import React, { useState } from 'react';
import {
  ShieldCheck,
  ClipboardList,
  FileBarChart2,
  Table2,
  Settings,
  LogOut,
  Users,
  Menu,
  X,
  Trash2,
} from 'lucide-react';
import { useAcrptStore } from './store/useAcrptStore';
import { LoginScreen } from './components/LoginScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { StationTerminal } from './components/StationTerminal';
import { SummaryReport } from './components/SummaryReport';
import { ScoringTableView } from './components/ScoringTableView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { TrashBinView } from './components/TrashBinView';
import { OfflineAlertOverlay } from './components/OfflineAlertOverlay';
import { StationId, UserRole } from './types/acrpt';

type AdminTab = 'queue' | 'station' | 'report' | 'criteria' | 'trash' | 'settings';
type StationTab = 'terminal' | 'criteria';

const SESSION_CACHE_KEY = 'rta_acrpt_auth_session_v1';

interface CachedSession {
  user: UserRole;
  adminTab?: AdminTab;
  stationTab?: StationTab;
  adminPreviewStation?: StationId;
}

function loadCachedSession(): CachedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedSession;
    if (!parsed?.user) return null;
    if (parsed.user.type === 'admin') {
      return parsed;
    }
    if (
      parsed.user.type === 'station' &&
      [1, 2, 3, 4, 5, 6].includes(parsed.user.stationId)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedSession(session: CachedSession | null) {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_CACHE_KEY);
    } else {
      localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export default function App() {
  const {
    examinees,
    trash,
    settings,
    isOffline,
    pendingSyncCount,
    isFlushingQueue,
    reconnectedNotice,
    dismissReconnectedNotice,
    retrySyncNow,
    addExaminee,
    updateExaminee,
    deleteExaminee,
    restoreFromTrash,
    restoreAllFromTrash,
    permanentDeleteFromTrash,
    emptyTrash,
    resequenceQueues,
    recordStationScore,
    clearStationScore,
    updateSettings,
    resetToEmptySession,
    loadSampleData,
    importJsonBackup,
    exportCsvReport,
    exportExcelReport,
    createShareLink,
  } = useAcrptStore();

  const initialSession = React.useMemo(() => loadCachedSession(), []);
  const [currentUser, setCurrentUser] = useState<UserRole | null>(
    () => initialSession?.user ?? null
  );
  const [adminTab, setAdminTab] = useState<AdminTab>(
    () => initialSession?.adminTab ?? 'queue'
  );
  const [stationTab, setStationTab] = useState<StationTab>(
    () => initialSession?.stationTab ?? 'terminal'
  );
  const [adminPreviewStation, setAdminPreviewStation] = useState<StationId>(
    () => initialSession?.adminPreviewStation ?? 1
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  React.useEffect(() => {
    if (!currentUser) {
      saveCachedSession(null);
      return;
    }
    saveCachedSession({
      user: currentUser,
      adminTab,
      stationTab,
      adminPreviewStation,
    });
  }, [currentUser, adminTab, stationTab, adminPreviewStation]);

  const handleLogout = () => {
    saveCachedSession(null);
    setCurrentUser(null);
    setMobileMenuOpen(false);
  };
  const offlineOverlay = (
    <OfflineAlertOverlay
      isOffline={isOffline}
      pendingSyncCount={pendingSyncCount}
      isFlushingQueue={isFlushingQueue}
      reconnectedNotice={reconnectedNotice}
      onDismissReconnected={dismissReconnectedNotice}
      onRetrySync={retrySyncNow}
    />
  );

  if (!currentUser) {
    return (
      <>
        {offlineOverlay}
        <LoginScreen
          settings={settings}
          onLogin={(role) => {
            setCurrentUser(role);
            setAdminTab('queue');
            setStationTab('terminal');
          }}
        />
      </>
    );
  }

  const isAdmin = currentUser.type === 'admin';

  const breadcrumbText = isAdmin
    ? adminTab === 'queue'
      ? 'ผู้ดูแลระบบ / ทะเบียนคิวและกำลังพล'
      : adminTab === 'station'
        ? `ผู้ดูแลระบบ / บันทึกผลสถานีที่ ${adminPreviewStation}`
        : adminTab === 'report'
          ? 'ผู้ดูแลระบบ / รายงานสรุปผล ACRPT'
          : adminTab === 'criteria'
            ? 'ผู้ดูแลระบบ / ตารางเกณฑ์คะแนน ทบ.'
            : adminTab === 'trash'
              ? 'ผู้ดูแลระบบ / ถังขยะสำรองข้อมูล'
              : 'ผู้ดูแลระบบ / ตั้งค่าระบบและรหัสผ่าน'
    : stationTab === 'terminal'
      ? `สถานีที่ ${currentUser.stationId} / บันทึกผลทดสอบ`
      : `สถานีที่ ${currentUser.stationId} / ตารางเกณฑ์คะแนน ทบ.`;

  const navItems = isAdmin
    ? [
        { id: 'queue' as const, label: 'ทะเบียนคิวและกำลังพล', icon: Users },
        { id: 'station' as const, label: 'บันทึกผลรายสถานี (1–6)', icon: ClipboardList },
        { id: 'report' as const, label: 'รายงานสรุปผล ACRPT', icon: FileBarChart2 },
        { id: 'criteria' as const, label: 'ตารางเกณฑ์คะแนน ทบ.', icon: Table2 },
        {
          id: 'trash' as const,
          label: trash.length > 0 ? `ถังขยะสำรอง (${trash.length})` : 'ถังขยะสำรอง',
          icon: Trash2,
        },
        { id: 'settings' as const, label: 'ตั้งค่าระบบและรหัสผ่าน', icon: Settings },
      ]
    : [
        { id: 'terminal' as const, label: `สถานีที่ ${currentUser.stationId} · ลงผล`, icon: ClipboardList },
        { id: 'criteria' as const, label: 'ตารางเกณฑ์คะแนน ทบ.', icon: Table2 },
      ];

  const handleJumpToStation = (stationId: StationId) => {
    setAdminPreviewStation(stationId);
    setAdminTab('station');
  };

  return (
    <>
      {offlineOverlay}
      <div
        className={`min-h-screen bg-[#2e6643] text-[#2e6643] flex flex-col lg:flex-row ${
          isOffline || pendingSyncCount > 0 || isFlushingQueue ? 'pt-10' : ''
        }`}
      >
      {/* Sidebar Navigation */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col justify-between transform transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
                ทบ. ACRPT
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
              aria-label="ปิดเมนู"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-5 py-4 border-b border-slate-800/80 text-xs">
            <div className="text-slate-400">ผู้ใช้งานปัจจุบัน</div>
            <div className="font-semibold text-white mt-0.5 truncate">{currentUser.label}</div>
            <div className="text-slate-400 mt-0.5 truncate">{settings.unitName}</div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isAdmin ? adminTab === item.id : stationTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isAdmin) {
                      setAdminTab(item.id as AdminTab);
                    } else {
                      setStationTab(item.id as StationTab);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>สลับบทบาท / ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 Primary Action on right */}
        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="เปิดเมนู"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-slate-800 truncate">{breadcrumbText}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>เปลี่ยนผู้ใช้งาน</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {isAdmin ? (
            <>
              {adminTab === 'queue' && (
                <AdminDashboard
                  examinees={examinees}
                  settings={settings}
                  onAddExaminee={addExaminee}
                  onUpdateExaminee={updateExaminee}
                  onDeleteExaminee={deleteExaminee}
                  onResequenceQueues={resequenceQueues}
                  onClearStationScore={clearStationScore}
                  onJumpToStation={handleJumpToStation}
                  onExportExcel={exportExcelReport}
                  onCreateShareLink={createShareLink}
                />
              )}
              {adminTab === 'station' && (
                <StationTerminal
                  stationId={adminPreviewStation}
                  examinees={examinees}
                  settings={settings}
                  operatorLabel={`Admin (สถานี ${adminPreviewStation})`}
                  isAdminPreview
                  onChangeStationPreview={setAdminPreviewStation}
                  onRecordScore={recordStationScore}
                  onClearScore={clearStationScore}
                />
              )}
              {adminTab === 'report' && (
                <SummaryReport
                  examinees={examinees}
                  settings={settings}
                  onExportCsv={exportCsvReport}
                  onExportExcel={exportExcelReport}
                />
              )}
              {adminTab === 'criteria' && (
                <ScoringTableView
                  station5Mode={settings.station5Mode}
                  minStationScore={settings.minStationScore}
                />
              )}
              {adminTab === 'trash' && (
                <TrashBinView
                  trash={trash}
                  settings={settings}
                  onRestore={restoreFromTrash}
                  onRestoreAll={restoreAllFromTrash}
                  onPermanentDelete={permanentDeleteFromTrash}
                  onEmptyTrash={emptyTrash}
                />
              )}
              {adminTab === 'settings' && (
                <AdminSettingsView
                  settings={settings}
                  examinees={examinees}
                  onUpdateSettings={updateSettings}
                  onResetEmpty={resetToEmptySession}
                  onLoadSample={loadSampleData}
                  onImportJson={importJsonBackup}
                />
              )}
            </>
          ) : (
            <>
              {stationTab === 'terminal' && (
                <StationTerminal
                  stationId={currentUser.stationId}
                  examinees={examinees}
                  settings={settings}
                  operatorLabel={currentUser.label}
                  onRecordScore={recordStationScore}
                  onClearScore={clearStationScore}
                />
              )}
              {stationTab === 'criteria' && (
                <ScoringTableView
                  station5Mode={settings.station5Mode}
                  initialStation={currentUser.stationId}
                  minStationScore={settings.minStationScore}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
    </>
  );
}
