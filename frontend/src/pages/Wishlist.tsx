import { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import { getNotes, createNote, updateNote } from "../api/notes";
import { Image as ImageIcon, Type, Trash2, Save, Edit2, Scaling, Link2, Unlink } from "lucide-react";

interface WishlistItem {
    id: string;
    type: "text" | "image";
    content: string;
    x: number;
    y: number;
    width: number | string;
    height: number | string;
    zIndex: number;
    color?: string;
    groupId?: string;
}

const STICKY_COLORS = ["#fef08a", "#fbcfe8", "#bbf7d0", "#bfdbfe", "#e5e7eb"];

function DraggableItem({ item, updateItem, deleteItem, bringToFront, toggleGroup }: { 
    item: WishlistItem, 
    updateItem: (id: string, updates: Partial<WishlistItem>) => void,
    deleteItem: (id: string) => void,
    bringToFront: (id: string) => void,
    toggleGroup: (id: string) => void
}) {
    const [pos, setPos] = useState({ x: item.x, y: item.y });
    const [size, setSize] = useState({ 
        w: typeof item.width === 'number' ? item.width : parseInt(item.width as string) || 200, 
        h: typeof item.height === 'number' ? item.height : parseInt(item.height as string) || 200 
    });
    const [isEditing, setIsEditing] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const dragRef = useRef({ startX: 0, startY: 0, initX: 0, initY: 0, active: false });
    const resizeRef = useRef({ startX: 0, startY: 0, initW: 0, initH: 0, active: false });

    useEffect(() => {
        setPos({ x: item.x, y: item.y });
    }, [item.x, item.y]);

    useEffect(() => {
        setSize({ 
            w: typeof item.width === 'number' ? item.width : parseInt(item.width as string) || 200, 
            h: typeof item.height === 'number' ? item.height : parseInt(item.height as string) || 200 
        });
    }, [item.width, item.height]);

    useEffect(() => {
        if (!item.groupId) return;

        const handleGroupStart = (e: any) => {
            if (e.detail.groupId === item.groupId && e.detail.sourceId !== item.id) {
                dragRef.current.initX = pos.x;
                dragRef.current.initY = pos.y;
            }
        };

        const handleGroupMove = (e: any) => {
            if (e.detail.groupId === item.groupId && e.detail.sourceId !== item.id) {
                setPos({ x: dragRef.current.initX + e.detail.dx, y: dragRef.current.initY + e.detail.dy });
            }
        };

        const handleGroupEnd = (e: any) => {
            if (e.detail.groupId === item.groupId && e.detail.sourceId !== item.id) {
                updateItem(item.id, { x: pos.x, y: pos.y });
            }
        };

        window.addEventListener('drag-group-start', handleGroupStart);
        window.addEventListener('drag-group-move', handleGroupMove);
        window.addEventListener('drag-group-end', handleGroupEnd);

        return () => {
            window.removeEventListener('drag-group-start', handleGroupStart);
            window.removeEventListener('drag-group-move', handleGroupMove);
            window.removeEventListener('drag-group-end', handleGroupEnd);
        };
    }, [item.groupId, item.id, pos.x, pos.y, updateItem]);

    const onPointerDownDrag = (e: React.PointerEvent) => {
        if ((e.target as HTMLElement).closest('.no-drag')) return;
        e.preventDefault(); // Prevent native drag
        e.stopPropagation();
        bringToFront(item.id);
        dragRef.current = { startX: e.clientX, startY: e.clientY, initX: pos.x, initY: pos.y, active: true };
        
        if (item.groupId) {
            window.dispatchEvent(new CustomEvent('drag-group-start', { detail: { groupId: item.groupId, sourceId: item.id } }));
        }

        const onMove = (moveEvent: PointerEvent) => {
            if (!dragRef.current.active) return;
            const dx = moveEvent.clientX - dragRef.current.startX;
            const dy = moveEvent.clientY - dragRef.current.startY;
            setPos({ x: dragRef.current.initX + dx, y: dragRef.current.initY + dy });
            
            if (item.groupId) {
                window.dispatchEvent(new CustomEvent('drag-group-move', { detail: { groupId: item.groupId, sourceId: item.id, dx, dy } }));
            }
        };
        const onUp = (upEvent: PointerEvent) => {
            dragRef.current.active = false;
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            const dx = upEvent.clientX - dragRef.current.startX;
            const dy = upEvent.clientY - dragRef.current.startY;
            updateItem(item.id, { x: dragRef.current.initX + dx, y: dragRef.current.initY + dy });
            
            if (item.groupId) {
                window.dispatchEvent(new CustomEvent('drag-group-end', { detail: { groupId: item.groupId, sourceId: item.id } }));
            }
        };
        
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
    };

    const onPointerDownResize = (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();
        bringToFront(item.id);
        resizeRef.current = { startX: e.clientX, startY: e.clientY, initW: size.w, initH: size.h, active: true };
        
        const onMove = (moveEvent: PointerEvent) => {
            if (!resizeRef.current.active) return;
            const dx = moveEvent.clientX - resizeRef.current.startX;
            const dy = moveEvent.clientY - resizeRef.current.startY;
            setSize({ w: Math.max(50, resizeRef.current.initW + dx), h: Math.max(30, resizeRef.current.initH + dy) });
        };
        const onUp = (upEvent: PointerEvent) => {
            resizeRef.current.active = false;
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            const dx = upEvent.clientX - resizeRef.current.startX;
            const dy = upEvent.clientY - resizeRef.current.startY;
            updateItem(item.id, { width: Math.max(50, resizeRef.current.initW + dx), height: Math.max(30, resizeRef.current.initH + dy) });
        };
        
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
    };

    return (
        <div 
            className="absolute group"
            style={{ 
                left: pos.x, 
                top: pos.y, 
                width: size.w, 
                height: size.h, 
                zIndex: item.zIndex,
                touchAction: 'none' // Prevent scrolling on touch
            }}
            onPointerDown={onPointerDownDrag}
        >
            {item.type === "image" ? (
                <div className="w-full h-full bg-black border-2 border-border shadow-xl rounded-md relative cursor-grab active:cursor-grabbing select-none overflow-hidden">
                    <img src={item.content} alt="Wishlist" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    
                    {/* Link Button - Bottom Left */}
                    <div className="absolute bottom-2 left-2 z-20">
                        <button 
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => toggleGroup(item.id)}
                            className={`p-1.5 rounded-md shadow-sm no-drag transition-colors ${item.groupId ? 'bg-primary text-bg' : 'bg-black/40 text-white/70 hover:bg-black/60 hover:text-white'}`}
                            title={item.groupId ? "Отвязать от группы" : "Сгруппировать с наложенным элементом"}
                        >
                            {item.groupId ? <Unlink size={14} /> : <Link2 size={14} />}
                        </button>
                    </div>

                    <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <button 
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => {
                                const newUrl = prompt("Введи новую ссылку на картинку:", item.content);
                                if (newUrl) updateItem(item.id, { content: newUrl });
                            }}
                            className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-full shadow-md no-drag backdrop-blur-sm"
                            title="Изменить картинку"
                        >
                            <Edit2 size={16} />
                        </button>
                        <button 
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => deleteItem(item.id)}
                            className="p-2 bg-red-500/90 hover:bg-red-600 text-white rounded-full shadow-md no-drag backdrop-blur-sm"
                            title="Удалить"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>
            ) : (
                <div 
                    onDoubleClick={() => {
                        setIsEditing(true);
                        setTimeout(() => textareaRef.current?.focus(), 0);
                    }}
                    className={`w-full h-full p-2 relative rounded-xl cursor-grab active:cursor-grabbing select-none flex flex-col bg-bg/20 backdrop-blur-sm border shadow-sm group-hover:bg-bg/40 transition-colors ${item.groupId ? 'border-primary shadow-primary/20' : 'border-white/10'}`}
                >
                    {/* Link Button - Bottom Left */}
                    <div className="absolute bottom-2 left-2 z-20">
                        <button 
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => toggleGroup(item.id)}
                            className={`p-1.5 rounded-md shadow-sm no-drag transition-colors ${item.groupId ? 'bg-primary text-bg' : 'bg-black/20 text-primary/70 hover:bg-black/40 hover:text-primary'}`}
                            title={item.groupId ? "Отвязать от группы" : "Сгруппировать с наложенным элементом"}
                        >
                            {item.groupId ? <Unlink size={14} /> : <Link2 size={14} />}
                        </button>
                    </div>

                    <div className="absolute top-1 right-1 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <button 
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => deleteItem(item.id)}
                            className="p-1 text-red-500 hover:bg-red-500/20 rounded-full no-drag transition-colors"
                            title="Удалить"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                    <div className="flex-1 no-drag">
                        <textarea
                            ref={textareaRef}
                            value={item.content}
                            onChange={(e) => updateItem(item.id, { content: e.target.value })}
                            onPointerDown={(e) => { if (isEditing) e.stopPropagation(); }}
                            onBlur={() => setIsEditing(false)}
                            readOnly={!isEditing}
                            className={`w-full h-full bg-transparent resize-none outline-none text-primary/90 font-medium custom-scrollbar text-sm pb-6 pl-8 ${!isEditing ? 'pointer-events-none' : ''}`}
                            placeholder="Подпись..."
                        />
                    </div>
                </div>
            )}

            {/* Resize Handle */}
            <div 
                className="absolute bottom-0 right-0 w-8 h-8 cursor-se-resize no-drag z-30 flex items-end justify-end p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                onPointerDown={onPointerDownResize}
                title="Потяни для изменения размера"
            >
                <div className="bg-primary/50 text-bg p-0.5 rounded-sm backdrop-blur-sm pointer-events-none">
                    <Scaling size={12} />
                </div>
            </div>
        </div>
    );
}


