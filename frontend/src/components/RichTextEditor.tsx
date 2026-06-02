import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Italic, List, ListOrdered, Quote, Heading2 } from 'lucide-react';
import { useEffect } from 'react';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const MenuBar = ({ editor }: { editor: any }) => {
    if (!editor) return null;

    const btnClass = (isActive: boolean) =>
        `p-1.5 rounded-md hover:bg-[var(--color-bg-subtle)] transition-colors ${isActive ? 'bg-[var(--color-bg-subtle)] text-[var(--color-accent)]' : 'text-[var(--color-muted)]'
        }`;

    return (
        <div className="flex flex-wrap gap-1 border-b border-[var(--color-border)] p-2">
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                disabled={!editor.can().chain().focus().toggleBold().run()}
                className={btnClass(editor.isActive('bold'))}
                title="Bold"
            >
                <Bold size={16} />
            </button>
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                disabled={!editor.can().chain().focus().toggleItalic().run()}
                className={btnClass(editor.isActive('italic'))}
                title="Italic"
            >
                <Italic size={16} />
            </button>
            <div className="w-px h-6 bg-[var(--color-border)] mx-1 self-center" />
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={btnClass(editor.isActive('heading', { level: 2 }))}
                title="Heading"
            >
                <Heading2 size={16} />
            </button>
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={btnClass(editor.isActive('bulletList'))}
                title="Bullet List"
            >
                <List size={16} />
            </button>
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={btnClass(editor.isActive('orderedList'))}
                title="Ordered List"
            >
                <ListOrdered size={16} />
            </button>
            <button
                type="button"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                className={btnClass(editor.isActive('blockquote'))}
                title="Quote"
            >
                <Quote size={16} />
            </button>
        </div>
    );
};

export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            Placeholder.configure({
                placeholder: placeholder || 'Write something...',
                emptyEditorClass: 'cursor-text before:content-[attr(data-placeholder)] before:text-[var(--color-muted)] before:float-left before:h-0 before:pointer-events-none',
            }),
        ],
        content: value,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: 'prose prose-sm dark:prose-invert prose-stone max-w-none focus:outline-none min-h-[150px] max-h-[50vh] overflow-y-auto custom-scrollbar p-4 text-[var(--color-primary)]',
            },
        },
    });

    useEffect(() => {
        if (editor && editor.getHTML() !== value) {
            editor.commands.setContent(value);
        }
    }, [value, editor]);

    return (
        <div className="border border-[var(--color-border)] rounded-xl overflow-hidden bg-[var(--color-input-bg)]">
            <MenuBar editor={editor} />
            <EditorContent editor={editor} />
        </div>
    );
}
