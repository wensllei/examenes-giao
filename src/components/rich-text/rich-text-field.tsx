"use client";

import { useRef, useState } from "react";

/**
 * Textarea con formato básico (negrita, viñetas) para descripciones,
 * instrucciones y mensajes que el participante ve. Guarda el contenido como
 * HTML simple en un <input type="hidden"> con el mismo `name` que antes
 * tenía el <textarea> — el resto del form/Server Action no cambia, solo el
 * valor ahora puede traer <b>/<ul><li> en vez de texto plano.
 *
 * Usa document.execCommand: está deprecado pero sigue funcionando en todos
 * los navegadores para negrita/lista — evita meter una librería de editor
 * completa (Tiptap/Slate) solo para dos botones.
 */
export function RichTextField({
  name,
  defaultValue = "",
  placeholder,
  minHeight = 96,
}: {
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
  minHeight?: number;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue ?? "");

  function ejecutar(comando: string) {
    editorRef.current?.focus();
    document.execCommand(comando);
    setHtml(editorRef.current?.innerHTML ?? "");
  }

  return (
    <div className="rounded-lg border border-slate-300 focus-within:border-[#0d1b42] focus-within:ring-2 focus-within:ring-[#0d1b42]/20">
      <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => ejecutar("bold")}
          className="rounded px-2 py-1 text-sm font-bold text-slate-600 hover:bg-slate-200"
          title="Negrita"
        >
          N
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => ejecutar("insertUnorderedList")}
          className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200"
          title="Viñetas"
        >
          • Lista
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => setHtml(editorRef.current?.innerHTML ?? "")}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="px-3 py-2 text-sm text-slate-900 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: defaultValue ?? "" }}
      />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
