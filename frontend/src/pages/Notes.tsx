import { useEffect, useState } from "react";
import { getNotes, createNote, updateNote, deleteNote } from "../api/notes";
import type { Note } from "../types";

export default function Notes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<Note | null>(null);
    const [form, setForm] = useState({ title: "", content: "" });

    const loadNotes = async () => {
        const r = await getNotes();
        setNotes(r.data);
        setLoading(false);
    };

    useEffect(() => { loadNotes(); }, []);

    const openCreate = () => {
        setEditing(null);
        setForm({ title: "", content: "" });
        setShowModal(true);
    };

    const openEdit = (note: Note) => {
        setEditing(note);
        setForm({ title: note.title, content: note.content });
        setShowModal(true);
    };

    const handleSave = async () => {
        if (editing) {
            await updateNote(editing.id, form);
        } else {
            await createNote(form);
        }
        setShowModal(false);
        loadNotes();
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Delete note?")) return;
        await deleteNote(id);
        loadNotes();
    };

    return (
        <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-stone-800">Notes</h2>
                <button id="create-note-btn" onClick={openCreate} className="btn-primary">
                    + New note
                </button>
            </div>

            {loading ? (
                <div className="text-center text-accent py-16">Loading...</div>
            ) : notes.length === 0 ? (
                <div className="card text-center text-stone-400 py-12">
                    No notes. Create your first one!
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {notes.map((note) => (
                        <div
                            key={note.id}
                            className="card cursor-pointer hover:scale-[1.02] transition-transform duration-200 flex flex-col gap-2"
                            onClick={() => openEdit(note)}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h3 className="font-semibold text-stone-800 truncate flex-1">{note.title}</h3>
                                <button
                                    id={`delete-note-${note.id}`}
                                    onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }}
                                    className="text-stone-300 hover:text-overdue transition-colors p-1 flex-shrink-0"
                                >
                                    ✕
                                </button>
                            </div>
                            <p className="text-sm text-stone-500 line-clamp-4 flex-1">{note.content}</p>
                            <p className="text-xs text-stone-400 mt-auto">
                                {new Date(note.createdAt).toLocaleDateString("ru-RU")}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    onClick={(e) => e.target === e.currentTarget && setShowModal(false)}
                >
                    <div className="bg-bg rounded-2xl p-6 w-full max-w-lg shadow-2xl">
                        <h3 className="text-lg font-semibold text-stone-800 mb-4">
                            {editing ? "Edit note" : "New note"}
                        </h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-stone-600 mb-1">Title *</label>
                                <input
                                    id="note-title"
                                    className="input"
                                    placeholder="Note title"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-600 mb-1">Content *</label>
                                <textarea
                                    id="note-content"
                                    className="input resize-none"
                                    rows={8}
                                    placeholder="Note text..."
                                    value={form.content}
                                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5">
                            <button
                                id="save-note"
                                onClick={handleSave}
                                disabled={!form.title || !form.content}
                                className="btn-primary flex-1"
                            >
                                Save
                            </button>
                            <button onClick={() => setShowModal(false)} className="btn-ghost flex-1">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
