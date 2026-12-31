import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FolderKanban, Image, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";

async function getStats(userId: string, role: string) {
  if (role === "ADMIN") {
    const [projects, designs, users, pending] = await Promise.all([
      prisma.project.count(),
      prisma.design.count(),
      prisma.user.count(),
      prisma.design.count({ where: { status: "PENDING" } }),
    ]);
    return { projects, designs, users, pending };
  }

  if (role === "DESIGNER") {
    const [projects, designs, pending, approved] = await Promise.all([
      prisma.project.count({ where: { designerId: userId } }),
      prisma.design.count({ where: { project: { designerId: userId } } }),
      prisma.design.count({ where: { project: { designerId: userId }, status: "PENDING" } }),
      prisma.design.count({ where: { project: { designerId: userId }, status: "APPROVED" } }),
    ]);
    return { projects, designs, pending, approved };
  }

  const [projects, designs, pending, approved] = await Promise.all([
    prisma.project.count({ where: { clients: { some: { userId } } } }),
    prisma.design.count({ where: { project: { clients: { some: { userId } } } } }),
    prisma.design.count({ where: { project: { clients: { some: { userId } } }, status: "PENDING" } }),
    prisma.design.count({ where: { project: { clients: { some: { userId } } }, status: "APPROVED" } }),
  ]);
  return { projects, designs, pending, approved };
}

async function getRecentDesigns(userId: string, role: string) {
  const where =
    role === "ADMIN"
      ? {}
      : role === "DESIGNER"
      ? { project: { designerId: userId } }
      : { project: { clients: { some: { userId } } } };

  return prisma.design.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;

  const [stats, recentDesigns] = await Promise.all([
    getStats(session.user.id, session.user.role),
    getRecentDesigns(session.user.id, session.user.role),
  ]);

  const statCards = [
    {
      label: "Projects",
      value: stats.projects,
      icon: FolderKanban,
      color: "text-indigo-600 bg-indigo-50",
      href: "/dashboard/projects",
    },
    {
      label: "Total Designs",
      value: stats.designs,
      icon: Image,
      color: "text-blue-600 bg-blue-50",
      href: "/dashboard/projects",
    },
    {
      label: "Pending Review",
      value: stats.pending ?? 0,
      icon: Clock,
      color: "text-yellow-600 bg-yellow-50",
      href: "/dashboard/projects",
    },
    {
      label: session.user.role === "ADMIN" ? "Total Users" : "Approved",
      value: (session.user.role === "ADMIN" ? (stats as { users?: number }).users : (stats as { approved?: number }).approved) ?? 0,
      icon: CheckCircle,
      color: "text-green-600 bg-green-50",
      href: session.user.role === "ADMIN" ? "/dashboard/users" : "/dashboard/projects",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {session.user.name ?? session.user.email} 👋
        </h1>
        <p className="text-gray-500 mt-1">
          Here&apos;s what&apos;s happening with your projects.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.label} href={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center gap-4 py-5">
                <div className={`p-3 rounded-lg ${card.color}`}>
                  <card.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                  <p className="text-sm text-gray-500">{card.label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Recent Designs */}
      <Card>
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recent Designs</h2>
          <Link href="/dashboard/projects" className="text-sm text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="divide-y divide-gray-100">
          {recentDesigns.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              No designs yet.{" "}
              {session.user.role !== "CLIENT" && (
                <Link href="/dashboard/projects" className="text-indigo-600 hover:underline">
                  Create a project
                </Link>
              )}
            </div>
          ) : (
            recentDesigns.map((design) => (
              <Link
                key={design.id}
                href={`/dashboard/designs/${design.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-900">{design.title}</p>
                  <p className="text-sm text-gray-500">{design.project.name} · {formatDate(design.createdAt)}</p>
                </div>
                <Badge className={getStatusColor(design.status)}>
                  {getStatusLabel(design.status)}
                </Badge>
              </Link>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
