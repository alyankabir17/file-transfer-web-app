import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteObjects } from "@/lib/storage";

interface TransferWithFiles {
  id: string;
  files: { storageKey: string }[];
}

export async function GET(request: NextRequest) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Find expired transfers
    const expiredTransfers: TransferWithFiles[] = await prisma.transfer.findMany({
      where: {
        expiresAt: { lte: new Date() },
      },
      include: {
        files: {
          select: { storageKey: true },
        },
      },
    });

    if (expiredTransfers.length === 0) {
      return NextResponse.json({ message: "No expired transfers", deleted: 0 });
    }

    // Collect all storage keys
    const storageKeys = expiredTransfers.flatMap((t: TransferWithFiles) =>
      t.files.map((f: { storageKey: string }) => f.storageKey)
    );

    // Delete from R2
    if (storageKeys.length > 0) {
      await deleteObjects(storageKeys);
    }

    // Delete from database (cascade deletes files)
    const result = await prisma.transfer.deleteMany({
      where: {
        id: { in: expiredTransfers.map((t: TransferWithFiles) => t.id) },
      },
    });

    // Delete transfers where downloadCount >= maxDownloads (older than 1 hour)
    const maxedOut = await prisma.$executeRaw`
      DELETE FROM transfers 
      WHERE download_count >= max_downloads 
      AND created_at < NOW() - INTERVAL '1 hour'
    `;

    return NextResponse.json({
      message: "Cleanup completed",
      expiredDeleted: result.count,
      maxedOutDeleted: maxedOut,
      storageKeysRemoved: storageKeys.length,
    });
  } catch (error) {
    console.error("Cleanup error:", error);
    return NextResponse.json(
      { error: "Cleanup failed" },
      { status: 500 }
    );
  }
}
