import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendApprovalStatusEmail } from "@/lib/email";

const schema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "REVISION_REQUESTED"]),
});

export async function PATCH(
  req: NextRequest,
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
    },
  });

  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Only clients assigned to this project can change status
  const isClient = design.project.clients.some((c) => c.userId === session.user.id);
  const isAdmin = session.user.role === "ADMIN";

  if (!isClient && !isAdmin) {
    return NextResponse.json({ error: "Forbidden — only clients can approve/reject" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { status } = schema.parse(body);

    const updated = await prisma.design.update({
      where: { id },
      data: { status },
    });

    // Notify designer
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const designUrl = `${baseUrl}/dashboard/designs/${id}`;

    const notifType =
      status === "APPROVED"
        ? ("DESIGN_APPROVED" as const)
        : status === "REJECTED"
        ? ("DESIGN_REJECTED" as const)
        : ("REVISION_REQUESTED" as const);

    const labels: Record<string, string> = {
      APPROVED: "approved",
      REJECTED: "rejected",
      REVISION_REQUESTED: "marked as revision requested",
    };

    await prisma.notification.create({
      data: {
        userId: design.project.designerId,
        title: `Design ${labels[status] ?? status}`,
        message: `${design.title} has been ${labels[status]} by a client`,
        type: notifType,
        link: `/dashboard/designs/${id}`,
      },
    });

    await sendApprovalStatusEmail(
      design.project.designer.email,
      design.project.designer.name ?? "Designer",
      design.title,
      status,
      designUrl
    );

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
