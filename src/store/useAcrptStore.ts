import { useCallback, useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../supabase';
import {
  calculateStationPoints,
  formatRawValue,
  getRawValueForPoints,
  getStations,
  isStationRequiredForExaminee,
  summarizeExaminee,
} from '../data/acrptScoring';
import { createInitialSeedState, DEFAULT_SETTINGS } from '../data/seedData';
import { AcrptAppState, Examinee, Gender, StationId, StationRecord, TestSettings, TrashedExaminee } from '../types/acrpt';
import { decodeStateFromHash, encodeStateToShareUrl } from '../utils/shareLink';

const STORAGE_KEY = 'rta_acrpt_system_state_v1';
const TRASH_STORAGE_KEY = 'rta_acrpt_trash_v1';

function loadTrashFromStorage(): TrashedExaminee[] {
  try {
    const raw = localStorage.getItem(TRASH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TrashedExaminee[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface SupabaseExamineeRow {
  id?: number;
  queue_no: number;
  rank: string;
  first_name: string;
  last_name: string;
  unit: string;
  isoc_unit?: string | null;
  gender: Gender;
  age: number;
  weight_kg?: number | null;
  height_cm?: number | null;
  waist_inches?: number | null;
  station1?: number | null;
  station2?: number | null;
  station3?: number | null;
  station4?: number | null;
  station5?: number | null;
  station6?: number | null;
  total_score?: number | null;
  result?: string | null;
  created_at?: string | null;
}

function isMissingIsocColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    (error.message ?? '').includes('isoc_unit')
  );
}

function withoutIsocUnit(row: SupabaseExamineeRow): Omit<SupabaseExamineeRow, 'isoc_unit'> {
  const { isoc_unit: _ignored, ...rest } = row;
  return rest;
}

function toSupabaseExamineeRow(ex: Examinee, settings: TestSettings): SupabaseExamineeRow {
  const summary = summarizeExaminee(ex, settings);
  return {
    queue_no: ex.queueNo,
    rank: ex.rank,
    first_name: ex.firstName,
    last_name: ex.lastName,
    unit: ex.unit || '-',
    isoc_unit: ex.isocUnit || '-',
    gender: ex.gender,
    age: ex.age,
    weight_kg: ex.weightKg !== undefined ? Math.round(ex.weightKg) : null,
    height_cm: ex.heightCm !== undefined ? Math.round(ex.heightCm) : null,
    waist_inches: ex.waistInches !== undefined ? Math.round(ex.waistInches) : null,
    station1: ex.scores[1]?.points ?? null,
    station2: ex.scores[2]?.points ?? null,
    station3: ex.scores[3]?.points ?? null,
    station4: ex.scores[4]?.points ?? null,
    station5: ex.scores[5]?.points ?? null,
    station6: ex.scores[6]?.points ?? null,
    total_score: summary.totalPoints,
    result: summary.statusLabel,
  };
}

function fromSupabaseExamineeRow(
  row: SupabaseExamineeRow,
  settings: TestSettings,
  existingLocal?: Examinee
): Examinee {
  const gender: Gender = row.gender === 'female' ? 'female' : 'male';
  const scores: Partial<Record<StationId, StationRecord>> = {};

  ([1, 2, 3, 4, 5, 6] as StationId[]).forEach((sid) => {
    const pts = row[`station${sid}` as keyof SupabaseExamineeRow];
    if (typeof pts === 'number') {
      const localRec = existingLocal?.scores[sid];
      if (localRec && localRec.points === pts) {
        scores[sid] = localRec;
      } else {
        scores[sid] = {
          rawValue: getRawValueForPoints(sid, pts, gender, row.age, settings.station5Mode),
          points: pts,
          recordedBy: `สถานี ${sid}`,
          recordedAt: row.created_at || new Date().toISOString(),
        };
      }
    }
  });

  return {
    id: `sb-${row.id}`,
    queueNo: row.queue_no,
    rank: row.rank,
    firstName: row.first_name,
    lastName: row.last_name,
    unit: row.unit || '-',
    isocUnit:
      row.isoc_unit !== undefined && row.isoc_unit !== null
        ? row.isoc_unit || '-'
        : existingLocal?.isocUnit || '-',
    gender,
    age: row.age,
    weightKg: row.weight_kg ?? existingLocal?.weightKg,
    heightCm: row.height_cm ?? existingLocal?.heightCm,
    waistInches: row.waist_inches ?? existingLocal?.waistInches,
    createdAt: row.created_at || existingLocal?.createdAt || new Date().toISOString(),
    scores,
  };
}

function loadStateFromStorage(): AcrptAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as AcrptAppState;
    if (!parsed || !Array.isArray(parsed.examinees) || !parsed.settings) {
      const initial = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const migratedUnitName =
      parsed.settings.unitName === 'กองพันทหารราบที่ 1 กรมทหารราบที่ 11 รักษาพระองค์'
        ? DEFAULT_SETTINGS.unitName
        : parsed.settings.unitName;

    const min70FlagKey = 'rta_acrpt_min70_migrated';
    const hasMigratedMin70 = localStorage.getItem(min70FlagKey) === '1';
    const migratedMinStationScore =
      !hasMigratedMin70 && parsed.settings.minStationScore === 60
        ? DEFAULT_SETTINGS.minStationScore
        : (parsed.settings.minStationScore ?? DEFAULT_SETTINGS.minStationScore);

    const normalizedState: AcrptAppState = {
      examinees: parsed.examinees,
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        unitName: migratedUnitName || DEFAULT_SETTINGS.unitName,
        minStationScore: migratedMinStationScore,
        stationPins: {
          ...DEFAULT_SETTINGS.stationPins,
          ...(parsed.settings.stationPins ?? {}),
        },
      },
    };
    const tableJan67FlagKey = 'rta_acrpt_table_jan67_migrated';
    const hasMigratedJan67 = localStorage.getItem(tableJan67FlagKey) === '1';

    const finalExaminees = !hasMigratedJan67
      ? parsed.examinees.map((ex) => {
          const updatedScores = { ...ex.scores };
          ([1, 2, 3, 4, 5, 6] as StationId[]).forEach((sid) => {
            const rec = updatedScores[sid];
            if (rec) {
              updatedScores[sid] = {
                ...rec,
                points: calculateStationPoints(
                  sid,
                  rec.rawValue,
                  ex.gender,
                  ex.age,
                  normalizedState.settings.station5Mode
                ),
              };
            }
          });
          return { ...ex, scores: updatedScores };
        })
      : normalizedState.examinees;

    const finalState: AcrptAppState = {
      ...normalizedState,
      examinees: finalExaminees,
    };

    if (
      migratedUnitName !== parsed.settings.unitName ||
      migratedMinStationScore !== parsed.settings.minStationScore ||
      !hasMigratedJan67
    ) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(finalState));
    }
    if (!hasMigratedMin70) {
      localStorage.setItem(min70FlagKey, '1');
    }
    if (!hasMigratedJan67) {
      localStorage.setItem(tableJan67FlagKey, '1');
    }
    return finalState;
  } catch {
    return createInitialSeedState();
  }
}

