import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.user.role === "ADMIN") {
    const [totalProjects, totalDesigns, totalUsers, pendingDesigns] = await Promise.all([
      prisma.project.count(),
      prisma.design.count(),
      prisma.user.count(),
      prisma.design.count({ where: { status: "PENDING" } }),
    ]);

    return NextResponse.json({ totalProjects, totalDesigns, totalUsers, pendingDesigns });
  }

  if (session.user.role === "DESIGNER") {
    const [totalProjects, totalDesigns, pendingDesigns, approvedDesigns] = await Promise.all([
      prisma.project.count({ where: { designerId: session.user.id } }),
      prisma.design.count({ where: { project: { designerId: session.user.id } } }),
      prisma.design.count({ where: { project: { designerId: session.user.id }, status: "PENDING" } }),
      prisma.design.count({ where: { project: { designerId: session.user.id }, status: "APPROVED" } }),
    ]);

    return NextResponse.json({ totalProjects, totalDesigns, pendingDesigns, approvedDesigns });
  }

  // CLIENT
  const [totalProjects, totalDesigns, pendingDesigns, approvedDesigns] = await Promise.all([
    prisma.project.count({ where: { clients: { some: { userId: session.user.id } } } }),
    prisma.design.count({ where: { project: { clients: { some: { userId: session.user.id } } } } }),
    prisma.design.count({ where: { project: { clients: { some: { userId: session.user.id } } }, status: "PENDING" } }),
    prisma.design.count({ where: { project: { clients: { some: { userId: session.user.id } } }, status: "APPROVED" } }),
  ]);

  return NextResponse.json({ totalProjects, totalDesigns, pendingDesigns, approvedDesigns });
}
