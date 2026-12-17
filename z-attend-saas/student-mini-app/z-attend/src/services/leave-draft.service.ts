const DRAFT_KEY_PREFIX = 'zattend_leave_draft_v1:';
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

export interface LeaveRequestDraft {
  version: 1;
  classId: string;
  leaveDate: string; // YYYY-MM-DD (local date)
  reasonText: string;
  savedAt: number; // epoch ms
}

function getDraftKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}${userId}`;
}

export function loadLeaveDraft(userId?: string | null): LeaveRequestDraft | null {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(getDraftKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LeaveRequestDraft>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== 'number' ||
      typeof parsed.reasonText !== 'string' ||
      typeof parsed.leaveDate !== 'string' ||
      typeof parsed.classId !== 'string'
    ) {
      localStorage.removeItem(getDraftKey(userId));
      return null;
    }
    if (Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      localStorage.removeItem(getDraftKey(userId));
      return null;
    }
    return parsed as LeaveRequestDraft;
  } catch {
    return null;
  }
}

export function saveLeaveDraft(
  userId: string | null | undefined,
  data: { classId: string; leaveDate: string; reasonText: string },
): number | null {
  if (!userId) return null;
  const savedAt = Date.now();
  const payload: LeaveRequestDraft = {
    version: 1,
    classId: data.classId,
    leaveDate: data.leaveDate,
    reasonText: data.reasonText,
    savedAt,
  };
  try {
    localStorage.setItem(getDraftKey(userId), JSON.stringify(payload));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearLeaveDraft(userId?: string | null): void {
  if (!userId) return;
  try {
    localStorage.removeItem(getDraftKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllLeaveDrafts(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DRAFT_KEY_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}
