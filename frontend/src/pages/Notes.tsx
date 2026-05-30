import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getNotes, createNote, updateNote, deleteNote } from "../api/notes";
import type { Note } from "../types";
import { CardSkeleton } from "../components/Skeleton";
import { RichTextEditor } from "../components/RichTextEditor";

export default function Notes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<Note | null>(null);
    const [form, setForm] = useState({ title: "", content: "" });
    const [search, setSearch] = useState("");

    const filtered = notes.filter((n) => 
        n.title.toLowerCase().includes(search.toLowerCase()) || 
        n.content.toLowerCase().includes(search.toLowerCase())
    );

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
        try {
            if (editing) {
                await updateNote(editing.id, form);
                toast.success("Note updated");
            } else {
                await createNote(form);
                toast.success("Note created");
            }
            setShowModal(false);
            loadNotes();
        } catch {
            toast.error("Failed to save note");
        }
    };

    const handleDelete = async (id: number) => {
        toast(
            (t) => (
                <span className="flex items-center gap-3">
                    Delete this note?
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try { await deleteNote(id); loadNotes(); toast.success("Note deleted"); }
                            catch { toast.error("Failed to delete"); }
                        }}
                        className="bg-red-600 text-white text-xs px-3 py-1 rounded-lg font-semibold hover:bg-red-700"
                    >Delete</button>
                    <button onClick={() => toast.dismiss(t.id)} className="text-xs text-secondary hover:text-primary">Cancel</button>
                </span>
            ),
            { duration: 6000, icon: "⚠️" }
        );
    };

    return (
        <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-primary">Notes</h2>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <input 
                        type="text" 
                        placeholder="Search notes..." 
                        className="input flex-1 sm:w-64"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <button id="create-note-btn" onClick={openCreate} className="btn-primary whitespace-nowrap">
                        + New note
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
            ) : notes.length === 0 ? (
                <div className="card text-center text-muted py-12">
                    No notes. Create your first one!
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map((note) => (
                        <div
                            key={note.id}
                            className="card cursor-pointer hover:scale-[1.02] transition-transform duration-200 flex flex-col gap-2"
                            onClick={() => openEdit(note)}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h3 className="font-semibold text-primary truncate flex-1">{note.title}</h3>
                                <button
                                    id={`delete-note-${note.id}`}
                                    onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }}
                                    className="text-muted hover:text-overdue transition-colors p-1 flex-shrink-0"
                                >
                                    ✕
                                </button>
                            </div>
                            <div 
                                className="text-sm text-secondary line-clamp-4 flex-1 tiptap"
                                dangerouslySetInnerHTML={{ __html: note.content }}
                            />
                            <p className="text-xs text-muted mt-auto">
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
                        <h3 className="text-lg font-semibold text-primary mb-4">
                            {editing ? "Edit note" : "New note"}
                        </h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-secondary mb-1">Title *</label>
                                <input
                                    id="note-title"
                                    className="input"
                                    placeholder="Note title"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-secondary mb-1">Content</label>
                                <RichTextEditor
                                    value={form.content}
                                    onChange={(val) => setForm({ ...form, content: val })}
                                    placeholder="Write your note here..."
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
