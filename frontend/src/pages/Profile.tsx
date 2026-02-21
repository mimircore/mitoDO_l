import { useEffect, useState } from "react";
import { getProfile, changePassword } from "../api/analytics";
import type { UserProfile } from "../types";

export default function Profile() {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
    const [saving, setSaving] = useState(false);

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

    if (loading) return <div className="text-center text-accent py-16">Loading...</div>;

    return (
        <div className="max-w-md mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-stone-800">Profile</h2>

            {/* User info */}
            {profile && (
                <div className="card space-y-3">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center text-white text-2xl font-bold">
                            {profile.username[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="text-lg font-semibold text-stone-800">{profile.username}</p>
                            <p className="text-xs text-stone-400">
                                Account created: {new Date(profile.createdAt).toLocaleDateString("en-US")}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Change password */}
            <div className="card">
                <h3 className="text-base font-semibold text-stone-700 mb-4">Change password</h3>

                {msg && (
                    <div
                        className={`text-sm rounded-xl px-4 py-3 mb-4 border ${msg.ok
                            ? "bg-green-100 border-green-300 text-green-700"
                            : "bg-red-100 border-red-300 text-red-700"
                            }`}
                    >
                        {msg.text}
                    </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-stone-600 mb-1">Current password</label>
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
                        <label className="block text-sm font-medium text-stone-600 mb-1">New password</label>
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
                        <label className="block text-sm font-medium text-stone-600 mb-1">Confirm new password</label>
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
