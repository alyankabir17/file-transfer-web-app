"use client";

interface ProgressBarProps {
  progress: number; // 0-100
  fileName?: string;
  status?: "uploading" | "complete" | "error";
}

export default function ProgressBar({ progress, fileName, status = "uploading" }: ProgressBarProps) {
  const barColor =
    status === "complete"
      ? "bg-green-500"
      : status === "error"
      ? "bg-red-500"
      : "bg-blue-500";

  return (
    <div className="space-y-1">
      {fileName && (
        <div className="flex justify-between items-center text-sm">
          <span className="truncate text-gray-700 dark:text-gray-300 font-medium">
            {fileName}
          </span>
          <span className="text-gray-500 flex-shrink-0 ml-2">
            {status === "complete" ? "✓" : status === "error" ? "✗" : `${Math.round(progress)}%`}
          </span>
        </div>
      )}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}
