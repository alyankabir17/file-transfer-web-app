import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-12">
      {/* Hero */}
      <div className="text-center space-y-4 max-w-2xl">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
          Send files{" "}
          <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            securely
          </span>
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Share files with anyone using a link or code. Optional password protection,
          download limits, and auto-expiring transfers. No account required.
        </p>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-xl">
        <Link
          href="/send"
          className="group relative flex flex-col items-center gap-4 p-8 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all"
        >
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-950 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-semibold">Send Files</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Upload up to 10 files (200MB total)
            </p>
          </div>
        </Link>

        <Link
          href="/receive"
          className="group relative flex flex-col items-center gap-4 p-8 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 transition-all"
        >
          <div className="w-16 h-16 bg-purple-100 dark:bg-purple-950 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <svg className="h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-semibold">Receive Files</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Enter a code or use a share link
            </p>
          </div>
        </Link>
      </div>

      {/* Features */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 w-full max-w-2xl pt-8 border-t border-gray-200 dark:border-gray-800">
        {[
          { icon: "🔒", label: "End-to-end secure" },
          { icon: "⏱", label: "Auto-expiring" },
          { icon: "🔑", label: "Password protection" },
          { icon: "📊", label: "Download limits" },
        ].map((feature) => (
          <div key={feature.label} className="text-center space-y-1">
            <div className="text-2xl">{feature.icon}</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{feature.label}</p>
          </div>
        ))}
      </div>

      {/* Keyboard shortcut hint */}
      <p className="text-xs text-gray-400 hidden sm:block">
        Press <kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs font-mono">U</kbd> to open uploader
      </p>
    </div>
  );
}
