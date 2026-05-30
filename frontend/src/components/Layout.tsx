import { Outlet, Link, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import { useAuth } from "../hooks/useAuth";
import { PomodoroTimer } from "./PomodoroTimer";

export default function Layout() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="flex min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--text-primary)" }}>
            <Sidebar />
            <div className="flex flex-col flex-1 min-w-0 ml-0 transition-all duration-300">
                {/* Header */}
                <header className="px-6 pt-6 flex justify-between items-center">
                    <Link to="/" className="inline-block transition-transform hover:scale-105 active:scale-95">
                        <h1 className="text-4xl font-bold" style={{ color: "var(--accent)" }}>mitoDO</h1>
                    </Link>
                    <button
                        onClick={handleLogout}
                        className="font-medium px-4 py-2 rounded-xl transition-all duration-200"
                        style={{ color: "var(--text-muted)" }}
                        onMouseEnter={e => { (e.target as HTMLElement).style.color = "#7B2D26"; }}
                        onMouseLeave={e => { (e.target as HTMLElement).style.color = "var(--text-muted)"; }}
                    >
                        Log out
                    </button>
                </header>

                <main className="flex-1 p-6 overflow-y-auto">
                    <Outlet />
                </main>
                <Footer />
            </div>
            <PomodoroTimer />
        </div>
    );
}
