import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadFile } from "@/lib/cloudinary";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "DESIGNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const design = await prisma.design.findUnique({
    where: { id },
    include: {
      project: {
        include: {
          clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        },
      },
    },
  });

  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (session.user.role === "DESIGNER" && design.project.designerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const note = formData.get("note") as string | null;

    if (!file) return NextResponse.json({ error: "file is required" }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileType = file.type;

    const { url, publicId } = await uploadFile(buffer, {
      folder: `design-portal/projects/${design.projectId}/revisions`,
      resource_type: fileType.startsWith("image/") ? "image" : fileType === "application/pdf" ? "raw" : "auto",
    });

    const newVersion = design.version + 1;

    // Save old version to revisions
    await prisma.designRevision.create({
      data: {
        designId: id,
        fileUrl: design.fileUrl,
        fileType: design.fileType,
        publicId: design.publicId,
        version: design.version,
        note: note ?? undefined,
      },
    });

    // Update design to new version
    const updated = await prisma.design.update({
      where: { id },
      data: {
        fileUrl: url,
        fileType,
        publicId,
        version: newVersion,
        status: "PENDING",
      },
    });

    // Notify clients
    for (const pc of design.project.clients) {
      await prisma.notification.create({
        data: {
          userId: pc.user.id,
          title: "Design Revised",
          message: `${design.title} has been updated to version ${newVersion}`,
          type: "DESIGN_UPLOADED",
          link: `/dashboard/designs/${id}`,
        },
      });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Revision upload error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
