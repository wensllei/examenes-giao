"use client";

import { useEffect, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";

/**
 * Editor WYSIWYG (Tiptap) para descripciones, instrucciones y mensajes que
 * el participante ve. Guarda el contenido como HTML en un
 * <input type="hidden"> con el mismo `name` que antes tenía el <textarea>
 * — el resto del form/Server Action no cambia.
 *
 * Deshabilitado a propósito: citas, bloques de código y regla horizontal —
 * son campos cortos (descripciones/instrucciones), no documentos largos.
 * Encabezados sí están habilitados (H2/H3).
 */
function Boton({
  activo,
  onClick,
  title,
  children,
}: {
  activo?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={title}
      className={`rounded px-2 py-1 text-sm hover:bg-slate-200 ${
        activo ? "bg-slate-200 text-slate-900" : "text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const { pedirTexto } = useConfirmDialog();

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1">
      <Boton
        activo={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Encabezado grande"
      >
        H2
      </Boton>
      <Boton
        activo={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        title="Encabezado pequeño"
      >
        H3
      </Boton>
      <span className="mx-1 h-4 w-px bg-slate-300" />
      <Boton
        activo={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Negrita"
      >
        <span className="font-bold">N</span>
      </Boton>
      <Boton
        activo={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Cursiva"
      >
        <span className="italic">K</span>
      </Boton>
      <Boton
        activo={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Subrayado"
      >
        <span className="underline">S</span>
      </Boton>
      <span className="mx-1 h-4 w-px bg-slate-300" />
      <Boton
        activo={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        title="Alinear a la izquierda"
      >
        ⇤
      </Boton>
      <Boton
        activo={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        title="Centrar"
      >
        ⇹
      </Boton>
      <Boton
        activo={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        title="Alinear a la derecha"
      >
        ⇥
      </Boton>
      <Boton
        activo={editor.isActive({ textAlign: "justify" })}
        onClick={() => editor.chain().focus().setTextAlign("justify").run()}
        title="Justificar"
      >
        ≡
      </Boton>
      <Boton
        activo={editor.isActive("link")}
        onClick={async () => {
          const previa = editor.getAttributes("link").href as string | undefined;
          const url = await pedirTexto(
            "URL del enlace (déjalo vacío para quitarlo):",
            previa ?? "https://"
          );
          if (url === null) return; // canceló
          if (!url.trim()) {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
          }
          editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
        }}
        title="Insertar/editar enlace"
      >
        🔗
      </Boton>
      <span className="mx-1 h-4 w-px bg-slate-300" />
      <Boton
        activo={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Viñetas"
      >
        • Lista
      </Boton>
      <Boton
        activo={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Lista numerada"
      >
        1. Lista
      </Boton>
      <span className="mx-1 h-4 w-px bg-slate-300" />
      <Boton
        onClick={() => editor.chain().focus().undo().run()}
        title="Deshacer"
      >
        ↺
      </Boton>
      <Boton
        onClick={() => editor.chain().focus().redo().run()}
        title="Rehacer"
      >
        ↻
      </Boton>
    </div>
  );
}

export function RichTextField({
  name,
  defaultValue = "",
  placeholder,
  minHeight = 96,
  onHtmlChange,
}: {
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
  minHeight?: number;
  /** Se llama con el HTML actual en cada cambio — útil para armar una vista previa en vivo. */
  onHtmlChange?: (html: string) => void;
}) {
  const [html, setHtml] = useState(defaultValue ?? "");

  const editor = useEditor({
    // Evita el warning/mismatch de SSR de Tiptap en Next.js — el contenido
    // real se monta en el cliente después de hidratar.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Link.configure({
        openOnClick: false, // en el editor no navega al hacer clic — solo al verlo publicado
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: defaultValue ?? "",
    editorProps: {
      attributes: {
        class:
          "px-3 py-2 text-sm text-slate-900 outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-0.5 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_a]:text-blue-600 [&_a]:underline",
      },
    },
    onUpdate: ({ editor }) => {
      const nuevo = editor.getHTML();
      setHtml(nuevo);
      onHtmlChange?.(nuevo);
    },
    onSelectionUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });

  useEffect(() => {
    if (defaultValue) onHtmlChange?.(defaultValue);
    // Solo al montar — es el valor inicial, los cambios ya los captura onUpdate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si el valor inicial llega después del primer render (ej. datos async),
  // sincroniza el editor una vez que esté listo.
  useEffect(() => {
    if (editor && defaultValue && editor.isEmpty) {
      editor.commands.setContent(defaultValue);
      setHtml(editor.getHTML());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  return (
    <div
      className="rounded-lg border border-slate-300 focus-within:border-[#0d1b42] focus-within:ring-2 focus-within:ring-[#0d1b42]/20"
      style={{ minHeight }}
    >
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
