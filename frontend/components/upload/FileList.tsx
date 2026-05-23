"use client";
import { FileSpreadsheet, FileJson, FileCode, File, Trash2 } from "lucide-react";

interface UploadedFile {
  id: string;
  name: string;
  row_count?: number;
  column_count?: number;
  type?: string;
  error?: string;
}

interface Props {
  files: UploadedFile[];
  onDelete: (id: string) => void;
}

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "xlsx" || ext === "xls") return <FileSpreadsheet size={16} className="text-green-400" />;
  if (ext === "json") return <FileJson size={16} className="text-yellow-400" />;
  if (ext === "sql") return <FileCode size={16} className="text-purple-400" />;
  return <File size={16} className="text-blue-400" />;
}

export default function FileList({ files, onDelete }: Props) {
  if (!files.length) return null;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
        Uploaded Files ({files.length})
      </p>
      {files.map((f) => (
        <div
          key={f.id}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5"
          style={{ background: "var(--surface2)", border: "1px solid var(--border)" }}
        >
          <FileIcon name={f.name} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{f.name}</p>
            {f.error ? (
              <p className="text-xs text-red-400">{f.error}</p>
            ) : (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                {f.row_count?.toLocaleString()} rows · {f.column_count} columns
              </p>
            )}
          </div>
          <button
            onClick={() => onDelete(f.id)}
            className="p-1 rounded hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
