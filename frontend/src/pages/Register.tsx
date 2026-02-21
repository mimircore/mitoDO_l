import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register as registerApi } from "../api/auth";
import { useAuth } from "../hooks/useAuth";

export default function Register() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        if (password !== confirm) {
            setError("Passwords do not match");
            return;
        }
        setLoading(true);
        try {
            const res = await registerApi(username, password);
            login(res.data.token);
            navigate("/");
        } catch (err: unknown) {
            const e = err as { response?: { data?: { message?: string } } };
            setError(e.response?.data?.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-bg flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-accent mb-1">mitoDO</h1>
                    <p className="text-stone-500 text-sm">personal task and productivity tracker</p>
                </div>

                <div className="card">
                    <h2 className="text-xl font-semibold text-stone-800 mb-6">Sign Up</h2>

                    {error && (
                        <div className="bg-red-100 border border-red-300 text-red-700 text-sm rounded-xl px-4 py-3 mb-4">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-stone-600 mb-1">
                                Username
                            </label>
                            <input
                                id="reg-username"
                                type="text"
                                className="input"
                                placeholder="only_latin_and_digits"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                pattern="[a-zA-Z0-9_]{3,50}"
                                title="Only latin letters, digits, and _. 3 to 50 characters."
                                required
                            />
                            <p className="text-xs text-stone-400 mt-1">Latin letters, digits, and _ (3–50 chars)</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-600 mb-1">
                                Password
                            </label>
                            <input
                                id="reg-password"
                                type="password"
                                className="input"
                                placeholder="Minimum 8 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength={8}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-stone-600 mb-1">
                                Confirm password
                            </label>
                            <input
                                id="reg-confirm"
                                type="password"
                                className="input"
                                placeholder="••••••••"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            id="register-submit"
                            disabled={loading}
                            className="btn-primary w-full mt-2"
                        >
                            {loading ? "Creating..." : "Create account"}
                        </button>
                    </form>

                    <p className="text-center text-sm text-stone-500 mt-5">
                        Already have an account?{" "}
                        <Link to="/login" className="text-accent font-medium hover:underline">
                            Log in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
