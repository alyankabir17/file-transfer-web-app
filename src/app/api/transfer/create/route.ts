import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { getUploadPresignedUrl } from "@/lib/storage";
import {
  generateAccessToken,
  generateStorageKey,
  getExpiryDate,
  MAX_TOTAL_SIZE,
  MAX_FILES,
} from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";

interface FileInfo {
  name: string;
  size: number;
  type: string;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResponse = rateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = await request.json();
    const { files, password, maxDownloads } = body as {
      files: FileInfo[];
      password?: string;
      maxDownloads?: number;
    };

    // Validate files array
    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: "At least one file is required" },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES} files per transfer` },
        { status: 400 }
      );
    }

    // Validate total size
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > MAX_TOTAL_SIZE) {
      return NextResponse.json(
        { error: `Total size exceeds 200MB limit` },
        { status: 400 }
      );
    }

    // Validate individual files
    for (const file of files) {
      if (!file.name || file.size <= 0) {
        return NextResponse.json(
          { error: "Invalid file information" },
          { status: 400 }
        );
      }
    }

    // Check auth
    const session = await getServerSession(authOptions);
    const isGuest = !session?.user?.id;

    // Hash password if provided
    let passwordHash: string | null = null;
    if (password && password.length > 0) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    // Generate access token
    const accessToken = generateAccessToken();

    // Compute expiry
    const expiresAt = getExpiryDate(isGuest);

    // Create transfer record
    const transfer = await prisma.transfer.create({
      data: {
        accessToken,
        userId: isGuest ? null : session!.user.id,
        isGuest,
        passwordHash,
        maxDownloads: maxDownloads && maxDownloads > 0 ? maxDownloads : 3,
        expiresAt,
      },
    });

    // Generate presigned URLs and file records
    const uploadUrls: { fileName: string; uploadUrl: string; storageKey: string }[] = [];

    for (const file of files) {
      const storageKey = generateStorageKey(transfer.id, file.name);
      const uploadUrl = await getUploadPresignedUrl(
        storageKey,
        file.type || "application/octet-stream"
      );

      // Create file record
      await prisma.file.create({
        data: {
          transferId: transfer.id,
          fileName: file.name,
          fileSize: BigInt(file.size),
          mimeType: file.type || "application/octet-stream",
          storageKey,
        },
      });

      uploadUrls.push({
        fileName: file.name,
        uploadUrl,
        storageKey,
      });
    }

    return NextResponse.json({
      transferId: transfer.id,
      accessToken,
      expiresAt: expiresAt.toISOString(),
      uploadUrls,
    });
  } catch (error) {
    console.error("Transfer creation error:", error);
    return NextResponse.json(
      { error: "Failed to create transfer" },
      { status: 500 }
    );
  }
}
