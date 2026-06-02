import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { getTasks, createTask, updateTask, deleteTask } from "../api/tasks";
import type { Task } from "../types";
import { todayMidnight } from "../utils/dates";
import { ListSkeleton } from "../components/Skeleton";
import { Sparkles, Download } from "lucide-react";
import { generateTaskDecomposition } from "../api/ai";
import { downloadCalendarExport } from "../utils/calendar";
import { SubtaskList, getTaskColorStyle } from "../components/SubtaskList";

const statusLabel: Record<Task["status"], string> = {
    Pending: "In Progress",
    Completed: "Completed",
    Overdue: "Overdue",
};

const statusClass: Record<Task["status"], string> = {
    Pending: "status-pending",
    Completed: "status-completed",
    Overdue: "status-overdue",
};

const borderClass: Record<Task["status"], string> = {
    Pending: "border-l-amber-500",
    Completed: "border-l-green-500",
    Overdue: "border-l-red-800",
};

type FormState = {
    title: string;
    description: string;
    startDate: string;
    deadline: string;
};

const emptyForm: FormState = { title: "", description: "", startDate: "", deadline: "" };

export default function Tasks() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<Task | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [filter, setFilter] = useState<Task["status"] | "All">("All");
    const [search, setSearch] = useState("");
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
        const r = await getTasks();
        setTasks(r.data);
        setLoading(false);
    };

    useEffect(() => { loadTasks(); }, []);

    const openCreate = () => {
        setEditing(null);
        const m = todayMidnight();
        setForm({ ...emptyForm, startDate: m, deadline: m });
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

    const handleComplete = async (task: Task) => {
        const newStatus = task.status === "Completed" ? "Pending" : "Completed";
        await updateTask(task.id, { status: newStatus });
        loadTasks();
    };

    const handleDelete = async (id: number) => {
        toast(
            (t) => (
                <span className="flex items-center gap-3">
                    Delete this task?
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try { await deleteTask(id); loadTasks(); toast.success("Task deleted"); }
                            catch { toast.error("Failed to delete"); }
                        }}
                        className="bg-red-600 text-white text-xs px-3 py-1 rounded-lg font-semibold hover:bg-red-700"
                    >Delete</button>
                    <button onClick={() => toast.dismiss(t.id)} className="text-xs text-muted hover:text-primary">Cancel</button>
                </span>
            ),
            { duration: 6000, icon: "⚠️" }
        );
    };

    const filtered = tasks.filter((t) => {
        const matchesStatus = filter === "All" || t.status === filter;
        const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                              (t.description?.toLowerCase().includes(search.toLowerCase()) ?? false);
        return matchesStatus && matchesSearch;
    });

    return (
        <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-primary">Tasks</h2>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <input 
                        type="text" 
                        placeholder="Search tasks..." 
                        className="input flex-1 sm:w-64"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <button 
                        onClick={() => {
                            if (!downloadCalendarExport(tasks)) {
                                toast.error("No tasks with deadlines to export!");
                            } else {
                                toast.success("Calendar exported successfully!");
                            }
                        }} 
                        className="p-2 text-muted hover:text-primary hover:bg-subtle rounded-lg transition-colors border border-transparent hover:border-border"
                        title="Export to Calendar (.ics)"
                    >
                        <Download size={20} />
                    </button>
                    <button id="create-task-btn" onClick={openCreate} className="btn-primary whitespace-nowrap">
                        + Add
                    </button>
                </div>
            </div>

            {/* Filter pills */}
            <div className="flex gap-2 flex-wrap">
                {(["All", "Pending", "Completed", "Overdue"] as const).map((s) => (
                    <button
                        key={s}
                        onClick={() => setFilter(s)}
                        className={`text-sm px-4 py-1.5 rounded-full border transition-all duration-200 ${filter === s
                            ? "bg-accent text-white border-accent"
                            : "border-border text-secondary hover:border-accent"
                            }`}
                    >
                        {s === "All" ? "All" : statusLabel[s]}
                    </button>
                ))}
            </div>

            {loading ? (
                <ListSkeleton count={4} />
            ) : filtered.length === 0 ? (
                <div className="card text-center text-muted py-12">
                    No tasks. Click '+ Add' to create your first.
                </div>
            ) : (
                <div className="space-y-3">
                    {filtered.map((task) => (
                        <div
                            key={task.id}
                            className={`card border-l-4 ${borderClass[task.status]} cursor-pointer hover:scale-[1.01] transition-transform duration-200`}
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
                                            className={`font-medium text-primary w-fit hover:underline hover:text-accent transition-colors truncate ${task.status === "Completed" ? "line-through text-muted" : ""
                                                }`}
                                            title="Click to edit task"
                                        >
                                            {task.title}
                                        </p>
                                        <SubtaskList task={task} isExpanded={!!expandedTasks[task.id]} onUpdate={loadTasks} />
                                        {task.deadline && (
                                            <div className="text-xs text-muted mt-1 flex flex-wrap gap-2">
                                                <span>Deadline: {new Date(task.deadline).toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" })}</span>
                                                {task.status === "Completed" && task.completedAt && (
                                                    <span className="text-completed">
                                                        (Closed: {new Date(task.completedAt).toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" })})
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <span
                                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusClass[task.status]}`}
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
                                            const now = new Date();
                                            now.setDate(now.getDate() + 7);
                                            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
                                            const d = new Date(now);
                                            d.setHours(23, 59, 0, 0);
                                            setForm({ ...form, startDate: now.toISOString().slice(0, 16), deadline: d.toISOString().slice(0, 16) });
                                        }}
                                        className="text-xs px-3 py-1.5 rounded-md bg-subtle hover:bg-accent hover:text-white transition-colors border border-border"
                                    >
                                        Next Week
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
