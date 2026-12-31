import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Plus, FolderKanban } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";
import { CreateProjectButton } from "./create-project-button";

async function getProjects(userId: string, role: string) {
  if (role === "ADMIN") {
    return prisma.project.findMany({
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true } } } },
        _count: { select: { designs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  if (role === "DESIGNER") {
    return prisma.project.findMany({
      where: { designerId: userId },
      include: {
        designer: { select: { id: true, name: true, email: true } },
        clients: { include: { user: { select: { id: true, name: true } } } },
        _count: { select: { designs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  return prisma.project.findMany({
    where: { clients: { some: { userId } } },
    include: {
      designer: { select: { id: true, name: true, email: true } },
      clients: { include: { user: { select: { id: true, name: true } } } },
      _count: { select: { designs: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export default async function ProjectsPage() {
  const session = await auth();
  if (!session) return null;

  const projects = await getProjects(session.user.id, session.user.role);
  const canCreate = session.user.role !== "CLIENT";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 mt-1">{projects.length} project{projects.length !== 1 ? "s" : ""}</p>
        </div>
        {canCreate && <CreateProjectButton />}
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16">
          <FolderKanban className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-gray-900">No projects yet</h2>
          <p className="text-gray-500 mt-1">
            {canCreate ? "Create your first project to get started." : "You have not been added to any projects yet."}
          </p>
          {canCreate && (
            <div className="mt-4">
              <CreateProjectButton />
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link key={project.id} href={`/dashboard/projects/${project.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <div className="p-6 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-gray-900 leading-snug">{project.name}</h3>
                    <Badge className={getStatusColor(project.status)}>
                      {getStatusLabel(project.status)}
                    </Badge>
                  </div>

                  {project.description && (
                    <p className="text-sm text-gray-500 line-clamp-2">{project.description}</p>
                  )}

                  <div className="flex items-center justify-between text-sm text-gray-500 mt-auto pt-3 border-t border-gray-100">
                    <span>{project._count.designs} design{project._count.designs !== 1 ? "s" : ""}</span>
                    <span>{formatDate(project.createdAt)}</span>
                  </div>

                  <div className="text-xs text-gray-400">
                    Designer: {project.designer.name ?? project.designer.email}
                    {" · "}{project.clients.length} client{project.clients.length !== 1 ? "s" : ""}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
