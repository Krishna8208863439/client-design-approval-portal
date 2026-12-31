import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadFile } from "@/lib/cloudinary";
import { sendDesignUploadedEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "DESIGNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const title = formData.get("title") as string;
    const description = formData.get("description") as string | null;
    const projectId = formData.get("projectId") as string;
    const file = formData.get("file") as File | null;

    if (!title || !projectId || !file) {
      return NextResponse.json({ error: "title, projectId and file are required" }, { status: 400 });
    }

    // Verify project access
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        clients: { include: { user: { select: { id: true, name: true, email: true } } } },
      },
    });

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    if (session.user.role === "DESIGNER" && project.designerId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Upload to Cloudinary
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileType = file.type;

    const { url, publicId } = await uploadFile(buffer, {
      folder: `design-portal/projects/${projectId}`,
      resource_type: fileType.startsWith("image/") ? "image" : fileType === "application/pdf" ? "raw" : "auto",
    });

    // Create design record
    const design = await prisma.design.create({
      data: {
        title,
        description: description ?? undefined,
        fileUrl: url,
        fileType,
        publicId,
        projectId,
      },
    });

    // Create notifications & send emails to clients
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const designUrl = `${baseUrl}/dashboard/designs/${design.id}`;

    for (const pc of project.clients) {
      await prisma.notification.create({
        data: {
          userId: pc.user.id,
          title: "New Design Available",
          message: `${title} has been uploaded to ${project.name}`,
          type: "DESIGN_UPLOADED",
          link: `/dashboard/designs/${design.id}`,
        },
      });

      await sendDesignUploadedEmail(
        pc.user.email,
        pc.user.name ?? "Client",
        project.name,
        title,
        designUrl
      );
    }

    return NextResponse.json(design, { status: 201 });
  } catch (error) {
    console.error("Upload design error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
