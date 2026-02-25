// src/hooks/useShifts.js
import { useState, useEffect, useCallback } from "react";
import {
  getShift, saveShift,
  getShiftStatus, setShiftStatus,
  getDeadlineLock, getMonthlySettings,
  addSubmissionLog, addNotification,
} from "../lib/pb";

// ── 週開始日（日曜）算出 ──────────────────────────────────────────
export function getWeekStart(date = new Date()) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split("T")[0];
}

// ── 週7日分の日付配列 ─────────────────────────────────────────────
export function getWeekDates(weekStart) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}

// ── "HH:MM" → 分数 ───────────────────────────────────────────────
function toMin(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

// ── 15分刻みに丸める ─────────────────────────────────────────────
export function roundTo15(t) {
  const [h, m] = t.split(":").map(Number);
  const r  = Math.round(m / 15) * 15;
  const hh = String(r === 60 ? h + 1 : h).padStart(2, "0");
  const mm = String(r === 60 ? 0 : r).padStart(2, "0");
  return `${hh}:${mm}`;
}

// ── 営業時間内チェック（翌日跨ぎ対応） ──────────────────────────────
export function validateTime(t, open, close) {
  const tv = toMin(t), ov = toMin(open), cv = toMin(close);
  if (cv < ov) return tv >= ov || tv <= cv; // 翌日跨ぎ
  return tv >= ov && tv <= cv;
}

// ─────────────────────────────────────────────────────────────────
export function useShifts(castId, weekStart) {
  const [dailyData, setDailyData] = useState(null);
  const [status,    setStatus]    = useState("unsubmitted");
  const [locked,    setLocked]    = useState(false);
  const [settings,  setSettings]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState(null);

  useEffect(() => {
    if (!castId || !weekStart) return;
    setLoading(true);
    const [y, m] = weekStart.split("-").map(Number);
    Promise.all([
      getShift(castId, weekStart),
      getShiftStatus(castId, weekStart),
      getDeadlineLock(weekStart),
      getMonthlySettings(y, m),
    ]).then(([shift, shiftSt, isLocked, ms]) => {
      setSettings(ms);
      setDailyData(shift?.dailyData ?? buildEmpty(weekStart, ms));
      setStatus(shiftSt.status ?? "unsubmitted");
      setLocked(isLocked || shiftSt.status === "approved");
      setLoading(false);
    }).catch(e => { setError(e.message); setLoading(false); });
  }, [castId, weekStart]);

  function buildEmpty(ws, ms) {
    const closed = ms?.closedDays ?? [0, 1];
    return getWeekDates(ws).map(date => ({
      date:       date.toISOString().split("T")[0],
      dow:        date.getDay(),
      closed:     closed.includes(date.getDay()),
      working:    false,
      start:      ms?.openTime  ?? "20:30",
      end:        ms?.closeTime ?? "02:00",
      earlyLeave: false,
      pickup:     false,
      childcare:  false,
      carCommute: false,
    }));
  }

  const updateDay = useCallback((dateStr, patch) => {
    setDailyData(prev => prev.map(d => d.date === dateStr ? { ...d, ...patch } : d));
  }, []);

  const saveDraft = useCallback(async () => {
    if (locked || !dailyData) return;
    setSaving(true);
    try { await saveShift(castId, weekStart, dailyData); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }, [castId, weekStart, dailyData, locked]);

  const submit = useCallback(async () => {
    if (locked || !dailyData) return;
    setSaving(true);
    try {
      await saveShift(castId, weekStart, dailyData);
      const next = status === "returned" ? "resubmitted" : "submitted";
      await setShiftStatus(castId, weekStart, next);
      await addSubmissionLog(castId, weekStart, next);
      await addNotification(castId, next, weekStart,
        `${weekStart}週のシフトを${next === "resubmitted" ? "再提出" : "提出"}しました`);
      setStatus(next);
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }, [castId, weekStart, dailyData, status, locked]);

  const validateDay = useCallback((day) => {
    if (!settings || !day.working) return { valid: true };
    if (!validateTime(day.start, settings.openTime, settings.closeTime)) {
      return { valid: false, message: `出勤時間が営業時間外です（${settings.openTime}〜${settings.closeTime}）` };
    }
    if (day.earlyLeave && !validateTime(day.end, settings.openTime, settings.closeTime)) {
      return { valid: false, message: "退勤時間が営業時間外です" };
    }
    return { valid: true };
  }, [settings]);

  return { dailyData, status, locked, settings, loading, saving, error,
           updateDay, saveDraft, submit, validateDay };
}
