import type { Subject } from "../types";

/** Calculates the current (pre-exam) average for a subject */
export function calcCurrent(subject: Subject): number {
    const labs = JSON.parse(subject.labGradesJson) as (number | null)[];
    const filled = labs.filter((g) => g !== null) as number[];
    const parts: number[] = [];
    if (filled.length > 0) parts.push(filled.reduce((a, b) => a + b, 0) / filled.length);
    if (subject.attestation1 !== null) parts.push(subject.attestation1);
    if (subject.attestation2 !== null) parts.push(subject.attestation2);
    if (subject.individualGrade !== null) parts.push(subject.individualGrade);
    if (parts.length === 0) return 0;
    return parts.reduce((a, b) => a + b, 0) / parts.length;
}

/** Calculates the final grade (60% current + 40% exam). Returns null if not yet computable. */
export function calcFinal(subject: Subject): number | null {
    const cur = calcCurrent(subject);
    if (cur <= 5 || subject.examGrade === null) return null;
    return 0.6 * cur + 0.4 * subject.examGrade;
}

/** Arithmetic mean of final grades across a list of subjects (null if none are complete) */
export function semesterFinalAvg(subjects: Subject[]): number | null {
    const finals = subjects.map(calcFinal).filter((f) => f !== null) as number[];
    if (finals.length === 0) return null;
    return finals.reduce((a, b) => a + b, 0) / finals.length;
}

/** Whether a subject is admitted to the exam */
export function isAdmitted(subject: Subject): boolean {
    return calcCurrent(subject) > 5;
}
