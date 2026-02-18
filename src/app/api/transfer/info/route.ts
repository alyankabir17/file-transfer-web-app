import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

interface FileInfo {
  id: string;
  fileName: string;
  fileSize: bigint;
  mimeType: string | null;
}

interface TransferInfo {
  id: string;
  passwordHash: string | null;
  maxDownloads: number;
  downloadCount: number;
  expiresAt: Date;
  isGuest: boolean;
  files: FileInfo[];
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { accessToken } = await request.json();

    if (!accessToken) {
      return NextResponse.json(
        { error: "Access token is required" },
        { status: 400 }
      );
    }

    const transfer: TransferInfo | null = await prisma.transfer.findUnique({
      where: { accessToken },
      include: {
        files: {
          select: {
            id: true,
            fileName: true,
            fileSize: true,
            mimeType: true,
          },
        },
      },
    });

    if (!transfer) {
      return NextResponse.json(
        { error: "Transfer not found" },
        { status: 404 }
      );
    }

    // Check expiration
    if (new Date() > transfer.expiresAt) {
      return NextResponse.json(
        { error: "This transfer has expired" },
        { status: 410 }
      );
    }

    // Check download limit
    if (transfer.downloadCount >= transfer.maxDownloads) {
      return NextResponse.json(
        { error: "Download limit reached" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      id: transfer.id,
      fileCount: transfer.files.length,
      files: transfer.files.map((f: FileInfo) => ({
        id: f.id,
        fileName: f.fileName,
        fileSize: f.fileSize.toString(),
        mimeType: f.mimeType,
      })),
      passwordProtected: !!transfer.passwordHash,
      downloadsRemaining: transfer.maxDownloads - transfer.downloadCount,
      expiresAt: transfer.expiresAt.toISOString(),
      isGuest: transfer.isGuest,
    });
  } catch (error) {
    console.error("Transfer info error:", error);
    return NextResponse.json(
      { error: "Failed to get transfer info" },
      { status: 500 }
    );
  }
}
