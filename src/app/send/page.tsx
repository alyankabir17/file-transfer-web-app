"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import FileUploader from "@/components/FileUploader";
import ProgressBar from "@/components/ProgressBar";

interface UploadProgress {
  fileName: string;
  progress: number;
  status: "uploading" | "complete" | "error";
}

export default function SendPage() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState("");
  const [maxDownloads, setMaxDownloads] = useState(3);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [result, setResult] = useState<{
    accessToken: string;
    expiresAt: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Keyboard shortcut: U to focus
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "u" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
        e.preventDefault();
        document.getElementById("file-uploader-zone")?.click();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleUpload = useCallback(async () => {
    if (files.length === 0) return;
    setIsUploading(true);
    setError(null);

    try {
      // 1. Create transfer and get presigned URLs
      const createRes = await fetch("/api/transfer/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: files.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.type,
          })),
          password: password || undefined,
          maxDownloads,
        }),
      });

      if (!createRes.ok) {
        const data = await createRes.json();
        throw new Error(data.error || "Failed to create transfer");
      }

      const { accessToken, expiresAt, uploadUrls } = await createRes.json();

      // 2. Upload files to R2 via presigned URLs
      const progress: UploadProgress[] = files.map((f) => ({
        fileName: f.name,
        progress: 0,
        status: "uploading" as const,
      }));
      setUploadProgress([...progress]);

      const uploadPromises = files.map(async (file, index) => {
        const { uploadUrl } = uploadUrls[index];

        try {
          const xhr = new XMLHttpRequest();
          
          await new Promise<void>((resolve, reject) => {
            xhr.upload.addEventListener("progress", (e) => {
              if (e.lengthComputable) {
                progress[index] = {
                  ...progress[index],
                  progress: (e.loaded / e.total) * 100,
                };
                setUploadProgress([...progress]);
              }
            });

            xhr.addEventListener("load", () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                progress[index] = {
                  ...progress[index],
                  progress: 100,
                  status: "complete",
                };
                setUploadProgress([...progress]);
                resolve();
              } else {
                reject(new Error(`Upload failed: ${xhr.status}`));
              }
            });

            xhr.addEventListener("error", () => reject(new Error("Upload failed")));
            xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

            xhr.open("PUT", uploadUrl);
            xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
            xhr.send(file);
          });
        } catch (err) {
          progress[index] = {
            ...progress[index],
            status: "error",
          };
          setUploadProgress([...progress]);
          throw err;
        }
      });

      await Promise.all(uploadPromises);

      setResult({ accessToken, expiresAt });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }, [files, password, maxDownloads]);

  const shareUrl = result
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/receive?code=${result.accessToken}`
    : "";

  const copyToClipboard = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  // Success state
  if (result) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-950 rounded-full flex items-center justify-center mx-auto">
            <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold">Files uploaded!</h1>
          <p className="text-gray-500">Share the link or code below</p>
        </div>

        {/* Access Code */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-500 block mb-1">Access Code</label>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-gray-100 dark:bg-gray-800 px-4 py-3 rounded-lg text-lg font-mono font-bold tracking-wider">
                {result.accessToken}
              </code>
              <button
                onClick={() => copyToClipboard(result.accessToken)}
                className="px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-500 block mb-1">Share Link</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 bg-gray-100 dark:bg-gray-800 px-4 py-3 rounded-lg text-sm font-mono truncate"
              />
              <button
                onClick={() => copyToClipboard(shareUrl)}
                className="px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Copy
              </button>
            </div>
          </div>

          <p className="text-xs text-gray-400 text-center">
            Expires: {new Date(result.expiresAt).toLocaleString()}
          </p>
        </div>

        <button
          onClick={() => {
            setResult(null);
            setFiles([]);
            setUploadProgress([]);
            setPassword("");
          }}
          className="w-full py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Send more files
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold">Send Files</h1>
        <p className="text-gray-500">Upload files to generate a secure share link</p>
      </div>

      {/* File Uploader */}
      <div id="file-uploader-zone">
        <FileUploader onFilesSelected={setFiles} disabled={isUploading} />
      </div>

      {/* Options */}
      {files.length > 0 && !isUploading && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">Transfer Options</h3>

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-400 block mb-1">
              Password Protection (optional)
            </label>
            <input
              type="password"
              placeholder="Leave empty for no password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-400 block mb-1">
              Max Downloads
            </label>
            <select
              value={maxDownloads}
              onChange={(e) => setMaxDownloads(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {[1, 3, 5, 10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} download{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Upload Progress */}
      {isUploading && uploadProgress.length > 0 && (
        <div className="space-y-3">
          {uploadProgress.map((p, i) => (
            <ProgressBar key={i} fileName={p.fileName} progress={p.progress} status={p.status} />
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Upload Button */}
      {files.length > 0 && (
        <button
          onClick={handleUpload}
          disabled={isUploading}
          className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 dark:disabled:bg-blue-800 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
        >
          {isUploading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Uploading...
            </>
          ) : (
            <>
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload &amp; Generate Link
            </>
          )}
        </button>
      )}
    </div>
  );
}
