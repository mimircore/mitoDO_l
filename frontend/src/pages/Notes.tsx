import { useEffect, useState, useMemo } from "react";
import toast from "react-hot-toast";
import { getNotes, createNote, updateNote, deleteNote } from "../api/notes";
import type { Note } from "../types";
import { CardSkeleton } from "../components/Skeleton";
import { RichTextEditor } from "../components/RichTextEditor";
import { Download } from "lucide-react";

const stripHtml = (html: string) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
};

export default function Notes() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState<Note | null>(null);
    const [form, setForm] = useState({ title: "", content: "", category: "General" });
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("All");

    const categories = useMemo(() => {
        const cats = new Set(notes.filter(n => n.category !== "__system_wishlist").map(n => n.category || "General"));
        return ["All", ...Array.from(cats)].sort();
    }, [notes]);

    const filtered = notes.filter((n) => {
        if (n.category === "__system_wishlist") return false;
        const matchSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                            n.content.toLowerCase().includes(search.toLowerCase());
        const matchCat = selectedCategory === "All" || (n.category || "General") === selectedCategory;
        return matchSearch && matchCat;
    });

    const downloadNoteHTML = (note: Note) => {
        const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${note.title}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 40px 20px; }
        h1 { color: #111; border-bottom: 2px solid #eaeaea; padding-bottom: 10px; margin-bottom: 10px; }
        .meta { display: flex; gap: 10px; align-items: center; margin-bottom: 30px; }
        .category { background: #6366f1; color: white; padding: 4px 12px; border-radius: 16px; font-size: 13px; font-weight: 600; }
        .date { color: #888; font-size: 14px; }
        .content { margin-top: 20px; font-size: 16px; }
        .content blockquote { border-left: 4px solid #ddd; padding-left: 16px; color: #666; font-style: italic; }
        .content img { max-width: 100%; border-radius: 8px; }
        .content pre { background: #f5f5f5; padding: 12px; border-radius: 8px; overflow-x: auto; }
        .content code { font-family: monospace; background: #f5f5f5; padding: 2px 4px; border-radius: 4px; }
    </style>
</head>
<body>
    <h1>${note.title}</h1>
    <div class="meta">
        <span class="category">${note.category || 'General'}</span>
        <span class="date">${new Date(note.createdAt).toLocaleString()}</span>
    </div>
    <div class="content">${note.content}</div>
</body>
</html>`;
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.setAttribute('download', `${note.title.replace(/[^a-z0-9а-яё]/gi, '_').toLowerCase()}.html`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Note exported as HTML!");
    };

    const loadNotes = async () => {
        const r = await getNotes();
        setNotes(r.data);
        setLoading(false);
    };

    useEffect(() => { loadNotes(); }, []);

    const openCreate = () => {
        setEditing(null);
        setForm({ title: "", content: "", category: "General" });
        setShowModal(true);
    };

    const openEdit = (note: Note) => {
        setEditing(note);
        setForm({ title: note.title, content: note.content, category: note.category || "General" });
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

            {/* Categories filter */}
            {categories.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`text-sm px-4 py-1.5 rounded-full border transition-all duration-200 whitespace-nowrap ${selectedCategory === cat
                                ? "bg-accent text-white border-accent"
                                : "border-border text-secondary hover:border-accent"
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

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
                                <div className="flex flex-col min-w-0">
                                    <h3 className="font-semibold text-primary truncate">{note.title}</h3>
                                    <span className="text-[10px] uppercase tracking-wider font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full w-fit mt-1">
                                        {note.category || 'General'}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); downloadNoteHTML(note); }}
                                        className="text-muted hover:text-accent transition-colors p-1"
                                        title="Export note"
                                    >
                                        <Download size={16} />
                                    </button>
                                    <button
                                        id={`delete-note-${note.id}`}
                                        onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }}
                                        className="text-muted hover:text-overdue transition-colors p-1"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                            <div className="text-sm text-secondary line-clamp-4 flex-1 mt-2">
                                {stripHtml(note.content)}
                            </div>
                            <p className="text-xs text-muted mt-auto pt-2 border-t border-border">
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
                    <div className="bg-bg rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <h3 className="text-lg font-semibold text-primary mb-4">
                            {editing ? "Edit note" : "New note"}
                        </h3>
                        <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                    <label className="block text-sm font-medium text-secondary mb-1">Category</label>
                                    <input
                                        className="input"
                                        placeholder="e.g. Recipes, Ideas"
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                                        list="category-suggestions"
                                    />
                                    <datalist id="category-suggestions">
                                        {categories.filter(c => c !== "All").map(c => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                </div>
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
