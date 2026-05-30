import api from "./axios";
import type { Task } from "../types";

export const getTasks = () => api.get<Task[]>("/tasks");

export const createTask = (data: {
    title: string;
    description?: string;
    startDate?: string;
    deadline?: string;
    subjectId?: number | null;
}) => api.post<Task>("/tasks", data);

export const updateTask = (
    id: number,
    data: {
        title?: string;
        description?: string;
        startDate?: string;
        deadline?: string;
        status?: Task["status"];
        subjectId?: number | null;
        clearSubject?: boolean;
    }
) => api.put<Task>(`/tasks/${id}`, data);

export const deleteTask = (id: number) => api.delete(`/tasks/${id}`);
