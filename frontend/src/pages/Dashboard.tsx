import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAnalyticsSummary } from "../api/analytics";
import type { AnalyticsSummary } from "../types";
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

export default function Dashboard() {
    const [data, setData] = useState<AnalyticsSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getAnalyticsSummary()
            .then((r) => setData(r.data))
            .finally(() => setLoading(false));
    }, []);

    if (loading)
        return (
            <div className="flex items-center justify-center h-64 text-accent text-lg">
                Loading...
            </div>
        );

    if (!data) return null;

    const total = data.pending + data.completed + data.overdue;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-primary">Dashboard</h2>
                    {data.streak > 0 && (
                        <p className="text-sm text-secondary mt-0.5 flex items-center gap-1.5">
                            <span className="text-lg">🔥</span>
                            <span className="font-semibold text-primary">{data.streak}</span>
                            <span>day{data.streak !== 1 ? "s" : ""} streak</span>
                        </p>
                    )}
                </div>
                <Link to="/tasks" className="btn-primary text-sm py-2 px-4">
                    + New Task
                </Link>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard label="Total tasks" value={total} color="text-primary" />
                <StatCard label="In Progress" value={data.pending} color="text-amber-700" dot="bg-pending" />
                <StatCard label="Completed" value={data.completed} color="text-green-700" dot="bg-completed" />
                <StatCard label="Overdue" value={data.overdue} color="text-overdue" dot="bg-overdue" />
            </div>

            {/* Chart */}
            <div className="card">
                <h3 className="text-base font-semibold text-primary mb-4">
                    Progress (last 30 days)
                </h3>
                {data.weeklyProgress.length === 0 ? (
                    <p className="text-muted text-sm text-center py-8">
                        No data to display. Complete some tasks!
                    </p>
                ) : (
                    <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={data.weeklyProgress}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E8C9A0" />
                            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem' }}
                                labelStyle={{ color: 'var(--color-primary)', fontWeight: 'bold', marginBottom: '0.25rem' }}
                                itemStyle={{ color: 'var(--color-primary)' }}
                                formatter={(v: number | undefined) => [v ?? 0, "Completed"]}
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                labelFormatter={(l: any) => `Date: ${l}`}
                            />
                            <Line
                                type="monotone"
                                dataKey="count"
                                stroke="#C68642"
                                strokeWidth={2.5}
                                dot={{ fill: "#C68642", r: 4 }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>

            {/* Quick links */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <QuickLink to="/tasks" icon="✓" label="Tasks" desc="Manage your tasks" />
                <QuickLink to="/notes" icon="📝" label="Notes" desc="Private notes" />
                <QuickLink to="/wishlist" icon="✨" label="Wishlist" desc="Moodboard & dreams" />
                <QuickLink to="/studies" icon="🎓" label="Studies" desc="Grades and scores" />
                <QuickLink to="/analytics" icon="📊" label="Analytics" desc="Progress charts" />
            </div>
        </div>
    );
}

function StatCard({
    label,
    value,
    color,
    dot,
}: {
    label: string;
    value: number;
    color: string;
    dot?: string;
}) {
    return (
        <div className="card flex flex-col gap-1">
            <div className="flex items-center gap-2">
                {dot && <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />}
                <span className="text-xs text-secondary">{label}</span>
            </div>
            <span className={`text-3xl font-bold ${color}`}>{value}</span>
        </div>
    );
}

function QuickLink({
    to,
    icon,
    label,
    desc,
}: {
    to: string;
    icon: string;
    label: string;
    desc: string;
}) {
    return (
        <Link
            to={to}
            className="card hover:scale-[1.02] transition-transform duration-200 cursor-pointer block"
        >
            <div className="flex items-center gap-3">
                <span className="text-2xl">{icon}</span>
                <div>
                    <p className="font-semibold text-primary">{label}</p>
                    <p className="text-xs text-muted">{desc}</p>
                </div>
            </div>
        </Link>
    );
}
