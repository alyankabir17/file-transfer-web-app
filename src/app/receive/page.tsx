"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { formatFileSize } from "@/lib/utils";

interface FileInfo {
  id: string;
  fileName: string;
  fileSize: string;
  mimeType: string | null;
  downloadUrl?: string;
}

interface TransferInfo {
  id: string;
  fileCount: number;
  files: FileInfo[];
  passwordProtected: boolean;
  downloadsRemaining: number;
  expiresAt: string;
  isGuest: boolean;
}

function ReceivePageContent() {
  const searchParams = useSearchParams();
  const codeFromUrl = searchParams.get("code") || "";

  const [accessCode, setAccessCode] = useState(codeFromUrl);
  const [password, setPassword] = useState("");
  const [transferInfo, setTransferInfo] = useState<TransferInfo | null>(null);
  const [downloadFiles, setDownloadFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  // Auto-fetch if code in URL
  useEffect(() => {
    if (codeFromUrl) {
      fetchTransferInfo(codeFromUrl);
    }
  }, [codeFromUrl]);

  const fetchTransferInfo = useCallback(async (code: string) => {
    setLoading(true);
    setError(null);
    setNeedsPassword(false);

    try {
      const res = await fetch("/api/transfer/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: code }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Transfer not found");
      }

      setTransferInfo(data);
      if (data.passwordProtected) {
        setNeedsPassword(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch transfer");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDownload = useCallback(async () => {
    if (!accessCode) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/transfer/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: accessCode,
          password: password || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.passwordRequired) {
          setNeedsPassword(true);
          setError("Incorrect password");
          setLoading(false);
          return;
        }
        throw new Error(data.error || "Download failed");
      }

      setDownloadFiles(data.files);
      setDownloaded(true);

      // Auto-download files
      for (const file of data.files) {
        const a = document.createElement("a");
        a.href = file.downloadUrl;
        a.download = file.fileName;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        // Small delay between downloads
        await new Promise((r) => setTimeout(r, 500));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setLoading(false);
    }
  }, [accessCode, password]);

  const handleLookup = useCallback(() => {
    if (accessCode.trim()) {
      fetchTransferInfo(accessCode.trim());
    }
  }, [accessCode, fetchTransferInfo]);

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold">Receive Files</h1>
        <p className="text-gray-500">Enter the access code to download files</p>
      </div>

      {/* Code Input */}
      {!transferInfo && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter access code..."
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLookup()}
              className="flex-1 px-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-center font-mono text-lg tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <button
              onClick={handleLookup}
              disabled={loading || !accessCode.trim()}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 dark:disabled:bg-blue-800 text-white rounded-xl font-medium transition-colors"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                "Go"
              )}
            </button>
          </div>
        </div>
      )}

      {/* Transfer Info */}
      {transferInfo && !downloaded && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Transfer Details</h3>
            <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400 rounded-full">
              {transferInfo.downloadsRemaining} downloads left
            </span>
          </div>

          {/* File list */}
          <div className="space-y-2">
            {transferInfo.files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg px-4 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <svg className="h-5 w-5 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="truncate text-sm font-medium">{file.fileName}</span>
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                  {formatFileSize(BigInt(file.fileSize))}
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-400">
            Expires: {new Date(transferInfo.expiresAt).toLocaleString()}
          </p>

          {/* Password input */}
          {needsPassword && (
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400 block mb-1">
                This transfer is password protected
              </label>
              <input
                type="password"
                placeholder="Enter password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleDownload()}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* Download button */}
          <button
            onClick={handleDownload}
            disabled={loading || (needsPassword && !password)}
            className="w-full py-3.5 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-300 dark:disabled:bg-purple-800 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Preparing...
              </>
            ) : (
              <>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download {transferInfo.fileCount} file{transferInfo.fileCount > 1 ? "s" : ""}
              </>
            )}
          </button>
        </div>
      )}

      {/* Download success */}
      {downloaded && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-950 rounded-full flex items-center justify-center mx-auto">
            <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="font-semibold text-lg">Download started!</h3>
          <p className="text-sm text-gray-500">
            {downloadFiles.length} file{downloadFiles.length > 1 ? "s are" : " is"} being downloaded.
          </p>

          {/* Manual download links */}
          <div className="space-y-2 pt-2">
            <p className="text-xs text-gray-400">If downloads didn&apos;t start automatically:</p>
            {downloadFiles.map((file) => (
              <a
                key={file.id}
                href={file.downloadUrl}
                download={file.fileName}
                className="block text-sm text-blue-500 hover:text-blue-600 underline"
              >
                {file.fileName}
              </a>
            ))}
          </div>

          <button
            onClick={() => {
              setTransferInfo(null);
              setDownloadFiles([]);
              setDownloaded(false);
              setAccessCode("");
              setPassword("");
            }}
            className="w-full py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors mt-4"
          >
            Receive another transfer
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
    </div>
  );
}

export default function ReceivePage() {
  return (
    <Suspense fallback={
      <div className="max-w-lg mx-auto text-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto" />
      </div>
    }>
      <ReceivePageContent />
    </Suspense>
  );
}
