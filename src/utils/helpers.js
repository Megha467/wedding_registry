// Wedding dates are stored as midnight UTC, so format them in UTC to avoid
// showing the previous day in timezones behind UTC.
export const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// "19:00" -> "7:00 PM" (in the viewer's locale). The time is the venue's wall clock.
export const formatTime = (value) => {
  const match = /^(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return "";
  return new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2]))).toLocaleTimeString(
    undefined,
    { timeZone: "UTC", hour: "numeric", minute: "2-digit" }
  );
};

// "Sunday, February 14, 2027 at 7:00 PM", or just the date when there's no time.
export const formatWhen = ({ date, time } = {}) => {
  const day = formatDate(date);
  const clock = formatTime(time);
  return day && clock ? `${day} at ${clock}` : day;
};

// Time zones for the wedding details form, with the browser's own zone as a fallback.
export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "";

export const timeZoneOptions = () => {
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return zones.length ? zones : [browserTimeZone()].filter(Boolean);
};

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString() : "-";

// ISO date -> "YYYY-MM-DD" for <input type="date">
export const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

export const formatPrice = (price) =>
  price === null || price === undefined || price === ""
    ? "-"
    : Number(price).toLocaleString(undefined, { maximumFractionDigits: 2 });

export const isHttpUrl = (value) => /^https?:\/\/\S+$/i.test(value);

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const weddingUrl = (weddingId) =>
  `${window.location.origin}/wedding/${weddingId}`;

export const inviteUrl = (inviteCode) =>
  `${window.location.origin}/invite/${inviteCode}`;

export const copyToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy approach (e.g. non-secure context).
    }
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
};

// Fields of `values` that differ from `original`, for partial PUT updates.
export const changedFields = (values, original) =>
  Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) => String(value ?? "") !== String(original[key] ?? "")
    )
  );

// Short date like "12 Nov 2026", or "" when empty.
export const formatShortDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "";

// Downloads rows (first row = headers) as a CSV file that Excel opens correctly.
export const downloadCsv = (filename, rows) => {
  const cell = (value) => {
    let text = String(value ?? "");
    // Stop spreadsheet apps from running a cell as a formula.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  // The BOM makes Excel read the file as UTF-8 (names with accents, emoji...).
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// The guest's invite code, remembered per wedding in this browser so the wedding
// page can pre-fill their name. Storage can be unavailable (private mode), so never throw.
const inviteKey = (weddingId) => `invite:${weddingId}`;

export const rememberInvite = (weddingId, inviteCode) => {
  try {
    localStorage.setItem(inviteKey(weddingId), inviteCode);
  } catch {
    // ignore
  }
};

export const rememberedInvite = (weddingId) => {
  try {
    return localStorage.getItem(inviteKey(weddingId));
  } catch {
    return null;
  }
};

export const forgetInvite = (weddingId) => {
  try {
    localStorage.removeItem(inviteKey(weddingId));
  } catch {
    // ignore
  }
};
