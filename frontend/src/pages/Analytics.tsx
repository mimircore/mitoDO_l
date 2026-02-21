import { useEffect, useState } from "react";
import { getAnalyticsSummary } from "../api/analytics";
import type { AnalyticsSummary } from "../types";
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
    PieChart, Pie, Cell, Legend,
} from "recharts";

const PIE_COLORS = {
    Pending: "#C68642",
    Completed: "#4CAF50",
    Overdue: "#7B2D26",
};

export default function Analytics() {
    const [data, setData] = useState<AnalyticsSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getAnalyticsSummary()
            .then((r) => setData(r.data))
            .finally(() => setLoading(false));
    }, []);

    if (loading)
        return <div className="text-center text-accent py-16">Loading...</div>;

    if (!data) return null;

    const pieData = [
        { name: "In Progress", value: data.pending, key: "Pending" },
        { name: "Completed", value: data.completed, key: "Completed" },
        { name: "Overdue", value: data.overdue, key: "Overdue" },
    ].filter((d) => d.value > 0);

    const total = data.pending + data.completed + data.overdue;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-stone-800">Analytics</h2>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
                <div className="card text-center">
                    <p className="text-3xl font-bold text-amber-700">{data.pending}</p>
                    <p className="text-xs text-stone-500 mt-1">In Progress</p>
                </div>
                <div className="card text-center">
                    <p className="text-3xl font-bold text-green-600">{data.completed}</p>
                    <p className="text-xs text-stone-500 mt-1">Completed</p>
                </div>
                <div className="card text-center">
                    <p className="text-3xl font-bold text-overdue">{data.overdue}</p>
                    <p className="text-xs text-stone-500 mt-1">Overdue</p>
                </div>
            </div>

            {total === 0 ? (
                <div className="card text-center text-stone-400 py-12">
                    No data yet. Create and complete tasks to see statistics.
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Line chart */}
                    <div className="card">
                        <h3 className="text-base font-semibold text-stone-700 mb-4">
                            Completions by day (30 days)
                        </h3>
                        {data.weeklyProgress.length === 0 ? (
                            <p className="text-stone-400 text-sm text-center py-8">No data</p>
                        ) : (
                            <ResponsiveContainer width="100%" height={220}>
                                <LineChart data={data.weeklyProgress}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E8C9A0" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                                    <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                                    <Tooltip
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

                    {/* Pie chart */}
                    <div className="card">
                        <h3 className="text-base font-semibold text-stone-700 mb-4">
                            Task distribution
                        </h3>
                        {pieData.length === 0 ? (
                            <p className="text-stone-400 text-sm text-center py-8">No data</p>
                        ) : (
                            <ResponsiveContainer width="100%" height={220}>
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="45%"
                                        innerRadius={50}
                                        outerRadius={80}
                                        paddingAngle={3}
                                        dataKey="value"
                                    >
                                        {pieData.map((entry) => (
                                            <Cell
                                                key={entry.key}
                                                fill={PIE_COLORS[entry.key as keyof typeof PIE_COLORS]}
                                            />
                                        ))}
                                    </Pie>
                                    <Legend />
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
