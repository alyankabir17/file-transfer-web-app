"use client";

import { useState } from "react";

interface TransferResultProps {
  accessToken: string;
  expiresAt: string;
}

export default function TransferResult({ accessToken, expiresAt }: TransferResultProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/receive?token=${accessToken}`
    : "";

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const expiryDate = new Date(expiresAt);
  const now = new Date();
  const diffMs = expiryDate.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);

  const expiryText =
    diffHours > 0
      ? `${diffHours}h ${diffMins % 60}m`
      : `${diffMins}m`;

  return (
    <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <svg className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="text-lg font-semibold text-green-700 dark:text-green-400">
          Transfer Ready!
        </h3>
      </div>

      {/* Access Code */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
          Access Code
        </label>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3 text-lg font-mono font-bold tracking-wider text-center">
            {accessToken}
          </code>
          <button
            onClick={() => copyToClipboard(accessToken)}
            className="px-4 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            title="Copy code"
          >
            {copied ? "✓" : "📋"}
          </button>
        </div>
      </div>

      {/* Share Link */}
      <div>
        <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
          Share Link
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm font-mono truncate"
          />
          <button
            onClick={() => copyToClipboard(shareUrl)}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm font-medium"
          >
            Copy Link
          </button>
        </div>
      </div>

      {/* Expiry */}
      <p className="text-sm text-gray-500 dark:text-gray-400">
        ⏱ Expires in {expiryText}
      </p>
    </div>
  );
}
