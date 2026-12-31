import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const design = await prisma.design.findUnique({
    where: { id },
    include: {
      project: {
        include: {
          designer: { select: { id: true, name: true, email: true } },
          clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        },
      },
      comments: {
        include: { author: { select: { id: true, name: true, email: true, image: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
      revisions: { orderBy: { version: "desc" } },
    },
  });

  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Access check
  const isClient = design.project.clients.some((c) => c.userId === session.user.id);
  const isDesigner = design.project.designerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";

  if (!isClient && !isDesigner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(design);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "DESIGNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const design = await prisma.design.findUnique({
    where: { id },
    include: { project: true },
  });

  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (session.user.role === "DESIGNER" && design.project.designerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.design.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
