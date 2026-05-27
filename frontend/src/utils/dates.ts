/** Format a date string to short locale date */
export function formatDate(iso: string, locale = "ru-RU"): string {
    return new Date(iso).toLocaleDateString(locale);
}

/** Format a date string to short locale datetime */
export function formatDateTime(iso: string, locale = "en-US"): string {
    return new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

/** Today at midnight as datetime-local string (e.g. "2025-05-27T00:00") */
export function todayMidnight(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
}
