import { supabase } from '../supabase';
import { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { calculateStationPoints, formatRawValue, getStations, summarizeExaminee } from '../data/acrptScoring';
import { createInitialSeedState, DEFAULT_SETTINGS } from '../data/seedData';
import { AcrptAppState, Examinee, Gender, StationId, TestSettings } from '../types/acrpt';

const STORAGE_KEY = 'rta_acrpt_system_state_v1';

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

export function useAcrptStore() {
  const [state, setState] = useState<AcrptAppState>(() => loadStateFromStorage());

  const persistState = useCallback((updater: (prev: AcrptAppState) => AcrptAppState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (err) {
        console.error('Failed to persist state to localStorage', err);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const updated = JSON.parse(event.newValue) as AcrptAppState;
          if (updated && Array.isArray(updated.examinees) && updated.settings) {
            setState(updated);
          }
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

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
      persistState((prev) => {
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
        const sorted = [...prev.examinees, newItem].sort((a, b) => a.queueNo - b.queueNo);
        supabase
  .from('acrpt_examinees')
  .insert([
    {
      queue_no: queueNo,
      rank: payload.rank.trim(),
      first_name: payload.firstName.trim(),
      last_name: payload.lastName.trim(),
      unit: payload.unit.trim() || '-',
      gender: payload.gender,
      age: payload.age,
      weight_kg: payload.weightKg ?? null,
      height_cm: payload.heightCm ?? null,
      waist_inches: payload.waistInches ?? null,
      total_score: 0,
      result: 'รอทดสอบ'
    }
  ])
  .then(({ error }) => {
    if (error) {
      console.error('Supabase insert error:', error);
    }
  });
        return { ...prev, examinees: sorted };
      });
    },
    [persistState]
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
      persistState((prev) => {
        const nextList = prev.examinees.map((ex) => {
          if (ex.id !== id) return ex;
          const updated = { ...ex, ...patch };
          // Recalculate station points if age or gender changed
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
          return updated;
        });
        nextList.sort((a, b) => a.queueNo - b.queueNo);
        return { ...prev, examinees: nextList };
      });
    },
    [persistState]
  );

  const deleteExaminee = useCallback(
    (id: string) => {
      persistState((prev) => ({
        ...prev,
        examinees: prev.examinees.filter((ex) => ex.id !== id),
      }));
    },
    [persistState]
  );

  const resequenceQueues = useCallback(() => {
    persistState((prev) => {
      const sorted = [...prev.examinees]
        .sort((a, b) => a.queueNo - b.queueNo)
        .map((ex, index) => ({ ...ex, queueNo: index + 1 }));
      return { ...prev, examinees: sorted };
    });
  }, [persistState]);

  const recordStationScore = useCallback(
    (
      examineeId: string,
      stationId: StationId,
      rawValue: number,
      recordedBy: string,
      note?: string
    ) => {
      persistState((prev) => {
        const examinees = prev.examinees.map((ex) => {
          if (ex.id !== examineeId) return ex;
          const points = calculateStationPoints(
            stationId,
            rawValue,
            ex.gender,
            ex.age,
            prev.settings.station5Mode
          );
          return {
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
        });
        return { ...prev, examinees };
      });
    },
    [persistState]
  );

  const clearStationScore = useCallback(
    (examineeId: string, stationId: StationId) => {
      persistState((prev) => ({
        ...prev,
        examinees: prev.examinees.map((ex) => {
          if (ex.id !== examineeId) return ex;
          const nextScores = { ...ex.scores };
          delete nextScores[stationId];
          return { ...ex, scores: nextScores };
        }),
      }));
    },
    [persistState]
  );

  const updateSettings = useCallback(
    (patch: Partial<TestSettings>) => {
      persistState((prev) => {
        const nextSettings = { ...prev.settings, ...patch };
        let nextExaminees = prev.examinees;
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
        }
        return { examinees: nextExaminees, settings: nextSettings };
      });
    },
    [persistState]
  );

  const resetToEmptySession = useCallback(() => {
    persistState((prev) => ({
      ...prev,
      examinees: [],
    }));
  }, [persistState]);

  const loadSampleData = useCallback(() => {
    const seed = createInitialSeedState();
    persistState((prev) => ({
      ...prev,
      examinees: seed.examinees,
    }));
  }, [persistState]);

  const importJsonBackup = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText) as AcrptAppState;
        if (!parsed || !Array.isArray(parsed.examinees) || !parsed.settings) {
          return { ok: false, message: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
        }
        persistState(() => parsed);
        return { ok: true, message: `นำเข้าข้อมูลกำลังพล ${parsed.examinees.length} นายเรียบร้อยแล้ว` };
      } catch {
        return { ok: false, message: 'ไม่สามารถอ่านไฟล์ JSON ได้' };
      }
    },
    [persistState]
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
      'คะแนนรวม (600)',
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
          summary.completedStations > 0 ? String(summary.totalPoints) : '-',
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

    // Sheet 1: Individual Results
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
        'คะแนนรวม (600)',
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
        summary.completedStations > 0 ? summary.totalPoints : '-',
        summary.completedStations > 0 ? summary.percentage : '-',
        summary.statusLabel,
      ];
    });

    const ws1 = XLSX.utils.aoa_to_sheet([...metaRows, ...dataRows]);
    ws1['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 26 } }, // Title row
      { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } }, // Unit name
      { s: { r: 1, c: 3 }, e: { r: 1, c: 5 } }, // Test date
      { s: { r: 1, c: 6 }, e: { r: 1, c: 13 } }, // Passing criteria
      { s: { r: 3, c: 0 }, e: { r: 3, c: 11 } }, // ข้อมูลกำลังพล
      { s: { r: 3, c: 12 }, e: { r: 3, c: 13 } }, // Station 1
      { s: { r: 3, c: 14 }, e: { r: 3, c: 15 } }, // Station 2
      { s: { r: 3, c: 16 }, e: { r: 3, c: 17 } }, // Station 3
      { s: { r: 3, c: 18 }, e: { r: 3, c: 19 } }, // Station 4
      { s: { r: 3, c: 20 }, e: { r: 3, c: 21 } }, // Station 5
      { s: { r: 3, c: 22 }, e: { r: 3, c: 23 } }, // Station 6
      { s: { r: 3, c: 24 }, e: { r: 3, c: 26 } }, // สรุปผลการประเมิน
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

    // Sheet 2: Cohort & Station Summary
    const completed = sorted.filter((ex) => summarizeExaminee(ex, state.settings).isComplete);
    const passed = completed.filter((ex) => summarizeExaminee(ex, state.settings).passed).length;
    const failed = completed.length - passed;
    const passRate = completed.length > 0 ? Number(((passed / completed.length) * 100).toFixed(1)) : 0;
    const avgTotal =
      completed.length > 0
        ? Math.round(
            completed.reduce((acc, ex) => acc + summarizeExaminee(ex, state.settings).totalPoints, 0) /
              completed.length
          )
        : 0;

    const summaryRows: (string | number)[][] = [
      ['สรุปสถิติผลการทดสอบสมรรถภาพร่างกาย ทบ. (ACRPT)'],
      ['หน่วยรับการทดสอบ', state.settings.unitName],
      ['วันที่ทดสอบ', state.settings.testDate],
      [],
      ['รายการสรุปภาพรวม', 'จำนวน / ค่า'],
      ['กำลังพลทั้งหมดในทะเบียนคิว (นาย)', sorted.length],
      ['ทดสอบครบ 6 สถานี (นาย)', completed.length],
      ['ผ่านเกณฑ์ (นาย)', passed],
      ['ไม่ผ่านเกณฑ์ (นาย)', failed],
      ['อัตราผ่านเกณฑ์ (%)', passRate],
      ['คะแนนเฉลี่ยรวม (เต็ม 600)', avgTotal],
      [],
      ['คะแนนเฉลี่ยแยกตามสถานี', 'จำนวนผู้บันทึกผล (นาย)', 'คะแนนเฉลี่ย (เต็ม 100)'],
      ...stations.map((st) => {
        const recs = sorted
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

  return {
    examinees: state.examinees,
    settings: state.settings,
    addExaminee,
    updateExaminee,
    deleteExaminee,
    resequenceQueues,
    recordStationScore,
    clearStationScore,
    updateSettings,
    resetToEmptySession,
    loadSampleData,
    importJsonBackup,
    exportCsvReport,
    exportExcelReport,
  };
}
