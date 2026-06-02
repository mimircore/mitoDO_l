import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const links = [
    { to: "/", label: "Dashboard", icon: "⊞" },
    { to: "/tasks", label: "Tasks", icon: "✓" },
    { to: "/planning", label: "Planning", icon: "📅" },
    { to: "/notes", label: "Notes", icon: "📝" },
    { to: "/wishlist", label: "Wishlist", icon: "✨" },
    { to: "/studies", label: "Studies", icon: "🎓" },
    { to: "/analytics", label: "Analytics", icon: "📊" },
    { to: "/profile", label: "Profile", icon: "👤" },
];

export default function Sidebar() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="sidebar-wrapper group">
            {/* Hover trigger strip */}
            <div className="trigger-strip" />

            {/* Actual sidebar panel */}
            <aside className="sidebar-panel">
                {/* Logo */}
                <div className="px-5 py-6 border-b border-accent/20">
                    <h1 className="text-xl font-bold text-accent tracking-tight">
                        mitoDO
                    </h1>
                    <p className="text-xs text-secondary mt-0.5">personal tracker</p>
                </div>

                {/* Nav links */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {links.map(({ to, label, icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === "/"}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? "active" : ""}`
                            }
                        >
                            <span className="text-base w-5">{icon}</span>
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* Theme toggle + Logout */}
                <div className="px-3 py-4 border-t space-y-1" style={{ borderColor: "var(--sidebar-border)" }}>
                    <button onClick={toggleTheme} className="theme-toggle">
                        <span>{theme === "light" ? "☕" : "☀️"}</span>
                        <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>
                    </button>
                    <button
                        onClick={handleLogout}
                        className="sidebar-link w-full"
                        style={{ color: "var(--overdue, #7B2D26)" }}
                    >
                        <span className="text-base w-5">⏻</span>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </div>
    );
}
