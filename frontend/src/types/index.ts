export type TaskStatus = "Pending" | "Completed" | "Overdue";

export interface Task {
    id: number;
    userId: number;
    title: string;
    description?: string;
    startDate?: string;
    deadline?: string;
    status: TaskStatus;
    createdAt: string;
    updatedAt: string;
    completedAt?: string;
    subjectId?: number | null;
}

export interface Note {
    id: number;
    userId: number;
    title: string;
    content: string;
    category: string;
    createdAt: string;
}

export interface UserProfile {
    id: number;
    username: string;
    createdAt: string;
}

export interface AnalyticsSummary {
    pending: number;
    completed: number;
    overdue: number;
    weeklyProgress: { date: string; count: number }[];
    streak: number;
}

export interface AuthResponse {
    token: string;
    message: string;
}

export interface Subject {
    id: number;
    userId: number;
    name: string;
    totalLabs: number;
    labGradesJson: string; // serialized JSON array
    attestation1: number | null;
    attestation2: number | null;
    individualGrade: number | null;
    examGrade: number | null;
    goalGrade: number | null;
    semesterId: number | null;
    createdAt: string;
}

export interface Semester {
    id: number;
    userId: number;
    name: string;
    isArchived: boolean;
    createdAt: string;
}

export interface CreateSubjectDto {
    name: string;
    totalLabs: number;
    semesterId?: number | null;
}

export interface UpdateSubjectDto {
    name?: string;
    totalLabs?: number;
    labGradesJson?: string;
    attestation1?: number | null;
    attestation2?: number | null;
    individualGrade?: number | null;
    examGrade?: number | null;
    semesterId?: number | null;
    goalGrade?: number | null;
}

export interface CreateSemesterDto {
    name: string;
}

export interface UpdateSemesterDto {
    name?: string;
    isArchived?: boolean;
}