export default function Wishlist() {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [noteId, setNoteId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const loadBoard = async () => {
        try {
            const { data } = await getNotes();
            const boardNote = data.find(n => n.category === "__system_wishlist");
            if (boardNote) {
                setNoteId(boardNote.id);
                try {
                    setItems(JSON.parse(boardNote.content));
                } catch {
                    setItems([]);
                }
            }
        } catch {
            toast.error("Failed to load wishlist");
        }
        setLoading(false);
    };

    const saveBoard = async (currentItems: WishlistItem[]) => {
        setIsSaving(true);
        try {
            const content = JSON.stringify(currentItems);
            if (noteId) {
                await updateNote(noteId, { title: "My Wishlist", content, category: "__system_wishlist" });
            } else {
                const res = await createNote({ title: "My Wishlist", content, category: "__system_wishlist" });
                setNoteId(res.data.id);
            }
        } catch {
            console.error("Failed to save wishlist");
        }
        setIsSaving(false);
    };

    useEffect(() => {
        if (loading) return;
        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        
        autoSaveTimer.current = setTimeout(() => {
            saveBoard(items);
        }, 1000);

        return () => {
            if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        };
    }, [items, loading]);

    useEffect(() => {
        loadBoard();
    }, []);

    const addItem = (type: "text" | "image") => {
        const content = type === "image" ? prompt("Вставь ссылку на картинку (например с Pinterest):") : "Новая заметка...";
        if (type === "image" && !content) return;

        const maxZ = items.reduce((max, i) => Math.max(max, i.zIndex), 0);
        const randomColor = STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)];
        
        const scrollContainer = document.getElementById("wishlist-scroll");
        const scrollX = scrollContainer?.scrollLeft || 0;
        const scrollY = scrollContainer?.scrollTop || 0;
        const clientW = scrollContainer?.clientWidth || 800;
        const clientH = scrollContainer?.clientHeight || 600;

        setItems([
            ...items,
            {
                id: Date.now().toString(),
                type,
                content: content || "",
                x: scrollX + clientW / 2 - 150 + (Math.random() * 50),
                y: scrollY + clientH / 2 - 150 + (Math.random() * 50),
                width: type === "image" ? 300 : 250,
                height: type === "image" ? 300 : 80,
                zIndex: maxZ + 1,
                color: type === "text" ? randomColor : undefined,
            }
        ]);
    };

    const updateItem = (id: string, updates: Partial<WishlistItem>) => {
        setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
    };

    const deleteItem = (id: string) => {
        setItems(prev => prev.filter(item => item.id !== id));
    };

    const bringToFront = (id: string) => {
        const maxZ = items.reduce((max, i) => Math.max(max, i.zIndex), 0);
        
        // Bring entire group to front if grouped
        const itemToFront = items.find(i => i.id === id);
        if (itemToFront?.groupId) {
            setItems(prev => prev.map(i => i.groupId === itemToFront.groupId ? { ...i, zIndex: maxZ + 1 } : i));
        } else if (itemToFront && itemToFront.zIndex !== maxZ) {
            updateItem(id, { zIndex: maxZ + 1 });
        }
    };

    const toggleGroup = (id: string) => {
        const item = items.find(i => i.id === id);
        if (!item) return;

        if (item.groupId) {
            // Ungroup ALL items in this group
            setItems(prev => prev.map(i => i.groupId === item.groupId ? { ...i, groupId: undefined } : i));
            toast.success("Элементы отвязаны");
            return;
        }

        // Find intersecting item to group with
        const getRect = (i: WishlistItem) => ({
            left: i.x, right: i.x + (typeof i.width === 'number' ? i.width : parseInt(i.width as string) || 200),
            top: i.y, bottom: i.y + (typeof i.height === 'number' ? i.height : parseInt(i.height as string) || 200)
        });

        const itemRect = getRect(item);
        
        const intersectingItem = items.find(other => {
            if (other.id === id) return false;
            const otherRect = getRect(other);
            return !(itemRect.right < otherRect.left || itemRect.left > otherRect.right || itemRect.bottom < otherRect.top || itemRect.top > otherRect.bottom);
        });

        if (intersectingItem) {
            const groupId = intersectingItem.groupId || Date.now().toString();
            
            // Apply group ID to both items (and any existing group members of the other item)
            setItems(prev => prev.map(i => 
                (i.id === id || i.id === intersectingItem.id || i.groupId === intersectingItem.groupId) 
                ? { ...i, groupId } 
                : i
            ));
            toast.success("Сгруппировано!");
        } else {
            toast.error("Положите элемент поверх другого, чтобы сгруппировать");
        }
    };

    if (loading) return <div className="flex items-center justify-center h-64 text-accent">Загрузка доски...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] -m-4 sm:-m-8 relative">
            {/* Header Toolbar */}
            <div className="flex items-center justify-between p-4 bg-bg/90 backdrop-blur-md border-b border-border z-50 shadow-sm relative">
                
                {/* Left side (Save indicator) */}
                <div className="w-1/3 flex items-center">
                    {isSaving && <span className="text-xs text-accent flex items-center gap-1 animate-pulse"><Save size={12}/> Сохранение...</span>}
                </div>

                {/* Center Title */}
                <div className="w-1/3 flex justify-center">
                    <div className="bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 px-8 py-2 rounded-2xl shadow-sm backdrop-blur-md">
                        <h2 className="text-lg font-semibold text-accent tracking-wide uppercase text-center">
                            Доска желаний
                        </h2>
                    </div>
                </div>

                {/* Right side buttons */}
                <div className="w-1/3 flex items-center justify-end gap-3">
                    <button 
                        onClick={(e) => { addItem("text"); e.currentTarget.blur(); }} 
                        className="btn-ghost text-sm px-4 py-2 flex items-center gap-2"
                    >
                        <Type size={16} /> Текст
                    </button>
                    <button 
                        onClick={(e) => { addItem("image"); e.currentTarget.blur(); }} 
                        className="btn-primary text-sm px-4 py-2 flex items-center gap-2"
                    >
                        <ImageIcon size={16} /> Картинка
                    </button>
                </div>
            </div>

            {/* Canvas Viewport */}
            <div 
                id="wishlist-scroll"
                className="flex-1 relative overflow-auto custom-scrollbar bg-[#1a1a1a]"
            >
                <div className="absolute top-0 left-0 w-[4000px] h-[4000px]"
                    style={{ 
                        backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 2px, transparent 2px)',
                        backgroundSize: '40px 40px'
                    }}
                >
                    {items.map((item) => (
                        <DraggableItem
                            key={item.id}
                            item={item}
                            updateItem={updateItem}
                            deleteItem={deleteItem}
                            bringToFront={bringToFront}
                            toggleGroup={toggleGroup}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
