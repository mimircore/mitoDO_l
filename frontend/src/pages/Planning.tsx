import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { getTasks, createTask, updateTask, deleteTask } from "../api/tasks";
import type { Task } from "../types";
import { ChevronLeft, ChevronRight, Plus, Sparkles, Download } from "lucide-react";
import { CardSkeleton } from "../components/Skeleton";
import toast from "react-hot-toast";
import { generateTaskDecomposition } from "../api/ai";
import { downloadCalendarExport } from "../utils/calendar";
import { SubtaskList, getTaskColorStyle } from "../components/SubtaskList";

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

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1; // 0 = Monday, 6 = Sunday
}

type FormState = {
    title: string;
    description: string;
    startDate: string;
    deadline: string;
};
const emptyForm: FormState = { title: "", description: "", startDate: "", deadline: "" };

export default function Planning() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    
    const todayStr = new Date().toISOString().slice(0, 10);
    const [selectedDate, setSelectedDate] = useState<string>(todayStr);
    
    // Calendar view state
    const [viewDate, setViewDate] = useState(new Date(todayStr));
    const [filter, setFilter] = useState<Task["status"] | "All">("All");

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<import("../types").Task | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [expandedTasks, setExpandedTasks] = useState<Record<number, boolean>>({});

    const toggleExpand = (id: number) => {
        setExpandedTasks(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const generateSubtasks = async () => {
        if (!form.title) {
            toast.error("Please enter a title first so AI knows what to do!");
            return;
        }
        setIsGeneratingAI(true);
        
        try {
            const subtasks = await generateTaskDecomposition(form.title);
            setForm(prev => ({
                ...prev,
                description: prev.description 
                    ? prev.description + "\n\n" + subtasks 
                    : subtasks
            }));
            toast.success("AI generated subtasks!");
        } catch (error) {
            toast.error("Failed to generate with AI. Check your API key.");
        } finally {
            setIsGeneratingAI(false);
        }
    };

    const loadTasks = async () => {
        getTasks()
            .then((r) => setTasks(r.data))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadTasks();
    }, []);

    const filtered = tasks.filter((t) => {
        const inRange =
            (!t.startDate || t.startDate.slice(0, 10) <= selectedDate) &&
            (!t.deadline || t.deadline.slice(0, 10) >= selectedDate);
        const matchStatus = filter === "All" || t.status === filter;
        return inRange && matchStatus;
    });

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    
    const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
    const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

    const activityMap = useMemo(() => {
        const map: Record<string, number> = {};
        tasks.forEach(t => {
            if (t.startDate && t.deadline) {
                const s = new Date(t.startDate.slice(0, 10));
                const e = new Date(t.deadline.slice(0, 10));
                for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
                    const ds = d.toISOString().slice(0, 10);
                    map[ds] = (map[ds] || 0) + 1;
                }
            } else if (t.deadline) {
                const ds = t.deadline.slice(0, 10);
                map[ds] = (map[ds] || 0) + 1;
            } else if (t.startDate) {
                const ds = t.startDate.slice(0, 10);
                map[ds] = (map[ds] || 0) + 1;
            }
        });
        return map;
    }, [tasks]);

    const openCreate = () => {
        setEditing(null);
        setForm({ ...emptyForm, startDate: `${selectedDate}T09:00`, deadline: `${selectedDate}T23:59` });
        setShowModal(true);
    };

    const openEdit = (task: Task) => {
        setEditing(task);
        setForm({
            title: task.title,
            description: task.description ?? "",
            startDate: task.startDate ? task.startDate.slice(0, 16) : "",
            deadline: task.deadline ? task.deadline.slice(0, 16) : "",
        });
        setShowModal(true);
    };

    const handleSave = async () => {
        const payload = {
            title: form.title,
            description: form.description || undefined,
            startDate: form.startDate || undefined,
            deadline: form.deadline || undefined,
        };
        try {
            if (editing) {
                await updateTask(editing.id, payload);
                toast.success("Task updated");
            } else {
                await createTask(payload);
                toast.success("Task created");
            }
            setShowModal(false);
            loadTasks();
        } catch {
            toast.error("Failed to save task");
        }
    };

    const handleDelete = async (id: number) => {
        if (window.confirm("Delete this task?")) {
            try { await deleteTask(id); loadTasks(); toast.success("Task deleted"); }
            catch { toast.error("Failed to delete"); }
        }
    };

    const handleComplete = async (task: Task) => {
        const newStatus = task.status === "Completed" ? "Pending" : "Completed";
        await updateTask(task.id, { status: newStatus });
        loadTasks();
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 relative pb-20">
            <h2 className="text-2xl font-bold text-primary">Planning</h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Calendar Column */}
                <div className="lg:col-span-1 space-y-4">
                    <div className="card">
                        <div className="flex items-center justify-between mb-4">
                            <button onClick={prevMonth} className="p-1 hover:bg-subtle rounded-md text-muted hover:text-primary transition-colors"><ChevronLeft size={20} /></button>
                            <span className="font-semibold text-primary">
                                {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                            </span>
                            <button onClick={nextMonth} className="p-1 hover:bg-subtle rounded-md text-muted hover:text-primary transition-colors"><ChevronRight size={20} /></button>
                        </div>
                        
                        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-secondary mb-2">
                            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <div key={d}>{d}</div>)}
                        </div>
                        
                        <div className="grid grid-cols-7 gap-1 text-sm">
                            {Array.from({ length: firstDay }).map((_, i) => (
                                <div key={`empty-${i}`} className="p-2" />
                            ))}
                            {Array.from({ length: daysInMonth }).map((_, i) => {
                                const day = i + 1;
                                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                const isSelected = dateStr === selectedDate;
                                const isToday = dateStr === todayStr;
                                const count = activityMap[dateStr] || 0;
                                
                                return (
                                    <button
                                        key={day}
                                        onClick={() => setSelectedDate(dateStr)}
                                        className={`relative p-2 w-full aspect-square rounded-lg flex items-center justify-center transition-all duration-200 
                                            ${isSelected ? 'bg-accent text-white shadow-md font-bold' : 
                                              isToday ? 'bg-[var(--color-bg-subtle)] text-accent font-bold border border-accent/20' : 
                                              'hover:bg-[var(--color-bg-subtle)] text-primary'}`}
                                    >
                                        <span className="z-10">{day}</span>
                                        {count > 0 && !isSelected && (
                                            <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-accent opacity-70"></span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                        
                        <button
                            onClick={() => {
                                setSelectedDate(todayStr);
                                setViewDate(new Date(todayStr));
                            }}
                            className="w-full mt-4 py-2 text-sm text-accent hover:bg-subtle rounded-xl transition-colors font-medium border border-border"
                        >
                            Go to Today
                        </button>
                    </div>
                    
                    <div className="card flex flex-col gap-2">
                        <h3 className="text-sm font-semibold text-primary mb-1">Filters</h3>
                        {(["All", "Pending", "Completed", "Overdue"] as const).map((s) => (
                            <button
                                key={s}
                                onClick={() => setFilter(s)}
                                className={`text-sm px-3 py-2 rounded-xl text-left transition-all duration-200 ${filter === s
                                    ? "bg-accent text-white shadow-sm"
                                    : "hover:bg-[var(--color-bg-subtle)] text-secondary"
                                    }`}
                            >
                                {s === "All" ? "All Tasks" : statusLabel[s]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tasks Column */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-primary flex items-center gap-2">
                            {selectedDate === todayStr
                                ? "Tasks for today"
                                : `Tasks for ${new Date(selectedDate).toLocaleDateString("en-US", { weekday: 'long', month: 'long', day: 'numeric' })}`}
                            <span className="text-sm font-normal text-muted bg-subtle px-2 py-0.5 rounded-full">
                                {filtered.length}
                            </span>
                        </h3>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={() => {
                                    if (!downloadCalendarExport(tasks)) {
                                        toast.error("No tasks with deadlines to export!");
                                    } else {
                                        toast.success("Calendar exported successfully!");
                                    }
                                }} 
                                className="p-1.5 text-muted hover:text-primary hover:bg-subtle rounded-md transition-colors"
                                title="Export all tasks to Calendar (.ics)"
                            >
                                <Download size={18} />
                            </button>
                            <button onClick={openCreate} className="btn-primary py-1.5 px-3 text-sm flex items-center gap-1">
                                <Plus size={16} /> Add Task
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            <CardSkeleton />
                            <CardSkeleton />
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="card text-center text-muted py-12 border-dashed">
                            No tasks scheduled for this day.
                            <p className="text-xs mt-2 opacity-70">Select another date from the calendar or create a new task.</p>
                            <button onClick={openCreate} className="btn-ghost mt-4 mx-auto block">Create Task for {selectedDate}</button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filtered.map((task) => (
                                <div
                                    key={task.id}
                                    className={`card border-l-4 ${borderClass[task.status]} hover:shadow-md transition-shadow cursor-pointer`}
                                    onClick={() => toggleExpand(task.id)}
                                    style={getTaskColorStyle(task)}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                            <button
                                                id={`complete-${task.id}`}
                                                onClick={(e) => { e.stopPropagation(); handleComplete(task); }}
                                                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 transition-all duration-200 ${task.status === "Completed"
                                                    ? "bg-completed border-completed"
                                                    : "border-border hover:border-accent"
                                                    }`}
                                            />
                                            <div className="min-w-0">
                                                <p 
                                                    onClick={(e) => { e.stopPropagation(); openEdit(task); }}
                                                    className={`font-semibold text-primary w-fit hover:underline hover:text-accent transition-colors truncate ${task.status === "Completed" ? "line-through text-muted" : ""}`}
                                                    title="Click to edit task"
                                                >
                                                    {task.title}
                                                </p>
                                                <SubtaskList task={task} isExpanded={!!expandedTasks[task.id]} onUpdate={loadTasks} />
                                                <div className="flex flex-wrap gap-2 mt-2 text-xs text-muted font-medium">
                                                    {task.startDate && (
                                                        <span className="bg-subtle px-2 py-1 rounded-md">From: {new Date(task.startDate).toLocaleDateString("en-US", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                                    )}
                                                    {task.deadline && (
                                                        <span className="bg-subtle px-2 py-1 rounded-md">Due: {new Date(task.deadline).toLocaleDateString("en-US", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <span
                                                className={`text-xs px-2.5 py-1 rounded-full font-bold ${task.status === "Pending"
                                                    ? "status-pending"
                                                    : task.status === "Completed"
                                                        ? "status-completed"
                                                        : "status-overdue"
                                                    }`}
                                            >
                                                {statusLabel[task.status]}
                                            </span>
                                            <button
                                                id={`delete-${task.id}`}
                                                onClick={(e) => { e.stopPropagation(); handleDelete(task.id); }}
                                                className="text-muted hover:text-overdue transition-colors p-1"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            {showModal && createPortal(
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
                    onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
                >
                    <div className="card w-full max-w-xl shadow-2xl">
                        <h3 className="text-lg font-semibold text-primary mb-4">
                            {editing ? "Edit task" : "New task"}
                        </h3>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-secondary mb-1">Title *</label>
                                <input
                                    id="task-title"
                                    className="input"
                                    placeholder="Task title"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                />
                            </div>
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="block text-sm font-medium text-secondary">Description</label>
                                    <button 
                                        type="button" 
                                        onClick={generateSubtasks}
                                        disabled={isGeneratingAI || !form.title}
                                        className="text-xs flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 px-2.5 py-1 rounded-md border border-indigo-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                                        title="Let AI break this task into smaller steps"
                                    >
                                        <Sparkles size={14} className={isGeneratingAI ? "animate-spin" : ""} />
                                        {isGeneratingAI ? "Thinking..." : "AI Split"}
                                    </button>
                                </div>
                                <textarea
                                    id="task-desc"
                                    className={`input resize-none transition-opacity ${isGeneratingAI ? "opacity-50 cursor-wait" : ""}`}
                                    rows={5}
                                    disabled={isGeneratingAI}
                                    placeholder="Description (optional)"
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-secondary mb-2">Quick Date Presets</label>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const now = new Date();
                                            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
                                            const d = new Date(now);
                                            d.setHours(23, 59, 0, 0);
                                            setForm({ ...form, startDate: now.toISOString().slice(0, 16), deadline: d.toISOString().slice(0, 16) });
                                        }}
                                        className="text-xs px-3 py-1.5 rounded-md bg-subtle hover:bg-accent hover:text-white transition-colors border border-border"
                                    >
                                        Today (End of day)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const now = new Date();
                                            now.setDate(now.getDate() + 1);
                                            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
                                            now.setHours(9, 0, 0, 0);
                                            const d = new Date(now);
                                            d.setHours(23, 59, 0, 0);
                                            setForm({ ...form, startDate: now.toISOString().slice(0, 16), deadline: d.toISOString().slice(0, 16) });
                                        }}
                                        className="text-xs px-3 py-1.5 rounded-md bg-subtle hover:bg-accent hover:text-white transition-colors border border-border"
                                    >
                                        Tomorrow
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const d = new Date(selectedDate);
                                            d.setHours(23, 59, 0, 0);
                                            d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
                                            setForm({ ...form, deadline: d.toISOString().slice(0, 16) });
                                        }}
                                        className="text-xs px-3 py-1.5 rounded-md bg-subtle hover:bg-accent hover:text-white transition-colors border border-border"
                                    >
                                        End of Selected Day ({selectedDate})
                                    </button>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-secondary mb-1">Start date</label>
                                    <input
                                        id="task-start"
                                        type="datetime-local"
                                        className="input"
                                        value={form.startDate}
                                        onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-secondary mb-1">Deadline</label>
                                    <input
                                        id="task-deadline"
                                        type="datetime-local"
                                        className="input"
                                        value={form.deadline}
                                        onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-5">
                            <button id="save-task" onClick={handleSave} disabled={!form.title} className="btn-primary flex-1">
                                Save
                            </button>
                            <button onClick={() => setShowModal(false)} className="btn-ghost flex-1">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
