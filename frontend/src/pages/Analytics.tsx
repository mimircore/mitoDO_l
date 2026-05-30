import { useEffect, useState } from "react";
import { getAnalyticsSummary } from "../api/analytics";
import { getSemesters } from "../api/semesters";
import { getSubjects } from "../api/subjects";
import { semesterFinalAvg } from "../utils/grades";
import type { AnalyticsSummary } from "../types";
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
    PieChart, Pie, Cell, Legend, BarChart, Bar
} from "recharts";
import { CardSkeleton } from "../components/Skeleton";

const PIE_COLORS = {
    Pending: "#C68642",
    Completed: "#4CAF50",
    Overdue: "#7B2D26",
};

export default function Analytics() {
    const [data, setData] = useState<AnalyticsSummary | null>(null);
    const [academicData, setAcademicData] = useState<{name: string, avg: number}[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [summaryRes, semRes] = await Promise.all([
                    getAnalyticsSummary(),
                    getSemesters()
                ]);
                setData(summaryRes.data);

                // Fetch academic data
                // Fetch academic data
                const fullSems = await Promise.all(
                    semRes.data.map(async (s) => {
                        const subs = await getSubjects(s.id);
                        return { ...s, subjects: subs.data };
                    })
                );
                
                // Sort by creation date or ID assuming ID is chronological
                fullSems.sort((a, b) => a.id - b.id);
                
                const acData = fullSems.map(s => ({
                    name: s.name,
                    avg: semesterFinalAvg(s.subjects)
                })).filter(s => s.avg !== null) as {name: string, avg: number}[];

                setAcademicData(acData);
            } catch (e) {
                console.error("Failed to load analytics", e);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    if (loading)
        return (
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="grid grid-cols-3 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
            </div>
        );

    if (!data) return null;

    const pieData = [
        { name: "In Progress", value: data.pending, key: "Pending" },
        { name: "Completed", value: data.completed, key: "Completed" },
        { name: "Overdue", value: data.overdue, key: "Overdue" },
    ].filter((d) => d.value > 0);

    // Removed unused total

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-primary">Analytics</h2>

            {/* Tasks Summary */}
            <div className="grid grid-cols-3 gap-4">
                <div className="card text-center">
                    <p className="text-3xl font-bold text-amber-700">{data.pending}</p>
                    <p className="text-xs text-secondary mt-1">In Progress</p>
                </div>
                <div className="card text-center">
                    <p className="text-3xl font-bold text-green-600">{data.completed}</p>
                    <p className="text-xs text-secondary mt-1">Completed</p>
                </div>
                <div className="card text-center">
                    <p className="text-3xl font-bold text-overdue">{data.overdue}</p>
                    <p className="text-xs text-secondary mt-1">Overdue</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Academic Progress */}
                <div className="card lg:col-span-2">
                    <h3 className="text-base font-semibold text-primary mb-4">
                        Academic Progress (Average Grade)
                    </h3>
                    {academicData.length === 0 ? (
                        <p className="text-muted text-sm text-center py-8">No graded semesters yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={academicData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                                <XAxis dataKey="name" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 10]} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    cursor={{ fill: 'var(--color-accent)', opacity: 0.1 }}
                                    contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem' }}
                                    labelStyle={{ color: 'var(--color-primary)', fontWeight: 'bold', marginBottom: '0.25rem' }}
                                    itemStyle={{ color: 'var(--color-primary)' }}
                                    formatter={(val: number | undefined) => [val?.toFixed(2) ?? "0", "Average"]}
                                />
                                <Bar dataKey="avg" fill="var(--color-accent)" radius={[4, 4, 0, 0]} maxBarSize={60} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* Line chart */}
                <div className="card">
                    <h3 className="text-base font-semibold text-primary mb-4">
                        Completions by day (30 days)
                    </h3>
                    {data.weeklyProgress.length === 0 ? (
                        <p className="text-muted text-sm text-center py-8">No data</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={data.weeklyProgress} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                                <XAxis dataKey="date" tick={{ fill: 'var(--color-muted)', fontSize: 10 }} tickFormatter={(v) => v.slice(5)} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: 'var(--color-muted)', fontSize: 10 }} allowDecimals={false} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem' }}
                                    labelStyle={{ color: 'var(--color-primary)', fontWeight: 'bold', marginBottom: '0.25rem' }}
                                    itemStyle={{ color: 'var(--color-primary)' }}
                                    formatter={(v: number | undefined) => [v ?? 0, "Completed"]}
                                    labelFormatter={(l: any) => `Date: ${l}`}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    stroke="var(--color-accent)"
                                    strokeWidth={3}
                                    dot={{ fill: "var(--color-accent)", r: 4, strokeWidth: 0 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* Pie chart */}
                <div className="card">
                    <h3 className="text-base font-semibold text-primary mb-4">
                        Task distribution
                    </h3>
                    {pieData.length === 0 ? (
                        <p className="text-muted text-sm text-center py-8">No data</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="45%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={3}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {pieData.map((entry) => (
                                        <Cell
                                            key={entry.key}
                                            fill={PIE_COLORS[entry.key as keyof typeof PIE_COLORS]}
                                        />
                                    ))}
                                </Pie>
                                <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--color-secondary)' }} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem' }}
                                    labelStyle={{ color: 'var(--color-primary)', fontWeight: 'bold', marginBottom: '0.25rem' }}
                                    itemStyle={{ color: 'var(--color-primary)' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
}
