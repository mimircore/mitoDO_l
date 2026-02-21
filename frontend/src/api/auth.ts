import api from "./axios";
import type { AuthResponse } from "../types";

export const register = (username: string, password: string) =>
    api.post<AuthResponse>("/auth/register", { username, password });

export const login = (username: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { username, password });
