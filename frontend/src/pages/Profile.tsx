import { useEffect, useState } from "react";
import { getProfile, changePassword } from "../api/analytics";
import type { UserProfile } from "../types";
import { CardSkeleton } from "../components/Skeleton";
import { getTasks } from "../api/tasks";
import { getNotes } from "../api/notes";
import { getSemesters } from "../api/semesters";
import { getSubjects } from "../api/subjects";
import toast from "react-hot-toast";

export default function Profile() {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
    const [saving, setSaving] = useState(false);
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        getProfile()
            .then((r) => setProfile(r.data))
            .finally(() => setLoading(false));
    }, []);

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setMsg(null);
        if (next !== confirm) {
            setMsg({ text: "Passwords do not match", ok: false });
            return;
        }
        if (next.length < 8) {
            setMsg({ text: "Minimum 8 characters", ok: false });
            return;
        }
        setSaving(true);
        try {
            await changePassword(current, next);
            setMsg({ text: "Password changed successfully", ok: true });
            setCurrent(""); setNext(""); setConfirm("");
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string } } };
            setMsg({ text: e.response?.data?.message || "Error", ok: false });
        } finally {
            setSaving(false);
        }
    };

    const handleExport = async () => {
        setExporting(true);
        try {
            // Fetch all user data
            const [tasks, notes, semesters] = await Promise.all([
                getTasks(),
                getNotes(),
                getSemesters()
            ]);

            const semestersData = await Promise.all(semesters.data.map(async (sem) => {
                const subs = await getSubjects(sem.id);
                return { ...sem, subjects: subs.data };
            }));

            const exportData = {
                profile,
                exportedAt: new Date().toISOString(),
                tasks: tasks.data,
                notes: notes.data,
                studies: semestersData
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `mitoDO_export_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            toast.success("Data exported successfully!");
        } catch (error) {
            console.error("Export failed", error);
            toast.error("Failed to export data");
        } finally {
            setExporting(false);
        }
    };

    if (loading) return (
        <div className="max-w-md mx-auto space-y-6">
            <CardSkeleton />
            <CardSkeleton />
        </div>
    );

    return (
        <div className="max-w-md mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-primary">Profile</h2>

            {/* User info */}
            {profile && (
                <div className="card space-y-3">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center text-white text-2xl font-bold">
                            {profile.username[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="text-lg font-semibold text-primary">{profile.username}</p>
                            <p className="text-xs text-muted">
                                Account created: {new Date(profile.createdAt).toLocaleDateString("en-US")}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Export Data */}
            <div className="card">
                <h3 className="text-base font-semibold text-primary mb-2">Export Data</h3>
                <p className="text-sm text-secondary mb-4">Download a copy of all your tasks, notes, and academic records in JSON format.</p>
                <button 
                    onClick={handleExport} 
                    disabled={exporting}
                    className="w-full py-2.5 px-4 rounded-xl border border-accent text-accent hover:bg-accent hover:text-white transition-colors font-medium flex items-center justify-center gap-2"
                >
                    {exporting ? "Preparing download..." : "⬇️ Download My Data"}
                </button>
            </div>

            {/* Change password */}
            <div className="card">
                <h3 className="text-base font-semibold text-primary mb-4">Change password</h3>

                {msg && (
                    <div
                        className={`text-sm rounded-xl px-4 py-3 mb-4 border ${msg.ok
                            ? "bg-[var(--color-exam-bg-pass)] border-[var(--color-exam-hdr-pass)] text-[var(--color-exam-text-pass)]"
                            : "bg-[var(--color-exam-bg-fail)] border-[var(--color-exam-hdr-fail)] text-[var(--color-exam-text-fail)]"
                            }`}
                    >
                        {msg.text}
                    </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-secondary mb-1">Current password</label>
                        <input
                            id="current-password"
                            type="password"
                            className="input"
                            value={current}
                            onChange={(e) => setCurrent(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-secondary mb-1">New password</label>
                        <input
                            id="new-password"
                            type="password"
                            className="input"
                            value={next}
                            onChange={(e) => setNext(e.target.value)}
                            minLength={8}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-secondary mb-1">Confirm new password</label>
                        <input
                            id="confirm-password"
                            type="password"
                            className="input"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        id="change-password-submit"
                        disabled={saving}
                        className="btn-primary w-full mt-2"
                    >
                        {saving ? "Saving..." : "Change password"}
                    </button>
                </form>
            </div>
        </div>
    );
}