async function syncExamineeToSupabase(
  ex: Examinee,
  settings: TestSettings,
  onAssignedId?: (oldId: string, newId: string) => void
) {
  const row = toSupabaseExamineeRow(ex, settings);

  if (ex.id.startsWith('sb-')) {
    const numericId = Number(ex.id.slice(3));
    const { error } = await supabase
      .from('acrpt_examinees')
      .update(row)
      .eq('id', numericId);
    if (isMissingIsocColumnError(error)) {
      const { error: fallbackErr } = await supabase
        .from('acrpt_examinees')
        .update(withoutIsocUnit(row))
        .eq('id', numericId);
      if (fallbackErr) {
        console.error('Supabase update examinee error:', fallbackErr);
      }
    } else if (error) {
      console.error('Supabase update examinee error:', error);
    }
    return;
  }

  // Try matching existing row by queue_no + name first
  const { data: existing, error: findErr } = await supabase
    .from('acrpt_examinees')
    .select('id')
    .eq('queue_no', ex.queueNo)
    .eq('first_name', ex.firstName)
    .eq('last_name', ex.lastName)
    .limit(1);

  if (!findErr && existing && existing.length > 0) {
    const dbId = existing[0].id as number;
    const { error } = await supabase.from('acrpt_examinees').update(row).eq('id', dbId);
    if (isMissingIsocColumnError(error)) {
      const { error: fallbackErr } = await supabase
        .from('acrpt_examinees')
        .update(withoutIsocUnit(row))
        .eq('id', dbId);
      if (fallbackErr) {
        console.error('Supabase update matched examinee error:', fallbackErr);
      } else if (onAssignedId) {
        onAssignedId(ex.id, `sb-${dbId}`);
      }
    } else if (error) {
      console.error('Supabase update matched examinee error:', error);
    } else if (onAssignedId) {
      onAssignedId(ex.id, `sb-${dbId}`);
    }
    return;
  }

  // Try insert with returning id; fall back to plain insert if SELECT policy is restricted
  let { data: inserted, error: insertWithSelectErr } = await supabase
    .from('acrpt_examinees')
    .insert([row])
    .select('id')
    .single();

  if (isMissingIsocColumnError(insertWithSelectErr)) {
    const res = await supabase
      .from('acrpt_examinees')
      .insert([withoutIsocUnit(row)])
      .select('id')
      .single();
    inserted = res.data;
    insertWithSelectErr = res.error;
  }

  if (!insertWithSelectErr && inserted?.id) {
    if (onAssignedId) {
      onAssignedId(ex.id, `sb-${inserted.id}`);
    }
    return;
  }

  if (insertWithSelectErr) {
    const { error: plainInsertErr } = await supabase
      .from('acrpt_examinees')
      .insert([withoutIsocUnit(row)]);
    if (plainInsertErr) {
      console.error('Supabase insert examinee error:', plainInsertErr);
    }
  }
}

async function getRemoteMaxQueueNo(): Promise<number> {
  const { data, error } = await supabase
    .from('acrpt_examinees')
    .select('queue_no')
    .order('queue_no', { ascending: false })
    .limit(1);
  if (error || !data || data.length === 0) return 0;
  return Number(data[0].queue_no) || 0;
}

async function insertNewExamineeToSupabase(
  ex: Examinee,
  settings: TestSettings,
  onAssigned: (oldId: string, newId: string, finalQueueNo: number) => void,
  preferOriginalQueue = false
) {
  let assignedQueue: number;
  if (preferOriginalQueue && ex.queueNo > 0) {
    const { data: existingQueue } = await supabase
      .from('acrpt_examinees')
      .select('id')
      .eq('queue_no', ex.queueNo)
      .limit(1);
    if (!existingQueue || existingQueue.length === 0) {
      assignedQueue = ex.queueNo;
    } else {
      const remoteMax = await getRemoteMaxQueueNo();
      assignedQueue = remoteMax + 1;
    }
  } else {
    const remoteMax = await getRemoteMaxQueueNo();
    assignedQueue = Math.max(ex.queueNo, remoteMax + 1);
  }
  const row = {
    ...toSupabaseExamineeRow(ex, settings),
    queue_no: assignedQueue,
  };

  let { data: inserted, error: insertErr } = await supabase
    .from('acrpt_examinees')
    .insert([row])
    .select('id, queue_no')
    .single();

  if (isMissingIsocColumnError(insertErr)) {
    const res = await supabase
      .from('acrpt_examinees')
      .insert([withoutIsocUnit(row)])
      .select('id, queue_no')
      .single();
    inserted = res.data;
    insertErr = res.error;
  }

  if (insertErr || !inserted?.id) {
    if (insertErr) {
      console.error('Supabase insert new examinee error:', insertErr);
    }
    return;
  }

  const insertedId = Number(inserted.id);

  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 120));
    }
    const { data: sameQueueRows, error: checkErr } = await supabase
      .from('acrpt_examinees')
      .select('id, queue_no')
      .eq('queue_no', assignedQueue)
      .order('id', { ascending: true });

    if (checkErr || !sameQueueRows || sameQueueRows.length <= 1) {
      break;
    }

    const winnerId = Number(sameQueueRows[0].id);
    if (winnerId === insertedId) {
      break;
    }

    const myPos = sameQueueRows.findIndex((r) => Number(r.id) === insertedId);
    const offset = myPos > 0 ? myPos : 1;
    const latestMax = await getRemoteMaxQueueNo();
    const nextQueue = Math.max(latestMax + offset, assignedQueue + offset);

    const { error: updateErr } = await supabase
      .from('acrpt_examinees')
      .update({ queue_no: nextQueue })
      .eq('id', insertedId);

    if (updateErr) {
      console.error('Supabase resolve duplicate queue error:', updateErr);
      break;
    }
    assignedQueue = nextQueue;
  }

  onAssigned(ex.id, `sb-${insertedId}`, assignedQueue);
}

