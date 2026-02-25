// ─────────────────────────────────────────────────────────────────
//  src/lib/pb.js  ─  PocketBase クライアント（全API）
//
//  .env に1行追加するだけで動く:
//    REACT_APP_PB_URL=https://your-app.onrender.com
// ─────────────────────────────────────────────────────────────────
import PocketBase from "pocketbase";

export const pb = new PocketBase(
  process.env.REACT_APP_PB_URL || "http://127.0.0.1:8090"
);

// ════════════════════════════════════════════════════════════════
//  認証
// ════════════════════════════════════════════════════════════════

export async function login(email, password) {
  const auth = await pb.collection("users").authWithPassword(email, password);
  return toUser(auth.record);
}

export function logout() {
  pb.authStore.clear();
}

export async function resetPassword(email) {
  await pb.collection("users").requestPasswordReset(email);
}

export function currentUser() {
  if (!pb.authStore.isValid) return null;
  return toUser(pb.authStore.model);
}

export function subscribeAuth(callback) {
  callback(currentUser());
  pb.authStore.onChange(() => callback(currentUser()));
  return () => {};
}

function toUser(r) {
  if (!r) return null;
  return { uid: r.id, email: r.email, name: r.name, role: r.role };
}

// ════════════════════════════════════════════════════════════════
//  シフト
// ════════════════════════════════════════════════════════════════

export async function getShift(castId, weekStart) {
  try {
    const r = await pb.collection("shifts").getFirstListItem(
      `castId="${castId}" && weekStart="${weekStart}"`
    );
    return { ...r, dailyData: safeParse(r.dailyData) };
  } catch { return null; }
}

export async function saveShift(castId, weekStart, dailyData) {
  const [y, m] = weekStart.split("-").map(Number);
  const payload = {
    castId, year: y, month: m, weekStart,
    dailyData: JSON.stringify(dailyData),
  };
  const existing = await getShift(castId, weekStart);
  if (existing?.id) {
    return pb.collection("shifts").update(existing.id, payload);
  }
  return pb.collection("shifts").create(payload);
}

export async function getShiftsByMonth(year, month) {
  const list = await pb.collection("shifts").getFullList({
    filter: `year=${year} && month=${month}`,
  });
  return list.map(s => ({ ...s, dailyData: safeParse(s.dailyData) }));
}

// ════════════════════════════════════════════════════════════════
//  シフトステータス
// ════════════════════════════════════════════════════════════════

export async function getShiftStatus(castId, weekStart) {
  try {
    return await pb.collection("shiftStatus").getFirstListItem(
      `castId="${castId}" && weekStart="${weekStart}"`
    );
  } catch { return { status: "unsubmitted" }; }
}

export async function setShiftStatus(castId, weekStart, status) {
  const existing = await getShiftStatus(castId, weekStart);
  if (existing?.id) {
    return pb.collection("shiftStatus").update(existing.id, { status });
  }
  return pb.collection("shiftStatus").create({ castId, weekStart, status });
}

export async function getAllStatusByWeek(weekStart) {
  return pb.collection("shiftStatus").getFullList({
    filter: `weekStart="${weekStart}"`,
  });
}

// ════════════════════════════════════════════════════════════════
//  月別設定
// ════════════════════════════════════════════════════════════════

const DEFAULT_SETTINGS = {
  openTime: "20:30", closeTime: "02:00",
  closedDays: [0, 1], specialDays: [],
};

export async function getMonthlySettings(year, month) {
  try {
    const r = await pb.collection("monthlySettings").getFirstListItem(
      `year=${year} && month=${month}`
    );
    return {
      ...r,
      closedDays:  safeParse(r.closedDays),
      specialDays: safeParse(r.specialDays),
    };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

export async function saveMonthlySettings(year, month, data) {
  const payload = {
    year, month,
    openTime:    data.openTime,
    closeTime:   data.closeTime,
    closedDays:  JSON.stringify(data.closedDays  ?? [0, 1]),
    specialDays: JSON.stringify(data.specialDays ?? []),
  };
  try {
    const r = await pb.collection("monthlySettings").getFirstListItem(
      `year=${year} && month=${month}`
    );
    return pb.collection("monthlySettings").update(r.id, payload);
  } catch {
    return pb.collection("monthlySettings").create(payload);
  }
}

// ════════════════════════════════════════════════════════════════
//  締切ロック
// ════════════════════════════════════════════════════════════════

export async function getDeadlineLock(weekStart) {
  try {
    const r = await pb.collection("deadlineLocks").getFirstListItem(
      `weekStart="${weekStart}"`
    );
    return !!r.locked;
  } catch { return false; }
}

// ════════════════════════════════════════════════════════════════
//  ログ
// ════════════════════════════════════════════════════════════════

export async function addApprovalLog(adminId, castId, weekStart, action, comment = "") {
  return pb.collection("approvalLogs").create({ adminId, castId, weekStart, action, comment });
}

export async function addSubmissionLog(castId, weekStart, action) {
  return pb.collection("submissionLogs").create({ castId, weekStart, action });
}

// ════════════════════════════════════════════════════════════════
//  通知
// ════════════════════════════════════════════════════════════════

export async function addNotification(userId, type, weekStart, message) {
  return pb.collection("notifications").create({ userId, type, weekStart, message, read: false });
}

export async function getUnreadNotifications(userId) {
  return pb.collection("notifications").getFullList({
    filter: `userId="${userId}" && read=false`,
    sort:   "-created",
  });
}

export async function markNotificationRead(id) {
  return pb.collection("notifications").update(id, { read: true });
}

export function subscribeNotifications(userId, callback) {
  getUnreadNotifications(userId).then(callback);
  pb.collection("notifications").subscribe("*", e => {
    if (e.record?.userId === userId) {
      getUnreadNotifications(userId).then(callback);
    }
  });
  return () => pb.collection("notifications").unsubscribe("*");
}

// ════════════════════════════════════════════════════════════════
//  キャスト
// ════════════════════════════════════════════════════════════════

export async function getAllCasts() {
  return pb.collection("users").getFullList({ filter: `role="cast"` });
}

export async function createCast(name, email) {
  return pb.collection("users").create({
    name, email, role: "cast", status: "unregistered",
    password: "ChangeMe123!", passwordConfirm: "ChangeMe123!",
  });
}

export async function sendVerificationEmail(userId) {
  const user = await pb.collection("users").getOne(userId);
  return pb.collection("users").requestVerification(user.email);
}

// ════════════════════════════════════════════════════════════════
//  ユーティリティ
// ════════════════════════════════════════════════════════════════

function safeParse(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return []; }
  }
  return val ?? [];
}
