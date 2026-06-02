import api from "./axios";
import type { Note } from "../types";

export const getNotes = () => api.get<Note[]>("/notes");

export const createNote = (data: { title: string; content: string; category?: string }) =>
    api.post<Note>("/notes", data);

export const updateNote = (id: number, data: { title: string; content: string; category?: string }) =>
    api.put<Note>(`/notes/${id}`, data);

export const deleteNote = (id: number) => api.delete(`/notes/${id}`);
