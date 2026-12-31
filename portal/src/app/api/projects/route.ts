import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createProjectSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  clientEmails: z.array(z.string().email()).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let projects;

  if (session.user.role === "ADMIN") {
    projects = await prisma.project.findMany({
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        designs: { select: { id: true, status: true } },
        _count: { select: { designs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  } else if (session.user.role === "DESIGNER") {
    projects = await prisma.project.findMany({
      where: { designerId: session.user.id },
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        designs: { select: { id: true, status: true } },
        _count: { select: { designs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  } else {
    // CLIENT
    projects = await prisma.project.findMany({
      where: {
        clients: { some: { userId: session.user.id } },
      },
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        designs: { select: { id: true, status: true } },
        _count: { select: { designs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "DESIGNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = createProjectSchema.parse(body);

    const project = await prisma.project.create({
      data: {
        name: data.name,
        description: data.description,
        designerId: session.user.id,
      },
    });

      // Add clients if provided
    if (data.clientEmails && data.clientEmails.length > 0) {
      const clientUsers = await prisma.user.findMany({
        where: { email: { in: data.clientEmails } },
      });

      for (const u of clientUsers) {
        await prisma.projectClient.upsert({
          where: { projectId_userId: { projectId: project.id, userId: u.id } },
          create: { projectId: project.id, userId: u.id },
          update: {},
        });
      }
    }

    const full = await prisma.project.findUnique({
      where: { id: project.id },
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { designs: true } },
      },
    });

    return NextResponse.json(full, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("Create project error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
