import api from "./axios";
import type { Semester, CreateSemesterDto, UpdateSemesterDto } from "../types";

export const getSemesters = () => api.get<Semester[]>("/semesters");
export const createSemester = (data: CreateSemesterDto) => api.post<Semester>("/semesters", data);
export const updateSemester = (id: number, data: UpdateSemesterDto) => api.put<Semester>(`/semesters/${id}`, data);
export const deleteSemester = (id: number) => api.delete(`/semesters/${id}`);
