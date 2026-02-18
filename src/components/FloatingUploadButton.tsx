"use client";

import Link from "next/link";

export default function FloatingUploadButton() {
  return (
    <Link
      href="/send"
      className="fixed bottom-6 right-6 sm:hidden z-50 w-14 h-14 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center transition-all active:scale-95"
      aria-label="Upload files"
    >
      <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
      </svg>
    </Link>
  );
}
