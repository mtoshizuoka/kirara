// src/hooks/useApproval.js
import { useState, useEffect, useCallback } from "react";
import {
  getAllCasts, getAllStatusByWeek,
  setShiftStatus, addApprovalLog, addNotification,
} from "../lib/pb";

export function useApproval(weekStart) {
  const [castStatuses, setCastStatuses] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [processing,   setProcessing]   = useState(null);

  useEffect(() => {
    if (!weekStart) return;
    setLoading(true);
    Promise.all([getAllCasts(), getAllStatusByWeek(weekStart)])
      .then(([casts, statuses]) => {
        const map = Object.fromEntries(statuses.map(s => [s.castId, s.status]));
        setCastStatuses(
          casts
            .filter(c => c.status !== "retired")
            .map(c => ({ cast: c, status: map[c.id] ?? "unsubmitted" }))
        );
        setLoading(false);
      });
  }, [weekStart]);

  const approve = useCallback(async (adminId, castId) => {
    setProcessing(castId);
    try {
      await setShiftStatus(castId, weekStart, "approved");
      await addApprovalLog(adminId, castId, weekStart, "approved", "");
      await addNotification(castId, "approved", weekStart,
        `${weekStart}週のシフトが承認されました`);
      setCastStatuses(prev =>
        prev.map(cs => cs.cast.id === castId ? { ...cs, status: "approved" } : cs)
      );
    } finally { setProcessing(null); }
  }, [weekStart]);

  const returnShift = useCallback(async (adminId, castId, comment) => {
    if (!comment?.trim()) throw new Error("差戻しコメントを入力してください");
    setProcessing(castId);
    try {
      await setShiftStatus(castId, weekStart, "returned");
      await addApprovalLog(adminId, castId, weekStart, "returned", comment);
      await addNotification(castId, "returned", weekStart,
        `${weekStart}週のシフトが差し戻されました。コメント: ${comment}`);
      setCastStatuses(prev =>
        prev.map(cs => cs.cast.id === castId ? { ...cs, status: "returned" } : cs)
      );
    } finally { setProcessing(null); }
  }, [weekStart]);

  const summary = {
    submitted:   castStatuses.filter(cs => ["submitted","resubmitted"].includes(cs.status)).length,
    approved:    castStatuses.filter(cs => cs.status === "approved").length,
    returned:    castStatuses.filter(cs => cs.status === "returned").length,
    unsubmitted: castStatuses.filter(cs => cs.status === "unsubmitted").length,
    pending:     castStatuses.filter(cs => ["submitted","resubmitted"].includes(cs.status)).length,
  };

  return { castStatuses, loading, processing, approve, returnShift, summary };
}
