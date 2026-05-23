"use client";
import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText } from "lucide-react";
import clsx from "clsx";

interface Props {
  onFiles: (files: File[]) => void;
  uploading?: boolean;
}

const ACCEPTED = {
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.ms-excel": [".xls"],
  "text/csv": [".csv"],
  "application/json": [".json"],
  "text/plain": [".sql", ".tsv"],
  "application/octet-stream": [".sql"],
};

export default function FileUpload({ onFiles, uploading }: Props) {
  const onDrop = useCallback((accepted: File[]) => { if (accepted.length) onFiles(accepted); }, [onFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    multiple: true,
    disabled: uploading,
  });

  return (
    <div
      {...getRootProps()}
      className={clsx(
        "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all",
        isDragActive ? "border-blue-500 bg-blue-500/10" : "border-gray-600 hover:border-blue-400 hover:bg-blue-500/5",
        uploading && "opacity-50 cursor-not-allowed"
      )}
    >
      <input {...getInputProps()} />
      <div className="p-3 rounded-full" style={{ background: "var(--surface2)" }}>
        <Upload size={24} className="text-blue-400" />
      </div>
      <div>
        <p className="font-medium text-sm">
          {isDragActive ? "Drop files here" : "Drag & drop or click to upload"}
        </p>
        <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
          Excel, CSV, JSON, SQL, TSV — multiple files supported
        </p>
      </div>
      {uploading && (
        <div className="flex items-center gap-2 text-xs text-blue-400">
          <div className="w-3 h-3 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
          Uploading…
        </div>
      )}
    </div>
  );
}
