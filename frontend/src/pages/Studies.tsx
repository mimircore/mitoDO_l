import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import type { Subject, Semester, Task } from "../types";
import { getSubjects, createSubject, updateSubject, deleteSubject } from "../api/subjects";
import { getSemesters, createSemester, updateSemester, deleteSemester } from "../api/semesters";
import { getTasks, createTask, updateTask } from "../api/tasks";
import { calcCurrent, calcFinal, semesterFinalAvg, isAdmitted } from "../utils/grades";
import { CardSkeleton } from "../components/Skeleton";

/* ─────────────────── SubjectTasks ─────────────────── */
function SubjectTasks({ subject, allTasks, onTasksChange }: {
    subject: Subject;
    allTasks: Task[];
    onTasksChange: () => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [adding, setAdding] = useState(false);

    const linked = allTasks.filter(t => t.subjectId === subject.id);
    const unlinked = allTasks.filter(t => !t.subjectId);

    const handleLink = async (taskId: number) => {
        try {
            await updateTask(taskId, { subjectId: subject.id });
            onTasksChange();
        } catch { toast.error("Failed to link task"); }
    };

    const handleUnlink = async (taskId: number) => {
        try {
            await updateTask(taskId, { clearSubject: true });
            onTasksChange();
        } catch { toast.error("Failed to unlink task"); }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;
        try {
            await createTask({ title: newTitle.trim(), subjectId: subject.id });
            setNewTitle(""); setAdding(false);
            onTasksChange();
            toast.success("Task created and linked");
        } catch { toast.error("Failed to create task"); }
    };

    return (
        <div className="mt-4 border-t border-border pt-3">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 text-sm font-semibold text-secondary hover:text-primary transition-colors w-full"
            >
                <span className={`transition-transform ${isOpen ? 'rotate-90' : ''}`}>›</span>
                Tasks
                {linked.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-accent/15 text-accent text-xs rounded-full font-semibold">{linked.length}</span>
                )}
            </button>

            {isOpen && (
                <div className="mt-3 space-y-2">
                    {linked.length === 0 && (
                        <p className="text-xs text-muted italic">No tasks linked to this subject yet.</p>
                    )}
                    {linked.map(task => (
                        <div key={task.id} className="flex items-center justify-between gap-2 py-1.5 px-3 bg-subtle rounded-lg">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${
                                    task.status === 'Completed' ? 'bg-completed' :
                                    task.status === 'Overdue' ? 'bg-overdue' : 'bg-pending'
                                }`} />
                                <span className={`text-sm truncate ${
                                    task.status === 'Completed' ? 'line-through text-muted' : 'text-primary'
                                }`}>{task.title}</span>
                            </div>
                            <button
                                onClick={() => handleUnlink(task.id)}
                                className="text-xs text-muted hover:text-red-500 transition-colors shrink-0"
                                title="Unlink task"
                            >✕</button>
                        </div>
                    ))}

                    {/* Add from existing */}
                    {unlinked.length > 0 && (
                        <details className="mt-2">
                            <summary className="text-xs text-muted hover:text-primary cursor-pointer select-none">Link existing task…</summary>
                            <div className="mt-1 space-y-1 max-h-32 overflow-y-auto">
                                {unlinked.map(task => (
                                    <button
                                        key={task.id}
                                        onClick={() => handleLink(task.id)}
                                        className="w-full text-left text-xs py-1 px-3 rounded-lg hover:bg-accent/10 text-secondary hover:text-primary transition-colors truncate"
                                    >
                                        + {task.title}
                                    </button>
                                ))}
                            </div>
                        </details>
                    )}

                    {/* Quick create */}
                    {adding ? (
                        <form onSubmit={handleCreate} className="flex gap-2 mt-1">
                            <input
                                autoFocus
                                type="text"
                                className="input text-sm py-1.5 flex-1"
                                placeholder="Task title…"
                                value={newTitle}
                                onChange={e => setNewTitle(e.target.value)}
                            />
                            <button type="submit" className="btn-primary text-xs py-1.5 px-3">Add</button>
                            <button type="button" onClick={() => setAdding(false)} className="btn-ghost text-xs py-1.5 px-2 text-secondary">✕</button>
                        </form>
                    ) : (
                        <button
                            onClick={() => setAdding(true)}
                            className="text-xs text-accent hover:underline mt-1"
                        >+ New task for this subject</button>
                    )}
                </div>
            )}
        </div>
    );
}


/* ─────────────────── SubjectCard ─────────────────── */
function SubjectCard({ subject, onDelete, onUpdate, allTasks, onTasksChange }: {
    subject: Subject;
    onDelete: (id: number) => void;
    onUpdate: (s: Subject, field: string, value: number | null, idx?: number) => void;
    allTasks: Task[];
    onTasksChange: () => void;
}) {
    const labs = JSON.parse(subject.labGradesJson) as (number | null)[];
    const cur = calcCurrent(subject);
    const fin = calcFinal(subject);
    const admitted = isAdmitted(subject);
    const rowId = `subject-${subject.id}`;

    const nav = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const all = Array.from(document.querySelectorAll<HTMLInputElement>(`[data-grade-row="${rowId}"]`));
        const i = all.indexOf(e.currentTarget);
        if (e.key === "ArrowLeft" && i > 0) all[i - 1].focus();
        if (e.key === "ArrowRight" && i < all.length - 1) all[i + 1].focus();
    }, [rowId]);

    return (
        <div className="card relative overflow-hidden">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
                <h3 className="text-xl font-bold text-primary">{subject.name}</h3>
                <button onClick={() => onDelete(subject.id)} className="text-red-400 hover:text-red-600 transition-colors">🗑️</button>
            </div>
            {/* Grade row + GOAL panel */}
            <div className="flex items-stretch gap-3">
                {/* Scrollable grade table */}
                <div className="flex-1 overflow-x-auto pb-2">
                    <div className="flex items-start gap-px bg-border rounded-xl overflow-hidden shadow-inner font-mono text-sm leading-none border border-border">
                        {labs.map((grade, idx) => (
                            <div key={idx} className="flex flex-col bg-card">
                                <div className="bg-subtle text-secondary text-xs px-3 py-1.5 text-center border-b border-border">L{idx + 1}</div>
                                <input type="number" data-grade-row={rowId}
                                    className="w-12 h-10 text-center focus:outline-none focus:bg-accent/10 transition-colors text-primary font-medium bg-transparent"
                                    value={grade === null ? "" : grade}
                                    onChange={(e) => onUpdate(subject, "lab", e.target.value ? parseFloat(e.target.value) : null, idx)}
                                    onKeyDown={nav} max={10} min={0} step={1} />
                            </div>
                        ))}
                        <div className="bg-border w-px" />
                        {[
                            { key: "att1", label: "AT1", val: subject.attestation1, bg: "bg-[var(--color-att-bg)]", hdr: "bg-[var(--color-att-hdr)] text-[var(--color-att-text)] border-[var(--color-border)]", focus: "focus:bg-[var(--color-att-hdr)]" },
                            { key: "att2", label: "AT2", val: subject.attestation2, bg: "bg-[var(--color-att-bg)]", hdr: "bg-[var(--color-att-hdr)] text-[var(--color-att-text)] border-[var(--color-border)]", focus: "focus:bg-[var(--color-att-hdr)]" },
                            { key: "ind",  label: "IND", val: subject.individualGrade, bg: "bg-[var(--color-ind-bg)]", hdr: "bg-[var(--color-ind-hdr)] text-[var(--color-ind-text)] border-[var(--color-border)]", focus: "focus:bg-[var(--color-ind-hdr)]" },
                        ].map(({ key, label, val, bg, hdr, focus }) => (
                            <div key={key} className={`flex flex-col ${bg}`}>
                                <div className={`text-xs px-3 py-1.5 text-center border-b ${hdr}`}>{label}</div>
                                <input type="number" data-grade-row={rowId}
                                    className={`w-12 h-10 text-center focus:outline-none bg-transparent ${focus} transition-colors text-primary font-medium`}
                                    value={val === null ? "" : val}
                                    onChange={(e) => onUpdate(subject, key, e.target.value ? parseFloat(e.target.value) : null)}
                                    onKeyDown={nav} max={10} min={0} step={1} />
                            </div>
                        ))}
                        <div className="bg-border w-px" />
                        <div className={`flex flex-col ${admitted ? "bg-[var(--color-exam-bg-pass)]" : "bg-[var(--color-exam-bg-fail)]"}`}>
                            <div className={`text-xs px-3 py-1.5 text-center border-b ${admitted ? "bg-[var(--color-exam-hdr-pass)] text-[var(--color-exam-text-pass)] border-[var(--color-border)]" : "bg-[var(--color-exam-hdr-fail)] text-[var(--color-exam-text-fail)] border-[var(--color-border)]"}`}>EXAM</div>
                            <input type="number" data-grade-row={rowId}
                                className={`w-16 h-10 text-center focus:outline-none bg-transparent transition-colors font-bold disabled:opacity-50 ${admitted ? "text-primary" : "text-red-500"}`}
                                value={subject.examGrade === null ? "" : subject.examGrade}
                                onChange={(e) => onUpdate(subject, "exam", e.target.value ? parseFloat(e.target.value) : null)}
                                onKeyDown={nav} max={10} min={0} step={1} disabled={!admitted}
                                title={!admitted ? "Average must be > 5 to take exam" : ""} />
                        </div>
                        <div className="bg-border w-px" />
                        <div className="flex flex-col bg-accent text-white">
                            <div className="text-xs px-4 py-1.5 text-center border-b border-amber-500/30 bg-black/10">AVG</div>
                            <div className="h-10 flex items-center justify-center font-bold px-4">{cur > 0 ? cur.toFixed(2) : "—"}</div>
                        </div>
                    </div>
                </div>

                {/* GOAL — fixed right, outside scroll, teal accent */}
                <div
                    className="flex flex-col items-center justify-center rounded-xl shrink-0 w-16 shadow-md"
                    style={{ background: "var(--goal-bg)" }}
                >
                    <span className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: "var(--goal-text)" }}>GOAL</span>
                    <input
                        type="number"
                        data-grade-row={rowId}
                        className="w-full text-center focus:outline-none bg-transparent text-white font-black text-xl placeholder-white/40"
                        style={{ appearance: "textfield" }}
                        value={subject.goalGrade === null ? "" : subject.goalGrade}
                        onChange={(e) => onUpdate(subject, "goal", e.target.value ? parseFloat(e.target.value) : null)}
                        onKeyDown={nav}
                        max={10} min={0} step={1}
                        placeholder="—"
                    />
                </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
                <div className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-semibold ${fin !== null ? "bg-accent/15 text-primary border border-accent/40" : "bg-subtle text-secondary border border-border"}`}>
                    <span className="uppercase text-xs tracking-widest text-secondary font-semibold">Final</span>
                    <span className="text-lg font-black text-primary">{fin !== null ? fin.toFixed(2) : "\u2014"}</span>
                </div>
                <div className="text-xs shrink-0">
                    {!admitted && cur > 0 && <span className="text-red-500 font-semibold">Not admitted (\u2264 5)</span>}
                    {admitted && <span className="text-green-600 font-semibold">\u2713 Admitted</span>}
                </div>
            </div>
            <SubjectTasks subject={subject} allTasks={allTasks} onTasksChange={onTasksChange} />
        </div>
    );
}

/* ─────────────────── SemesterDetail ─────────────────── */
function SemesterDetail({ semester, onBack }: { semester: Semester; onBack: () => void }) {
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [allTasks, setAllTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newLabs, setNewLabs] = useState(5);

    const loadTasks = useCallback(() => {
        getTasks().then(r => setAllTasks(r.data));
    }, []);

    useEffect(() => {
        Promise.all([
            getSubjects(semester.id),
            getTasks(),
        ]).then(([subRes, taskRes]) => {
            setSubjects(subRes.data);
            setAllTasks(taskRes.data);
        }).finally(() => setLoading(false));
    }, [semester.id]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || newLabs < 1) return;
        try {
            const res = await createSubject({ name: newName, totalLabs: newLabs, semesterId: semester.id });
            setSubjects([res.data, ...subjects]);
            setNewName(""); setNewLabs(5); setIsAddOpen(false);
            toast.success("Subject added");
        } catch { toast.error("Failed to add subject"); }
    };

    const handleDelete = async (id: number) => {
        toast(
            (t) => (
                <span className="flex items-center gap-3">
                    Delete this subject?
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await deleteSubject(id);
                                setSubjects(subjects.filter(s => s.id !== id));
                                toast.success("Subject deleted");
                            } catch { toast.error("Failed to delete"); }
                        }}
                        className="bg-red-600 text-white text-xs px-3 py-1 rounded-lg font-semibold"
                    >Delete</button>
                    <button onClick={() => toast.dismiss(t.id)} className="text-xs text-secondary">Cancel</button>
                </span>
            ),
            { duration: 6000, icon: "⚠️" }
        );
    };

    const handleUpdate = async (subject: Subject, field: string, value: number | null, labIndex?: number) => {
        const payload: any = {
            labGradesJson: subject.labGradesJson,
            attestation1: subject.attestation1,
            attestation2: subject.attestation2,
            individualGrade: subject.individualGrade,
            examGrade: subject.examGrade,
            goalGrade: subject.goalGrade,
        };
        if (field === "lab" && labIndex !== undefined) {
            const labs = JSON.parse(subject.labGradesJson); labs[labIndex] = value;
            payload.labGradesJson = JSON.stringify(labs);
        } else if (field === "att1") payload.attestation1 = value;
        else if (field === "att2") payload.attestation2 = value;
        else if (field === "ind") payload.individualGrade = value;
        else if (field === "exam") payload.examGrade = value;
        else if (field === "goal") payload.goalGrade = value;
        const res = await updateSubject(subject.id, payload);
        setSubjects(subjects.map(s => s.id === subject.id ? res.data : s));
    };

    const avg = semesterFinalAvg(subjects);

    return (
        <div className="max-w-6xl mx-auto space-y-6">
        <div className="space-y-3">
            {/* Back link — sits above, slightly inset */}
            <button
                onClick={onBack}
                className="flex items-center gap-1.5 text-base text-muted hover:text-primary transition-colors px-0 py-0 font-semibold"
            >
                ← Back
            </button>

            {/* Title row — flush left, + Add button on the right */}
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-primary">{semester.name}</h1>
                    <p className="text-secondary mt-0.5 text-sm">Labs · Attestations · Exam grades</p>
                </div>
                <button onClick={() => setIsAddOpen(true)} className="btn-primary shrink-0">+ Add subject</button>
            </div>
        </div>


            {loading ? (
                <div className="mt-6 space-y-4">
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
            ) : subjects.length === 0 ? (
                <div className="card text-center py-12 text-secondary">No subjects yet. Add your first subject!</div>
            ) : (
                <div className="grid gap-6">
                    {subjects.map(s => (
                        <SubjectCard key={s.id} subject={s} onDelete={handleDelete} onUpdate={handleUpdate} allTasks={allTasks} onTasksChange={loadTasks} />
                    ))}
                </div>
            )}

            {subjects.length > 0 && (
                <div className="mt-12 bg-card/50 backdrop-blur border border-border rounded-3xl p-8 flex flex-col items-center justify-center shadow-lg shadow-accent/5">
                    <h2 className="text-sm font-semibold text-accent uppercase tracking-widest mb-2">Overall Academic Score</h2>
                    <div className="text-5xl font-black text-primary tracking-tighter">{avg !== null ? avg.toFixed(2) : "—"}</div>
                    <p className="text-secondary mt-2 text-sm max-w-sm text-center">Mean of final grades across all completed subjects in this semester.</p>
                </div>
            )}

            {isAddOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="bg-bg p-6 rounded-2xl w-full max-w-sm shadow-xl">
                        <h2 className="text-xl font-bold text-primary mb-4">Add subject</h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-primary mb-1">Subject name</label>
                                <input type="text" required className="input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="E.g., Mathematics" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-primary mb-1">Number of labs/practicals</label>
                                <input type="number" required min="1" max="50" className="input" value={newLabs} onChange={e => setNewLabs(parseInt(e.target.value))} />
                            </div>
                            <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
                                <button type="button" onClick={() => setIsAddOpen(false)} className="btn-ghost text-secondary">Cancel</button>
                                <button type="submit" className="btn-primary">Add</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─────────────────── DeleteConfirmModal ─────────────────── */
function DeleteConfirmModal({ name, onClose, onConfirm }: { name: string; onClose: () => void; onConfirm: () => void }) {
    const [val, setVal] = useState("");
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <div className="bg-bg rounded-2xl p-6 w-full max-w-sm shadow-xl border border-red-200">
                <div className="text-center mb-4">
                    <div className="text-4xl mb-2">⚠️</div>
                    <h2 className="text-xl font-bold text-primary">Delete semester?</h2>
                    <p className="text-secondary text-sm mt-1">
                        Semester <span className="font-semibold text-primary">"{name}"</span> will be deleted. Subjects will be unlinked but not deleted.
                    </p>
                </div>
                <p className="text-xs text-secondary mb-2 text-center">Type <span className="font-mono font-bold text-red-600">CONFIRM DELETE</span> to proceed</p>
                <input
                    type="text" className="input text-center font-mono tracking-wider mb-4"
                    placeholder="CONFIRM DELETE" value={val} onChange={e => setVal(e.target.value)}
                />
                <div className="flex gap-3">
                    <button onClick={onClose} className="btn-ghost flex-1 text-secondary">Cancel</button>
                    <button
                        onClick={onConfirm} disabled={val !== "CONFIRM DELETE"}
                        className="flex-1 bg-red-600 text-white font-semibold px-4 py-2.5 rounded-xl hover:bg-red-700 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─────────────────── SemesterCard ─────────────────── */
function SemesterCard({ semester, subjects, onClick, onRename, onDelete, onToggleArchive }: {
    semester: Semester;
    subjects: Subject[];
    onClick: () => void;
    onRename: (id: number, name: string) => void;
    onDelete: (id: number) => void;
    onToggleArchive: (id: number, isArchived: boolean) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [editName, setEditName] = useState(semester.name);
    const avg = semesterFinalAvg(subjects);
    const count = subjects.length;

    const saveRename = () => {
        if (editName.trim() && editName.trim() !== semester.name) onRename(semester.id, editName.trim());
        setEditing(false);
    };

    return (
        <div
            className={`card cursor-pointer group transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 ${semester.isArchived ? "opacity-75 grayscale-[0.3]" : ""}`}
            style={{ background: "linear-gradient(135deg, var(--card) 0%, var(--bg-subtle) 100%)", borderColor: "var(--border)", borderWidth: "1px" }}
            onClick={onClick}
        >
            <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                    {editing ? (
                        <input
                            autoFocus className="input text-xl font-bold py-1 px-2 w-full max-w-xs"
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            onBlur={saveRename}
                            onKeyDown={e => { if (e.key === "Enter") saveRename(); if (e.key === "Escape") { setEditName(semester.name); setEditing(false); } }}
                            onClick={e => e.stopPropagation()}
                        />
                    ) : (
                        <h2 className="text-xl font-bold text-primary truncate">{semester.name}</h2>
                    )}
                    <p className="text-sm text-secondary mt-1">{count} subject{count !== 1 ? "s" : ""}</p>
                </div>

                <div className="flex items-center gap-3 ml-4 shrink-0">
                    {/* Final average badge */}
                    <div className={`flex flex-col items-center justify-center w-20 h-16 rounded-2xl border-2 ${avg !== null ? "bg-accent text-white border-amber-600" : "bg-subtle text-muted border-border"}`}>
                        <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">Final</span>
                        <span className="text-2xl font-black leading-tight">{avg !== null ? avg.toFixed(1) : "—"}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-1.5" onClick={e => e.stopPropagation()}>
                        <button
                            title={semester.isArchived ? "Unarchive" : "Archive"}
                            onClick={() => onToggleArchive(semester.id, !semester.isArchived)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-all text-sm"
                        >📦</button>
                        <button
                            title="Rename"
                            onClick={() => setEditing(true)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-all text-sm"
                        >✏️</button>
                        <button
                            title="Delete"
                            onClick={() => onDelete(semester.id)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-red-500 hover:bg-red-50 transition-all text-sm"
                        >🗑️</button>
                    </div>
                </div>
            </div>

            {/* Arrow indicator */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-30 transition-opacity text-secondary text-2xl pointer-events-none">›</div>
        </div>
    );
}

/* ─────────────────── Studies (main) ─────────────────── */
export default function Studies() {
    const [semesters, setSemesters] = useState<Semester[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeSemester, setActiveSemester] = useState<Semester | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newSemName, setNewSemName] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<Semester | null>(null);

    useEffect(() => {
        Promise.all([getSemesters(), getSubjects()]).then(([semRes, subRes]) => {
            setSemesters(semRes.data);
            setSubjects(subRes.data);
        }).finally(() => setLoading(false));
    }, []);

    const handleCreateSemester = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSemName.trim()) return;
        const res = await createSemester({ name: newSemName.trim() });
        setSemesters([res.data, ...semesters]);
        setNewSemName(""); setIsAddOpen(false);
    };

    const handleRename = async (id: number, name: string) => {
        const res = await updateSemester(id, { name });
        setSemesters(semesters.map(s => s.id === id ? res.data : s));
    };

    const handleToggleArchive = async (id: number, isArchived: boolean) => {
        const res = await updateSemester(id, { isArchived });
        setSemesters(semesters.map(s => s.id === id ? res.data : s));
    };

    const handleDeleteConfirmed = async () => {
        if (!deleteTarget) return;
        await deleteSemester(deleteTarget.id);
        setSemesters(semesters.filter(s => s.id !== deleteTarget.id));
        setSubjects(subjects.map(s => s.semesterId === deleteTarget.id ? { ...s, semesterId: null } : s));
        setDeleteTarget(null);
    };

    if (activeSemester) {
        return <SemesterDetail semester={activeSemester} onBack={() => setActiveSemester(null)} />;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-primary">Studies</h1>
                    <p className="text-secondary mt-1">Organise your academic journey by semester</p>
                </div>
                <button onClick={() => setIsAddOpen(true)} className="btn-primary">+ New semester</button>
            </div>

            {loading ? (
                <div className="mt-8 grid grid-cols-1 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
            ) : semesters.length === 0 ? (
                <div className="card text-center py-16">
                    <div className="text-5xl mb-4">📚</div>
                    <p className="text-secondary font-semibold text-lg">No semesters yet</p>
                    <p className="text-muted text-sm mt-1">Create your first semester to start tracking grades</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {semesters.filter(s => !s.isArchived).length > 0 && (
                        <div className="grid gap-4 relative">
                            {semesters.filter(s => !s.isArchived).map(sem => (
                                <SemesterCard
                                    key={sem.id}
                                    semester={sem}
                                    subjects={subjects.filter(s => s.semesterId === sem.id)}
                                    onClick={() => setActiveSemester(sem)}
                                    onRename={handleRename}
                                    onDelete={(id) => setDeleteTarget(semesters.find(s => s.id === id)!)}
                                    onToggleArchive={handleToggleArchive}
                                />
                            ))}
                        </div>
                    )}
                    
                    {semesters.filter(s => s.isArchived).length > 0 && (
                        <div>
                            <h2 className="text-xl font-bold text-primary mb-4 flex items-center gap-2">
                                <span className="text-muted">📦</span> Archived Semesters
                            </h2>
                            <div className="grid gap-4 relative">
                                {semesters.filter(s => s.isArchived).map(sem => (
                                    <SemesterCard
                                        key={sem.id}
                                        semester={sem}
                                        subjects={subjects.filter(s => s.semesterId === sem.id)}
                                        onClick={() => setActiveSemester(sem)}
                                        onRename={handleRename}
                                        onDelete={(id) => setDeleteTarget(semesters.find(s => s.id === id)!)}
                                        onToggleArchive={handleToggleArchive}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Add semester modal */}
            {isAddOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="bg-bg p-6 rounded-2xl w-full max-w-sm shadow-xl">
                        <h2 className="text-xl font-bold text-primary mb-4">New semester</h2>
                        <form onSubmit={handleCreateSemester} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-primary mb-1">Semester name</label>
                                <input type="text" required autoFocus className="input" value={newSemName}
                                    onChange={e => setNewSemName(e.target.value)} placeholder="E.g., Fall 2025" />
                            </div>
                            <div className="flex justify-end gap-3 pt-4 border-t border-border">
                                <button type="button" onClick={() => setIsAddOpen(false)} className="btn-ghost text-secondary">Cancel</button>
                                <button type="submit" className="btn-primary">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete confirm modal */}
            {deleteTarget && (
                <DeleteConfirmModal
                    name={deleteTarget.name}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={handleDeleteConfirmed}
                />
            )}
        </div>
    );
}
