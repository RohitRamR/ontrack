"use client";

import { useSyncExternalStore } from "react";
import type { ProductId } from "./content";

/**
 * Everything is kept in this browser's localStorage only. No account, no server, no names,
 * no phone numbers, no photos: nothing leaves the device.
 */
/** doses = taken today; skipped = missed doses the user chose to skip (so "up next" moves on). */
export type CheckIn = { doses: number; symptoms: string[]; note?: string; skipped?: number };
/** reviewDate = the day the user committed to judge the treatment (set from the "Thinking of stopping?" check). */
export type State = { product: ProductId | null; startDate: string | null; checkins: Record<string, CheckIn>; reviewDate?: string | null; brandProduct?: string | null };

const KEY = "ontrack:v1";
const EMPTY: State = { product: null, startDate: null, checkins: {} };

let cachedRaw: string | null | undefined;
let cached: State = EMPTY;
const listeners = new Set<() => void>();

function read(): State {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw ? { ...EMPTY, ...(JSON.parse(raw) as State) } : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function write(next: State) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns null while rendering on the server / before the browser state is read. */
export function useAppState(): State | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export const actions = {
  setup(product: ProductId, startDate: string, brandProduct: string | null = null) {
    write({ ...read(), product, startDate, brandProduct });
  },
  saveCheckIn(date: string, c: CheckIn) {
    const s = read();
    write({ ...s, checkins: { ...s.checkins, [date]: c } });
  },
  setReview(date: string | null) {
    write({ ...read(), reviewDate: date });
  },
  reset() {
    localStorage.removeItem(KEY);
    listeners.forEach((l) => l());
  },
  exportJson(): string {
    return JSON.stringify(read(), null, 2);
  },
};

// ---- dates (local time, YYYY-MM-DD) ----
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => toKey(new Date());
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
