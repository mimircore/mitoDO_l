import api from "./axios";
import type { AnalyticsSummary, UserProfile } from "../types";

export const getAnalyticsSummary = () =>
    api.get<AnalyticsSummary>("/analytics/summary");

export const getProfile = () => api.get<UserProfile>("/profile");

export const changePassword = (currentPassword: string, newPassword: string) =>
    api.put("/profile/password", { currentPassword, newPassword });
