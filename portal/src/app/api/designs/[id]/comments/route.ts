import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendCommentEmail } from "@/lib/email";

const schema = z.object({
  content: z.string().min(1).max(2000),
});

export async function POST(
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

  const isClient = design.project.clients.some((c) => c.userId === session.user.id);
  const isDesigner = design.project.designerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";

  if (!isClient && !isDesigner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { content } = schema.parse(body);

    const comment = await prisma.comment.create({
      data: { content, designId: id, authorId: session.user.id },
      include: { author: { select: { id: true, name: true, email: true, image: true, role: true } } },
    });

    // Notify and email relevant parties
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const designUrl = `${baseUrl}/dashboard/designs/${id}`;
    const commenterName = session.user.name ?? session.user.email;

    // If client commented → notify designer
    if (isClient || isAdmin) {
      await prisma.notification.create({
        data: {
          userId: design.project.designerId,
          title: "New comment",
          message: `${commenterName} commented on ${design.title}`,
          type: "COMMENT_ADDED",
          link: `/dashboard/designs/${id}`,
        },
      });

      await sendCommentEmail(
        design.project.designer.email,
        design.project.designer.name ?? "Designer",
        commenterName,
        design.title,
        content,
        designUrl
      );
    }

    // If designer commented → notify all clients
    if (isDesigner) {
      for (const pc of design.project.clients) {
        await prisma.notification.create({
          data: {
            userId: pc.user.id,
            title: "New comment from designer",
            message: `${commenterName} commented on ${design.title}`,
            type: "COMMENT_ADDED",
            link: `/dashboard/designs/${id}`,
          },
        });

        await sendCommentEmail(
          pc.user.email,
          pc.user.name ?? "Client",
          commenterName,
          design.title,
          content,
          designUrl
        );
      }
    }

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
