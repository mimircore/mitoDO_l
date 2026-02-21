import { useEffect, useState } from "react";
import { getTasks } from "../api/tasks";
import type { Task } from "../types";

const statusLabel: Record<Task["status"], string> = {
    Pending: "In Progress",
    Completed: "Completed",
    Overdue: "Overdue",
};

const borderClass: Record<Task["status"], string> = {
    Pending: "border-l-amber-500",
    Completed: "border-l-green-500",
    Overdue: "border-l-red-800",
};

export default function Planning() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<string>(
        new Date().toISOString().slice(0, 10)
    );
    const [filter, setFilter] = useState<Task["status"] | "All">("All");

    useEffect(() => {
        getTasks()
            .then((r) => setTasks(r.data))
            .finally(() => setLoading(false));
    }, []);

    const today = new Date().toISOString().slice(0, 10);

    const filtered = tasks.filter((t) => {
        const inRange =
            (!t.startDate || t.startDate.slice(0, 10) <= selectedDate) &&
            (!t.deadline || t.deadline.slice(0, 10) >= selectedDate);
        const matchStatus = filter === "All" || t.status === filter;
        return inRange && matchStatus;
    });

    return (
        <div className="max-w-3xl mx-auto space-y-5">
            <h2 className="text-2xl font-bold text-stone-800">Planning</h2>

            <div className="card flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <div>
                    <label className="block text-sm font-medium text-stone-600 mb-1">Date</label>
                    <input
                        id="plan-date"
                        type="date"
                        className="input w-auto"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                    />
                </div>
                <button
                    onClick={() => setSelectedDate(today)}
                    className={`btn-ghost text-sm mt-auto ${selectedDate === today ? "text-accent font-semibold" : ""}`}
                >
                    Today
                </button>
                <div className="flex gap-2 flex-wrap mt-auto">
                    {(["All", "Pending", "Completed", "Overdue"] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => setFilter(s)}
                            className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${filter === s
                                ? "bg-accent text-white border-accent"
                                : "border-card text-stone-500 hover:border-accent"
                                }`}
                        >
                            {s === "All" ? "All" : statusLabel[s]}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <h3 className="text-sm font-medium text-stone-500 mb-3">
                    {selectedDate === today
                        ? "Tasks for today"
                        : `Tasks for ${new Date(selectedDate).toLocaleDateString("en-US")}`}
                    {" "}
                    <span className="text-accent font-bold">({filtered.length})</span>
                </h3>

                {loading ? (
                    <div className="text-center text-accent py-16">Loading...</div>
                ) : filtered.length === 0 ? (
                    <div className="card text-center text-stone-400 py-12">
                        No tasks for this day.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filtered.map((task) => (
                            <div
                                key={task.id}
                                className={`card border-l-4 ${borderClass[task.status]}`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p
                                            className={`font-medium text-stone-800 ${task.status === "Completed" ? "line-through text-stone-400" : ""
                                                }`}
                                        >
                                            {task.title}
                                        </p>
                                        {task.description && (
                                            <p className="text-sm text-stone-500 mt-0.5">{task.description}</p>
                                        )}
                                        <div className="flex gap-4 mt-1 text-xs text-stone-400">
                                            {task.startDate && (
                                                <span>From: {new Date(task.startDate).toLocaleDateString("en-US")}</span>
                                            )}
                                            {task.deadline && (
                                                <span>Due: {new Date(task.deadline).toLocaleDateString("en-US")}</span>
                                            )}
                                        </div>
                                    </div>
                                    <span
                                        className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${task.status === "Pending"
                                            ? "status-pending"
                                            : task.status === "Completed"
                                                ? "status-completed"
                                                : "status-overdue"
                                            }`}
                                    >
                                        {statusLabel[task.status]}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
