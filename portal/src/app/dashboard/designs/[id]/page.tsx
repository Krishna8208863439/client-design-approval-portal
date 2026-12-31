import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ChevronLeft, FileText, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getStatusColor, getStatusLabel, formatDateTime } from "@/lib/utils";
import { ApprovalActions } from "./approval-actions";
import { CommentSection } from "./comment-section";
import { RevisionUpload } from "./revision-upload";

export default async function DesignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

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
        include: {
          author: { select: { id: true, name: true, email: true, image: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      revisions: { orderBy: { version: "desc" } },
    },
  });

  if (!design) notFound();

  const isClient = design.project.clients.some((c) => c.userId === session.user.id);
  const isDesigner = design.project.designerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";

  if (!isClient && !isDesigner && !isAdmin) notFound();

  const isImage = design.fileType.startsWith("image/");
  const isPdf = design.fileType === "application/pdf";

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link
          href={`/dashboard/projects/${design.projectId}`}
          className="hover:text-gray-900 flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" /> {design.project.name}
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{design.title}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="xl:col-span-2 space-y-4">
          {/* Design preview */}
          <Card>
            <div className="p-6">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-900">{design.title}</h1>
                  {design.description && (
                    <p className="text-gray-500 mt-1">{design.description}</p>
                  )}
                </div>
                <Badge className={getStatusColor(design.status)}>
                  {getStatusLabel(design.status)}
                </Badge>
              </div>

              {/* File preview */}
              {isImage ? (
                <div className="relative w-full rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  <img
                    src={design.fileUrl}
                    alt={design.title}
                    className="w-full h-auto max-h-[600px] object-contain"
                  />
                </div>
              ) : isPdf ? (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="font-medium text-gray-900 mb-2">PDF Document</p>
                  <a
                    href={design.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-indigo-600 hover:underline"
                  >
                    Open PDF <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <a
                    href={design.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-indigo-600 hover:underline"
                  >
                    View file <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              )}

              <p className="text-xs text-gray-400 mt-3">
                Version {design.version} · Uploaded {formatDateTime(design.createdAt)}
              </p>
            </div>
          </Card>

          {/* Version history */}
          {design.revisions.length > 0 && (
            <Card>
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Version History</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {design.revisions.map((rev) => (
                  <div key={rev.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Version {rev.version}</p>
                      {rev.note && <p className="text-xs text-gray-500">{rev.note}</p>}
                    </div>
                    <a
                      href={rev.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Comments */}
          <CommentSection
            designId={id}
            comments={design.comments.map((c) => ({
              id: c.id,
              content: c.content,
              createdAt: c.createdAt.toISOString(),
              author: {
                id: c.author.id,
                name: c.author.name,
                email: c.author.email,
                image: c.author.image,
                role: c.author.role,
              },
            }))}
            currentUserId={session.user.id}
          />
        </div>

        {/* Sidebar actions */}
        <div className="space-y-4">
          {/* Approval actions — clients only */}
          {(isClient || isAdmin) && design.status !== "APPROVED" && (
            <ApprovalActions designId={id} currentStatus={design.status} />
          )}

          {/* Revision upload — designers only */}
          {(isDesigner || isAdmin) && (
            <RevisionUpload designId={id} />
          )}

          {/* Info card */}
          <Card>
            <div className="p-5 space-y-3">
              <h3 className="font-semibold text-gray-900">Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Project</span>
                  <Link href={`/dashboard/projects/${design.projectId}`} className="text-indigo-600 hover:underline">
                    {design.project.name}
                  </Link>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Designer</span>
                  <span className="text-gray-900">{design.project.designer.name ?? design.project.designer.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Version</span>
                  <span className="text-gray-900">{design.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Comments</span>
                  <span className="text-gray-900">{design.comments.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <Badge className={getStatusColor(design.status)}>
                    {getStatusLabel(design.status)}
                  </Badge>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
