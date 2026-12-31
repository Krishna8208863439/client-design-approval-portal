import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Image } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";

export default async function DesignsPage() {
  const session = await auth();
  if (!session) return null;

  const where =
    session.user.role === "ADMIN"
      ? {}
      : { project: { designerId: session.user.id } };

  const designs = await prisma.design.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
      _count: { select: { comments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">All Designs</h1>
        <p className="text-gray-500 mt-1">{designs.length} design{designs.length !== 1 ? "s" : ""}</p>
      </div>

      {designs.length === 0 ? (
        <div className="text-center py-16">
          <Image className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No designs yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {designs.map((design) => (
            <Link key={design.id} href={`/dashboard/designs/${design.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-medium text-gray-900">{design.title}</h3>
                  <Badge className={getStatusColor(design.status)}>
                    {getStatusLabel(design.status)}
                  </Badge>
                </div>
                <p className="text-sm text-gray-500 mb-3">{design.project.name}</p>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>v{design.version} · {design._count.comments} comments</span>
                  <span>{formatDate(design.createdAt)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
