import api from "./axios";
import type { Subject, CreateSubjectDto, UpdateSubjectDto } from "../types";

export const getSubjects = () => api.get<Subject[]>("/subjects");
export const createSubject = (data: CreateSubjectDto) => api.post<Subject>("/subjects", data);
export const updateSubject = (id: number, data: UpdateSubjectDto) => api.put<Subject>(`/subjects/${id}`, data);
export const deleteSubject = (id: number) => api.delete(`/subjects/${id}`);
