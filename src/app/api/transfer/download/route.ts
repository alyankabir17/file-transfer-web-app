import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getDownloadPresignedUrl } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";

interface TransferFile {
  id: string;
  fileName: string;
  fileSize: bigint;
  mimeType: string | null;
  storageKey: string;
}

interface TransferWithFiles {
  id: string;
  accessToken: string;
  passwordHash: string | null;
  maxDownloads: number;
  downloadCount: number;
  expiresAt: Date;
  files: TransferFile[];
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { accessToken, password } = await request.json();

    if (!accessToken) {
      return NextResponse.json(
        { error: "Access token is required" },
        { status: 400 }
      );
    }

    // Find transfer
    const transfer: TransferWithFiles | null = await prisma.transfer.findUnique({
      where: { accessToken },
      include: { files: true },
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

    // Check password
    if (transfer.passwordHash) {
      if (!password) {
        return NextResponse.json(
          { error: "Password required", passwordRequired: true },
          { status: 401 }
        );
      }

      const isValid = await bcrypt.compare(password, transfer.passwordHash);
      if (!isValid) {
        return NextResponse.json(
          { error: "Incorrect password", passwordRequired: true },
          { status: 401 }
        );
      }
    }

    // Generate download URLs
    const downloadUrls = await Promise.all(
      transfer.files.map(async (file: TransferFile) => ({
        id: file.id,
        fileName: file.fileName,
        fileSize: file.fileSize.toString(),
        mimeType: file.mimeType,
        downloadUrl: await getDownloadPresignedUrl(file.storageKey, file.fileName),
      }))
    );

    // Increment download count
    await prisma.transfer.update({
      where: { id: transfer.id },
      data: { downloadCount: { increment: 1 } },
    });

    return NextResponse.json({
      files: downloadUrls,
      downloadCount: transfer.downloadCount + 1,
      maxDownloads: transfer.maxDownloads,
      expiresAt: transfer.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json(
      { error: "Failed to process download" },
      { status: 500 }
    );
  }
}