async function upsertExamineesToSupabase(
  examinees: Examinee[],
  settings: TestSettings,
  onAssignedId?: (oldId: string, newId: string) => void
) {
  for (const ex of examinees) {
    await syncExamineeToSupabase(ex, settings, onAssignedId);
  }
}

async function deleteExamineeFromSupabase(ex: Examinee) {
  const query = ex.id.startsWith('sb-')
    ? supabase.from('acrpt_examinees').delete().eq('id', Number(ex.id.slice(3)))
    : supabase
        .from('acrpt_examinees')
        .delete()
        .eq('queue_no', ex.queueNo)
        .eq('first_name', ex.firstName)
        .eq('last_name', ex.lastName);
  const { error } = await query;
  if (error) {
    console.error('Supabase delete examinee error:', error);
  }
}

async function upsertSettingsToSupabase(settings: TestSettings) {
  const { error } = await supabase
    .from('acrpt_settings')
    .upsert(
      {
        id: 'default',
        settings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  // Ignore 404/42P01 if acrpt_settings table hasn't been created yet
  if (error && error.code !== 'PGRST205' && error.code !== '42P01') {
    console.error('Supabase upsert settings error:', error);
  }
}

interface SupabaseTrashRow {
  trash_id: string;
  deleted_at: string;
  examinee: Examinee;
}

function isMissingTableError(error: { code?: string } | null): boolean {
  return error?.code === 'PGRST205' || error?.code === '42P01';
}

async function upsertTrashItemsToSupabase(items: TrashedExaminee[]) {
  if (items.length === 0) return;
  const rows = items.map((item) => ({
    trash_id: item.trashId,
    deleted_at: item.deletedAt,
    examinee: item.examinee,
  }));
  const { error } = await supabase
    .from('acrpt_trash')
    .upsert(rows, { onConflict: 'trash_id' });
  if (error && !isMissingTableError(error)) {
    console.error('Supabase upsert trash error:', error);
  }
}

async function deleteTrashItemFromSupabase(trashId: string) {
  const { error } = await supabase
    .from('acrpt_trash')
    .delete()
    .eq('trash_id', trashId);
  if (error && !isMissingTableError(error)) {
    console.error('Supabase delete trash item error:', error);
  }
}

async function clearTrashInSupabase() {
  const { error } = await supabase
    .from('acrpt_trash')
    .delete()
    .neq('trash_id', '__never__');
  if (error && !isMissingTableError(error)) {
    console.error('Supabase clear trash error:', error);
  }
}

export function useAcrptStore() {
  const [state, setState] = useState<AcrptAppState>(() => loadStateFromStorage());
  const stateRef = useRef<AcrptAppState>(state);
  stateRef.current = state;

  const [trash, setTrash] = useState<TrashedExaminee[]>(() => loadTrashFromStorage());
  const trashRef = useRef<TrashedExaminee[]>(trash);
  trashRef.current = trash;

  const isSyncingRef = useRef(false);
  const lastWriteAtRef = useRef(0);
  const lastTrashWriteAtRef = useRef(0);

  const commitTrash = useCallback((next: TrashedExaminee[]) => {
    trashRef.current = next;
    setTrash(next);
    try {
      localStorage.setItem(TRASH_STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.error('Failed to persist trash to localStorage', err);
    }
  }, []);

  const commitState = useCallback((next: AcrptAppState) => {
    stateRef.current = next;
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      console.error('Failed to persist state to localStorage', err);
    }
  }, []);

  const persistState = useCallback(
    (updater: (prev: AcrptAppState) => AcrptAppState) => {
      const next = updater(stateRef.current);
      commitState(next);
      return next;
    },
    [commitState]
  );

  const assignDbId = useCallback(
    (oldId: string, newId: string) => {
      if (oldId === newId) return;
      persistState((curr) => ({
        ...curr,
        examinees: curr.examinees.map((e) => (e.id === oldId ? { ...e, id: newId } : e)),
      }));
    },
    [persistState]
  );

  const syncFromSupabase = useCallback(
    async (force = false) => {
      if (isSyncingRef.current) return;
      if (
        !force &&
        (Date.now() - lastWriteAtRef.current < 1500 ||
          Date.now() - lastTrashWriteAtRef.current < 1500)
      ) {
        return;
      }

      isSyncingRef.current = true;
      try {
        const [examRes, settingsRes, trashRes] = await Promise.all([
          supabase
            .from('acrpt_examinees')
            .select('*')
            .order('queue_no', { ascending: true }),
          supabase
            .from('acrpt_settings')
            .select('settings')
            .eq('id', 'default')
            .maybeSingle(),
          supabase
            .from('acrpt_trash')
            .select('trash_id, deleted_at, examinee')
            .order('deleted_at', { ascending: false }),
        ]);

        const skipStateCommit = !force && Date.now() - lastWriteAtRef.current < 1500;
        const skipTrashCommit = !force && Date.now() - lastTrashWriteAtRef.current < 1500;

        if (!skipStateCommit) {
          const prev = stateRef.current;

          let nextSettings = prev.settings;
          if (!settingsRes.error && settingsRes.data?.settings) {
            const remoteRaw = settingsRes.data.settings as Partial<TestSettings>;
            const normalizedRemoteSettings: TestSettings = {
              ...DEFAULT_SETTINGS,
              ...remoteRaw,
              stationPins: {
                ...DEFAULT_SETTINGS.stationPins,
                ...(remoteRaw.stationPins ?? {}),
              },
            };
            if (JSON.stringify(prev.settings) !== JSON.stringify(normalizedRemoteSettings)) {
              nextSettings = normalizedRemoteSettings;
            }
          }

          let nextExaminees = prev.examinees;
          if (!examRes.error && Array.isArray(examRes.data)) {
            if (examRes.data.length === 0) {
              const hadSyncedRows = prev.examinees.some((e) => e.id.startsWith('sb-'));
              if (hadSyncedRows && prev.examinees.length > 0) {
                nextExaminees = [];
              }
            } else {
              const remoteExaminees = (examRes.data as SupabaseExamineeRow[])
                .map((row) => {
                  const localMatch = prev.examinees.find(
                    (e) =>
                      e.id === `sb-${row.id}` ||
                      (e.queueNo === row.queue_no &&
                        e.firstName === row.first_name &&
                        e.lastName === row.last_name)
                  );
                  return fromSupabaseExamineeRow(row, nextSettings, localMatch);
                })
                .sort((a, b) => a.queueNo - b.queueNo);

              if (JSON.stringify(prev.examinees) !== JSON.stringify(remoteExaminees)) {
                nextExaminees = remoteExaminees;
              }
            }
          }

          if (nextSettings !== prev.settings || nextExaminees !== prev.examinees) {
            commitState({
              examinees: nextExaminees,
              settings: nextSettings,
            });
          }
        }

        if (!skipTrashCommit && !trashRes.error && Array.isArray(trashRes.data)) {
          const remoteTrash: TrashedExaminee[] = (trashRes.data as SupabaseTrashRow[])
            .filter((row) => Boolean(row.trash_id) && Boolean(row.examinee))
            .map((row) => ({
              trashId: row.trash_id,
              deletedAt: row.deleted_at,
              examinee: row.examinee,
            }));

          if (JSON.stringify(trashRef.current) !== JSON.stringify(remoteTrash)) {
            commitTrash(remoteTrash);
          }
        }
      } catch (err) {
        console.error('Failed to sync from Supabase:', err);
      } finally {
        isSyncingRef.current = false;
      }
    },
    [commitState, commitTrash]
  );

  useEffect(() => {
    let active = true;

    const applyHashAndSync = async () => {
      const shared = await decodeStateFromHash(window.location.hash);
      if (shared && active) {
        const normalizedShared: AcrptAppState = {
          examinees: shared.examinees,
          settings: {
            ...DEFAULT_SETTINGS,
            ...shared.settings,
            stationPins: {
              ...DEFAULT_SETTINGS.stationPins,
              ...(shared.settings?.stationPins ?? {}),
            },
          },
        };
        lastWriteAtRef.current = Date.now();
        commitState(normalizedShared);
        try {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch {
          // Ignore SecurityError inside sandboxed iframes
        }
        await upsertSettingsToSupabase(normalizedShared.settings);
        await upsertExamineesToSupabase(
          normalizedShared.examinees,
          normalizedShared.settings,
          assignDbId
        );
        return;
      }
      await syncFromSupabase(true);
    };

    void applyHashAndSync();

    const handleHashChange = () => {
      void applyHashAndSync();
    };
    window.addEventListener('hashchange', handleHashChange);

    const channel = supabase
      .channel('acrpt-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'acrpt_examinees' },
        () => {
          void syncFromSupabase(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'acrpt_settings' },
        () => {
          void syncFromSupabase(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'acrpt_trash' },
        () => {
          void syncFromSupabase(true);
        }
      )
      .subscribe();

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncFromSupabase(false);
      }
    }, 3000);

    const handleFocusOrOnline = () => {
      if (document.visibilityState !== 'hidden') {
        void syncFromSupabase(true);
      }
    };
    window.addEventListener('focus', handleFocusOrOnline);
    window.addEventListener('online', handleFocusOrOnline);
    document.addEventListener('visibilitychange', handleFocusOrOnline);

    return () => {
      active = false;
      window.clearInterval(pollId);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('focus', handleFocusOrOnline);
      window.removeEventListener('online', handleFocusOrOnline);
      document.removeEventListener('visibilitychange', handleFocusOrOnline);
      void supabase.removeChannel(channel);
    };
  }, [assignDbId, commitState, syncFromSupabase]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const updated = JSON.parse(event.newValue) as AcrptAppState;
          if (updated && Array.isArray(updated.examinees) && updated.settings) {
            stateRef.current = updated;
            setState(updated);
          }
        } catch {
          // Ignore malformed storage payload
        }
      } else if (event.key === TRASH_STORAGE_KEY && event.newValue) {
        try {
          const updatedTrash = JSON.parse(event.newValue) as TrashedExaminee[];
          if (Array.isArray(updatedTrash)) {
            trashRef.current = updatedTrash;
            setTrash(updatedTrash);
          }
        } catch {
          // Ignore malformed trash payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const assignDbIdAndQueue = useCallback(
    (oldId: string, newId: string, finalQueueNo: number) => {
      persistState((curr) => ({
        ...curr,
        examinees: curr.examinees
          .map((e) => (e.id === oldId ? { ...e, id: newId, queueNo: finalQueueNo } : e))
          .sort((a, b) => a.queueNo - b.queueNo),
      }));
    },
    [persistState]
  );

  const addExaminee = useCallback(
    (payload: {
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
    }) => {
      const prev = stateRef.current;
      const maxQueue = prev.examinees.reduce((m, e) => Math.max(m, e.queueNo), 0);
      const queueNo = payload.queueNo && payload.queueNo > 0 ? payload.queueNo : maxQueue + 1;
      const newItem: Examinee = {
        id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        queueNo,
        rank: payload.rank.trim(),
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        unit: payload.unit.trim() || '-',
        isocUnit: payload.isocUnit?.trim() || '-',
        gender: payload.gender,
        age: payload.age,
        weightKg: payload.weightKg,
        heightCm: payload.heightCm,
        waistInches: payload.waistInches,
        createdAt: new Date().toISOString(),
        scores: {},
      };

      lastWriteAtRef.current = Date.now();
      commitState({
        ...prev,
        examinees: [...prev.examinees, newItem].sort((a, b) => a.queueNo - b.queueNo),
      });

      void (async () => {
        await insertNewExamineeToSupabase(newItem, prev.settings, (oldId, newId, finalQueueNo) => {
          lastWriteAtRef.current = Date.now();
          assignDbIdAndQueue(oldId, newId, finalQueueNo);
        });
        await syncFromSupabase(true);
      })();
    },
    [assignDbIdAndQueue, commitState, syncFromSupabase]
  );

  const updateExaminee = useCallback(
    (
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
    ) => {
      const prev = stateRef.current;
      let updatedItem: Examinee | null = null;

      const nextList = prev.examinees
        .map((ex) => {
          if (ex.id !== id) return ex;
          const updated = { ...ex, ...patch };
          if (patch.age !== undefined || patch.gender !== undefined) {
            const newScores = { ...updated.scores };
            ([1, 2, 3, 4, 5, 6] as StationId[]).forEach((sid) => {
              const rec = newScores[sid];
              if (rec) {
                newScores[sid] = {
                  ...rec,
                  points: calculateStationPoints(
                    sid,
                    rec.rawValue,
                    updated.gender,
                    updated.age,
                    prev.settings.station5Mode
                  ),
                };
              }
            });
            updated.scores = newScores;
          }
          updatedItem = updated;
          return updated;
        })
        .sort((a, b) => a.queueNo - b.queueNo);

      lastWriteAtRef.current = Date.now();
      commitState({ ...prev, examinees: nextList });

      if (updatedItem) {
        const target = updatedItem;
        void (async () => {
          await syncExamineeToSupabase(target, prev.settings, assignDbId);
          await syncFromSupabase(true);
        })();
      }
    },
    [assignDbId, commitState, syncFromSupabase]
  );

  const deleteExaminee = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const target = prev.examinees.find((ex) => ex.id === id);
      let trashedEntry: TrashedExaminee | null = null;

      if (target) {
        trashedEntry = {
          trashId: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          deletedAt: new Date().toISOString(),
          examinee: target,
        };
        lastTrashWriteAtRef.current = Date.now();
        commitTrash([trashedEntry, ...trashRef.current]);
      }

      lastWriteAtRef.current = Date.now();
      commitState({
        ...prev,
        examinees: prev.examinees.filter((ex) => ex.id !== id),
      });

      if (target) {
        const entryToSave = trashedEntry;
        void (async () => {
          await Promise.all([
            deleteExamineeFromSupabase(target),
            entryToSave ? upsertTrashItemsToSupabase([entryToSave]) : Promise.resolve(),
          ]);
          await syncFromSupabase(true);
        })();
      }
    },
    [commitState, commitTrash, syncFromSupabase]
  );

  const restoreFromTrash = useCallback(
    (trashId: string) => {
      const entry = trashRef.current.find((item) => item.trashId === trashId);
      if (!entry) return;

      lastTrashWriteAtRef.current = Date.now();
      commitTrash(trashRef.current.filter((item) => item.trashId !== trashId));

      const prev = stateRef.current;
      const originalQueue = entry.examinee.queueNo;
      const queueTaken = prev.examinees.some((e) => e.queueNo === originalQueue);
      const maxQueue = prev.examinees.reduce((m, e) => Math.max(m, e.queueNo), 0);
      const restoredQueue = !queueTaken && originalQueue > 0 ? originalQueue : maxQueue + 1;

      const restoredItem: Examinee = {
        ...entry.examinee,
        id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        queueNo: restoredQueue,
      };

      lastWriteAtRef.current = Date.now();
      commitState({
        ...prev,
        examinees: [...prev.examinees, restoredItem].sort((a, b) => a.queueNo - b.queueNo),
      });

      void (async () => {
        await Promise.all([
          deleteTrashItemFromSupabase(trashId),
          insertNewExamineeToSupabase(
            restoredItem,
            prev.settings,
            (oldId, newId, finalQueueNo) => {
              lastWriteAtRef.current = Date.now();
              assignDbIdAndQueue(oldId, newId, finalQueueNo);
            },
            true
          ),
        ]);
        await syncFromSupabase(true);
      })();
    },
    [assignDbIdAndQueue, commitState, commitTrash, syncFromSupabase]
  );

  const restoreAllFromTrash = useCallback(() => {
    const entries = [...trashRef.current];
    if (entries.length === 0) return;

    lastTrashWriteAtRef.current = Date.now();
    commitTrash([]);

    const prev = stateRef.current;
    let runningExaminees = [...prev.examinees];
    const itemsToInsert: Examinee[] = [];

    for (const entry of [...entries].reverse()) {
      const origQ = entry.examinee.queueNo;
      const taken = runningExaminees.some((e) => e.queueNo === origQ);
      const maxQ = runningExaminees.reduce((m, e) => Math.max(m, e.queueNo), 0);
      const nextQ = !taken && origQ > 0 ? origQ : maxQ + 1;
      const restoredItem: Examinee = {
        ...entry.examinee,
        id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        queueNo: nextQ,
      };
      runningExaminees = [...runningExaminees, restoredItem];
      itemsToInsert.push(restoredItem);
    }

    runningExaminees.sort((a, b) => a.queueNo - b.queueNo);
    lastWriteAtRef.current = Date.now();
    commitState({
      ...prev,
      examinees: runningExaminees,
    });

    void (async () => {
      await clearTrashInSupabase();
      for (const item of itemsToInsert) {
        await insertNewExamineeToSupabase(
          item,
          prev.settings,
          (oldId, newId, finalQueueNo) => {
            lastWriteAtRef.current = Date.now();
            assignDbIdAndQueue(oldId, newId, finalQueueNo);
          },
          true
        );
      }
      await syncFromSupabase(true);
    })();
  }, [assignDbIdAndQueue, commitState, commitTrash, syncFromSupabase]);

  const permanentDeleteFromTrash = useCallback(
    (trashId: string) => {
      lastTrashWriteAtRef.current = Date.now();
      commitTrash(trashRef.current.filter((item) => item.trashId !== trashId));
      void (async () => {
        await deleteTrashItemFromSupabase(trashId);
        await syncFromSupabase(true);
      })();
    },
    [commitTrash, syncFromSupabase]
  );

  const emptyTrash = useCallback(() => {
    lastTrashWriteAtRef.current = Date.now();
    commitTrash([]);
    void (async () => {
      await clearTrashInSupabase();
      await syncFromSupabase(true);
    })();
  }, [commitTrash, syncFromSupabase]);

  const resequenceQueues = useCallback(() => {
    const prev = stateRef.current;
    const sortedList = [...prev.examinees]
      .sort((a, b) => a.queueNo - b.queueNo)
      .map((ex, index) => ({ ...ex, queueNo: index + 1 }));

    lastWriteAtRef.current = Date.now();
    commitState({ ...prev, examinees: sortedList });

    void (async () => {
      await upsertExamineesToSupabase(sortedList, prev.settings, assignDbId);
      await syncFromSupabase(true);
    })();
  }, [assignDbId, commitState, syncFromSupabase]);

  const recordStationScore = useCallback(
    (
      examineeId: string,
      stationId: StationId,
      rawValue: number,
      recordedBy: string,
      note?: string
    ) => {
      const prev = stateRef.current;
      let updatedItem: Examinee | null = null;

      const nextExaminees = prev.examinees.map((ex) => {
        if (ex.id !== examineeId) return ex;
        const points = calculateStationPoints(
          stationId,
          rawValue,
          ex.gender,
          ex.age,
          prev.settings.station5Mode
        );
        const nextEx: Examinee = {
          ...ex,
          scores: {
            ...ex.scores,
            [stationId]: {
              rawValue,
              points,
              recordedBy,
              recordedAt: new Date().toISOString(),
              note: note?.trim() || undefined,
            },
          },
        };
        updatedItem = nextEx;
        return nextEx;
      });

      lastWriteAtRef.current = Date.now();
      commitState({ ...prev, examinees: nextExaminees });

      if (updatedItem) {
        const target = updatedItem;
        void (async () => {
          await syncExamineeToSupabase(target, prev.settings, assignDbId);
          await syncFromSupabase(true);
        })();
      }
    },
    [assignDbId, commitState, syncFromSupabase]
  );

  const clearStationScore = useCallback(
    (examineeId: string, stationId: StationId) => {
      const prev = stateRef.current;
      let updatedItem: Examinee | null = null;

      const nextExaminees = prev.examinees.map((ex) => {
        if (ex.id !== examineeId) return ex;
        const nextScores = { ...ex.scores };
        delete nextScores[stationId];
        const nextEx = { ...ex, scores: nextScores };
        updatedItem = nextEx;
        return nextEx;
      });

      lastWriteAtRef.current = Date.now();
      commitState({ ...prev, examinees: nextExaminees });

      if (updatedItem) {
        const target = updatedItem;
        void (async () => {
          await syncExamineeToSupabase(target, prev.settings, assignDbId);
          await syncFromSupabase(true);
        })();
      }
    },
    [assignDbId, commitState, syncFromSupabase]
  );

  const updateSettings = useCallback(
    (patch: Partial<TestSettings>) => {
      const prev = stateRef.current;
      const nextSettings = { ...prev.settings, ...patch };
      let nextExaminees = prev.examinees;
      let recalculatedExaminees: Examinee[] | null = null;

      if (patch.station5Mode && patch.station5Mode !== prev.settings.station5Mode) {
        nextExaminees = prev.examinees.map((ex) => {
          const s5 = ex.scores[5];
          if (!s5) return ex;
          return {
            ...ex,
            scores: {
              ...ex.scores,
              5: {
                ...s5,
                points: calculateStationPoints(
                  5,
                  s5.rawValue,
                  ex.gender,
                  ex.age,
                  nextSettings.station5Mode
                ),
              },
            },
          };
        });
        recalculatedExaminees = nextExaminees;
      }

      lastWriteAtRef.current = Date.now();
      commitState({ examinees: nextExaminees, settings: nextSettings });

      void (async () => {
        await upsertSettingsToSupabase(nextSettings);
        if (recalculatedExaminees) {
          await upsertExamineesToSupabase(recalculatedExaminees, nextSettings, assignDbId);
          await syncFromSupabase(true);
        }
      })();
    },
    [assignDbId, commitState, syncFromSupabase]
  );

  const resetToEmptySession = useCallback(() => {
    const prev = stateRef.current;
    let backedUp: TrashedExaminee[] = [];
    if (prev.examinees.length > 0) {
      const deletedAt = new Date().toISOString();
      backedUp = prev.examinees.map((ex, idx) => ({
        trashId: `tr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        deletedAt,
        examinee: ex,
      }));
      lastTrashWriteAtRef.current = Date.now();
      commitTrash([...backedUp, ...trashRef.current]);
    }
    const settings = prev.settings;
    lastWriteAtRef.current = Date.now();
    persistState((curr) => ({
      ...curr,
      examinees: [],
    }));
    void (async () => {
      if (backedUp.length > 0) {
        await upsertTrashItemsToSupabase(backedUp);
      }
      await upsertSettingsToSupabase(settings);
      const { error } = await supabase.from('acrpt_examinees').delete().neq('queue_no', -1);
      if (error) console.error('Supabase clear examinees error:', error);
      await syncFromSupabase(true);
    })();
  }, [commitTrash, persistState, syncFromSupabase]);

  const loadSampleData = useCallback(() => {
    const seed = createInitialSeedState();
    const currentSettings = stateRef.current.settings;
    lastWriteAtRef.current = Date.now();
    persistState((prev) => ({
      ...prev,
      examinees: seed.examinees,
    }));
    void (async () => {
      await upsertSettingsToSupabase(currentSettings);
      await supabase.from('acrpt_examinees').delete().neq('queue_no', -1);
      await upsertExamineesToSupabase(seed.examinees, currentSettings, assignDbId);
      await syncFromSupabase(true);
    })();
  }, [assignDbId, persistState, syncFromSupabase]);

  const importJsonBackup = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText) as AcrptAppState;
        if (!parsed || !Array.isArray(parsed.examinees) || !parsed.settings) {
          return { ok: false, message: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
        }
        lastWriteAtRef.current = Date.now();
        persistState(() => parsed);
        void (async () => {
          await upsertSettingsToSupabase(parsed.settings);
          await supabase.from('acrpt_examinees').delete().neq('queue_no', -1);
          await upsertExamineesToSupabase(parsed.examinees, parsed.settings, assignDbId);
          await syncFromSupabase(true);
        })();
        return { ok: true, message: `นำเข้าข้อมูลกำลังพล ${parsed.examinees.length} นายเรียบร้อยแล้ว` };
      } catch {
        return { ok: false, message: 'ไม่สามารถอ่านไฟล์ JSON ได้' };
      }
    },
    [assignDbId, persistState, syncFromSupabase]
  );

  const exportCsvReport = useCallback(() => {
    const stations = getStations(state.settings.station5Mode);
    const headers = [
      'ลำดับคิว',
      'ยศ',
      'ชื่อ',
      'สกุล',
      'สังกัด',
      'สังกัดใน กอ.รมน.',
      'เพศ',
      'อายุ',
      'น้ำหนัก (กก.)',
      'ส่วนสูง (ซม.)',
      'BMI',
      'รอบเอว (นิ้ว)',
      ...stations.flatMap((s) => [
        `สถานี ${s.id} ${s.shortName.replace(`สถานี ${s.id} · `, '')} (${s.code}) - ผลดิบ (${s.unitLabel})`,
        `สถานี ${s.id} ${s.shortName.replace(`สถานี ${s.id} · `, '')} (${s.code}) - คะแนน`,
      ]),
      'คะแนนรวม / เต็ม',
      'ร้อยละ (%)',
      'ผลการประเมิน',
    ];

    const rows = [...state.examinees]
      .sort((a, b) => a.queueNo - b.queueNo)
      .map((ex) => {
        const summary = summarizeExaminee(ex, state.settings);
        const bmi =
          ex.weightKg && ex.heightCm
            ? (ex.weightKg / Math.pow(ex.heightCm / 100, 2)).toFixed(1)
            : '-';
        const stationCells = ([1, 2, 3, 4, 5, 6] as StationId[]).flatMap((sid) => {
          if (!isStationRequiredForExaminee(ex, sid)) {
            return ['ไม่ต้องสอบ', 'ไม่ต้องสอบ'];
          }
          const rec = ex.scores[sid];
          if (!rec) return ['-', '-'];
          return [
            formatRawValue(sid, rec.rawValue, state.settings.station5Mode),
            String(rec.points),
          ];
        });
        return [
          String(ex.queueNo),
          ex.rank,
          ex.firstName,
          ex.lastName,
          ex.unit,
          ex.isocUnit || '-',
          ex.gender === 'male' ? 'ชาย' : 'หญิง',
          String(ex.age),
          ex.weightKg !== undefined ? String(ex.weightKg) : '-',
          ex.heightCm !== undefined ? String(ex.heightCm) : '-',
          bmi,
          ex.waistInches !== undefined ? String(ex.waistInches) : '-',
          ...stationCells,
          summary.completedStations > 0 ? `${summary.totalPoints} / ${summary.maxPoints}` : '-',
          summary.completedStations > 0 ? `${summary.percentage}%` : '-',
          summary.statusLabel,
        ];
      });

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
        '\r\n'
      );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ACRPT_Report_${state.settings.testDate || 'export'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [state]);

  const exportExcelReport = useCallback(() => {
    const stations = getStations(state.settings.station5Mode);
    const sorted = [...state.examinees].sort((a, b) => a.queueNo - b.queueNo);

    const stationGroupLabels: Record<StationId, string> = {
      1: 'สถานี 1: งอเข่าครึ่งนั่งยกบาร์น้ำหนัก (MDL)',
      2: 'สถานี 2: ย่อตัวทุ่มน้ำหนักไปด้านหลัง (SPT)',
      3: 'สถานี 3: ดันพื้นละมือกางแขน 2 นาที (HRP)',
      4: 'สถานี 4: วิ่งพร้อมลากและยกสิ่งของ (SDC)',
      5:
        state.settings.station5Mode === 'plank'
          ? 'สถานี 5: ท่ากระดานคว่ำ (PLK)'
          : 'สถานี 5: ท่าโหนยกเข่าแตะศอก (LTK)',
      6: 'สถานี 6: วิ่ง 2 กม. (2KR)',
    };

    const metaRows: (string | number)[][] = [
      [state.settings.sessionTitle],
      [
        `หน่วยรับการทดสอบ: ${state.settings.unitName}`,
        '',
        '',
        `วันที่ทดสอบ: ${state.settings.testDate}`,
        '',
        '',
        `เกณฑ์ผ่าน: รวม ≥ ${state.settings.passingPercent}% และรายสถานี ≥ ${state.settings.minStationScore} คะแนน`,
      ],
      [],
      [
        'ข้อมูลกำลังพล',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ...stations.flatMap((s) => [stationGroupLabels[s.id], '']),
        'สรุปผลการประเมิน',
        '',
        '',
      ],
      [
        'ลำดับคิว',
        'ยศ',
        'ชื่อ',
        'สกุล',
        'สังกัด',
        'สังกัดใน กอ.รมน.',
        'เพศ',
        'อายุ (ปี)',
        'น้ำหนัก (กก.)',
        'ส่วนสูง (ซม.)',
        'BMI',
        'รอบเอว (นิ้ว)',
        ...stations.flatMap((s) => [
          `ผลดิบ (${s.unitLabel})`,
          `คะแนน (${s.code})`,
        ]),
        'คะแนนรวม',
        'ร้อยละ (%)',
        'ผลการประเมิน',
      ],
    ];

    const dataRows = sorted.map((ex) => {
      const summary = summarizeExaminee(ex, state.settings);
      const bmi =
        ex.weightKg && ex.heightCm
          ? Number((ex.weightKg / Math.pow(ex.heightCm / 100, 2)).toFixed(1))
          : '-';
      const stationCells: (string | number)[] = ([1, 2, 3, 4, 5, 6] as StationId[]).flatMap(
        (sid) => {
          if (!isStationRequiredForExaminee(ex, sid)) {
            return ['ไม่ต้องสอบ', 'ไม่ต้องสอบ'];
          }
          const rec = ex.scores[sid];
          if (!rec) return ['-', '-'];
          return [
            formatRawValue(sid, rec.rawValue, state.settings.station5Mode),
            rec.points,
          ];
        }
      );
      return [
        ex.queueNo,
        ex.rank,
        ex.firstName,
        ex.lastName,
        ex.unit,
        ex.isocUnit || '-',
        ex.gender === 'male' ? 'ชาย' : 'หญิง',
        ex.age,
        ex.weightKg ?? '-',
        ex.heightCm ?? '-',
        bmi,
        ex.waistInches ?? '-',
        ...stationCells,
        summary.completedStations > 0 ? `${summary.totalPoints} / ${summary.maxPoints}` : '-',
        summary.completedStations > 0 ? summary.percentage : '-',
        summary.statusLabel,
      ];
    });

    const ws1 = XLSX.utils.aoa_to_sheet([...metaRows, ...dataRows]);
    ws1['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 26 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
      { s: { r: 1, c: 3 }, e: { r: 1, c: 5 } },
      { s: { r: 1, c: 6 }, e: { r: 1, c: 13 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 11 } },
      { s: { r: 3, c: 12 }, e: { r: 3, c: 13 } },
      { s: { r: 3, c: 14 }, e: { r: 3, c: 15 } },
      { s: { r: 3, c: 16 }, e: { r: 3, c: 17 } },
      { s: { r: 3, c: 18 }, e: { r: 3, c: 19 } },
      { s: { r: 3, c: 20 }, e: { r: 3, c: 21 } },
      { s: { r: 3, c: 22 }, e: { r: 3, c: 23 } },
      { s: { r: 3, c: 24 }, e: { r: 3, c: 26 } },
    ];
    ws1['!rows'] = [{ hpt: 22 }, { hpt: 20 }, { hpt: 10 }, { hpt: 24 }, { hpt: 22 }];
    ws1['!cols'] = [
      { wch: 10 },
      { wch: 12 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 20 },
      { wch: 8 },
      { wch: 10 },
      { wch: 13 },
      { wch: 13 },
      { wch: 9 },
      { wch: 13 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
      { wch: 12 },
      { wch: 18 },
    ];

    const completed = sorted.filter((ex) => summarizeExaminee(ex, state.settings).isComplete);
    const passed = completed.filter((ex) => summarizeExaminee(ex, state.settings).passed).length;
    const failed = completed.length - passed;
    const passRate = completed.length > 0 ? Number(((passed / completed.length) * 100).toFixed(1)) : 0;
    const avgPct =
      completed.length > 0
        ? Number(
            (
              completed.reduce((acc, ex) => acc + summarizeExaminee(ex, state.settings).percentage, 0) /
              completed.length
            ).toFixed(1)
          )
        : 0;

    const summaryRows: (string | number)[][] = [
      ['สรุปสถิติผลการทดสอบสมรรถภาพร่างกาย ทบ. (ACRPT)'],
      ['หน่วยรับการทดสอบ', state.settings.unitName],
      ['วันที่ทดสอบ', state.settings.testDate],
      [],
      ['รายการสรุปภาพรวม', 'จำนวน / ค่า'],
      ['กำลังพลทั้งหมดในทะเบียนคิว (นาย)', sorted.length],
      ['ทดสอบครบตามเกณฑ์สถานี (นาย)', completed.length],
      ['ผ่านเกณฑ์ (นาย)', passed],
      ['ไม่ผ่านเกณฑ์ (นาย)', failed],
      ['อัตราผ่านเกณฑ์ (%)', passRate],
      ['คะแนนเฉลี่ยรวม (ร้อยละ %)', avgPct],
      [],
      ['คะแนนเฉลี่ยแยกตามสถานี', 'จำนวนผู้บันทึกผล (นาย)', 'คะแนนเฉลี่ย (เต็ม 100)'],
      ...stations.map((st) => {
        const recs = sorted
          .filter((ex) => isStationRequiredForExaminee(ex, st.id))
          .map((ex) => ex.scores[st.id])
          .filter((rec): rec is NonNullable<typeof rec> => rec !== undefined);
        const avg =
          recs.length > 0
            ? Number((recs.reduce((acc, r) => acc + r.points, 0) / recs.length).toFixed(1))
            : 0;
        return [`สถานี ${st.id}: ${st.code} (${st.shortName.replace(`สถานี ${st.id} · `, '')})`, recs.length, avg];
      }),
    ];

    const ws2 = XLSX.utils.aoa_to_sheet(summaryRows);
    ws2['!cols'] = [{ wch: 42 }, { wch: 24 }, { wch: 24 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, 'ผลทดสอบ ACRPT');
    XLSX.utils.book_append_sheet(wb, ws2, 'สรุปสถิติ');

    const safeDate = state.settings.testDate || 'export';
    XLSX.writeFile(wb, `ACRPT_${state.settings.unitName}_${safeDate}.xlsx`);
  }, [state]);

  const createShareLink = useCallback(async () => {
    return encodeStateToShareUrl(stateRef.current);
  }, []);

  return {
    examinees: state.examinees,
    trash,
    settings: state.settings,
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
  };
}
