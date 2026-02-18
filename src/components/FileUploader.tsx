"use client";

import { useCallback, useState, useRef } from "react";
import { formatFileSize, MAX_FILES, MAX_TOTAL_SIZE } from "@/lib/utils";

interface SelectedFile {
  file: File;
  id: string;
}

interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export default function FileUploader({ onFilesSelected, disabled }: FileUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalSize = selectedFiles.reduce((sum, sf) => sum + sf.file.size, 0);

  const addFiles = useCallback(
    (newFiles: FileList | File[]) => {
      setError(null);
      const filesArray = Array.from(newFiles);

      const combined = [...selectedFiles];
      for (const file of filesArray) {
        // Check duplicate
        if (combined.some((sf) => sf.file.name === file.name && sf.file.size === file.size)) {
          continue;
        }
        combined.push({ file, id: crypto.randomUUID() });
      }

      if (combined.length > MAX_FILES) {
        setError(`Maximum ${MAX_FILES} files per transfer`);
        return;
      }

      const newTotal = combined.reduce((sum, sf) => sum + sf.file.size, 0);
      if (newTotal > MAX_TOTAL_SIZE) {
        setError(`Total size exceeds 200MB limit`);
        return;
      }

      setSelectedFiles(combined);
      onFilesSelected(combined.map((sf) => sf.file));
    },
    [selectedFiles, onFilesSelected]
  );

  const removeFile = useCallback(
    (id: string) => {
      const updated = selectedFiles.filter((sf) => sf.id !== id);
      setSelectedFiles(updated);
      onFilesSelected(updated.map((sf) => sf.file));
      setError(null);
    },
    [selectedFiles, onFilesSelected]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files) {
        addFiles(e.dataTransfer.files);
      }
    },
    [addFiles]
  );

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer
          ${dragActive
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
            : "border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500"
          }
          ${disabled ? "opacity-50 pointer-events-none" : ""}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
          disabled={disabled}
        />
        <div className="space-y-2">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
            Drop files here or click to browse
          </p>
          <p className="text-sm text-gray-500">
            Up to {MAX_FILES} files · 200MB total
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* File List */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm text-gray-500">
            <span>{selectedFiles.length} file{selectedFiles.length > 1 ? "s" : ""} selected</span>
            <span>{formatFileSize(totalSize)} total</span>
          </div>
          <div className="space-y-1">
            {selectedFiles.map((sf) => (
              <div
                key={sf.id}
                className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg px-4 py-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <svg className="h-5 w-5 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="truncate text-sm font-medium text-gray-700 dark:text-gray-300">
                    {sf.file.name}
                  </span>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {formatFileSize(sf.file.size)}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(sf.id);
                  }}
                  disabled={disabled}
                  className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
