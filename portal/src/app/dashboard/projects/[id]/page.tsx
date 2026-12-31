import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";
import { UploadDesignButton } from "./upload-design-button";
import { ManageClientsButton } from "./manage-clients-button";
import { ChevronLeft, Image } from "lucide-react";

async function getProject(id: string, userId: string, role: string) {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      designer: { select: { id: true, name: true, email: true } },
      clients: { include: { user: { select: { id: true, name: true, email: true } } } },
      designs: {
        include: { _count: { select: { comments: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!project) return null;

  const isClient = project.clients.some((c) => c.userId === userId);
  const isDesigner = project.designerId === userId;
  const isAdmin = role === "ADMIN";

  if (!isClient && !isDesigner && !isAdmin) return null;

  return { project, canUpload: isDesigner || isAdmin, canManageClients: isDesigner || isAdmin };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const result = await getProject(id, session.user.id, session.user.role);
  if (!result) notFound();

  const { project, canUpload, canManageClients } = result;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/dashboard/projects" className="hover:text-gray-900 flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" /> Projects
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{project.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <Badge className={getStatusColor(project.status)}>
              {getStatusLabel(project.status)}
            </Badge>
          </div>
          {project.description && (
            <p className="text-gray-500 mt-1">{project.description}</p>
          )}
          <p className="text-sm text-gray-400 mt-1">Created {formatDate(project.createdAt)}</p>
        </div>

        <div className="flex gap-2 flex-shrink-0">
          {canManageClients && <ManageClientsButton projectId={project.id} clients={project.clients} />}
          {canUpload && <UploadDesignButton projectId={project.id} />}
        </div>
      </div>

      {/* Team info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Designer</p>
            <p className="font-medium text-gray-900">{project.designer.name ?? project.designer.email}</p>
            <p className="text-sm text-gray-500">{project.designer.email}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
              Clients ({project.clients.length})
            </p>
            {project.clients.length === 0 ? (
              <p className="text-sm text-gray-400">No clients added yet</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {project.clients.map((c) => (
                  <span key={c.id} className="text-sm text-gray-700 bg-gray-100 rounded-full px-3 py-1">
                    {c.user.name ?? c.user.email}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Designs */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Designs ({project.designs.length})
        </h2>

        {project.designs.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <Image className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No designs uploaded yet.</p>
            {canUpload && (
              <p className="text-sm text-gray-400 mt-1">
                Use the &quot;Upload Design&quot; button above to add the first design.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.designs.map((design) => (
              <Link key={design.id} href={`/dashboard/designs/${design.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="font-medium text-gray-900">{design.title}</h3>
                      <Badge className={getStatusColor(design.status)}>
                        {getStatusLabel(design.status)}
                      </Badge>
                    </div>
                    {design.description && (
                      <p className="text-sm text-gray-500 line-clamp-2 mb-3">{design.description}</p>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>v{design.version} · {design._count.comments} comment{design._count.comments !== 1 ? "s" : ""}</span>
                      <span>{formatDate(design.createdAt)}</span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
