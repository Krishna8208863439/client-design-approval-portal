"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

interface Props {
  designId: string;
  currentStatus: string;
}

export function ApprovalActions({ designId, currentStatus }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  async function updateStatus(status: string) {
    setLoading(status);

    const res = await fetch(`/api/designs/${designId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    setLoading(null);

    if (res.ok) {
      const labels: Record<string, string> = {
        APPROVED: "Design approved",
        REJECTED: "Design rejected",
        REVISION_REQUESTED: "Revision requested",
      };
      toast(labels[status] ?? "Status updated", "success");
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Failed to update status", "error");
    }
  }

  return (
    <Card>
      <div className="p-5 space-y-3">
        <h3 className="font-semibold text-gray-900">Your Decision</h3>
        <p className="text-sm text-gray-500">Review the design and choose an action.</p>

        <div className="flex flex-col gap-2">
          <Button
            onClick={() => updateStatus("APPROVED")}
            loading={loading === "APPROVED"}
            disabled={loading !== null || currentStatus === "APPROVED"}
            className="w-full bg-green-600 hover:bg-green-700 focus:ring-green-500"
          >
            <CheckCircle className="h-4 w-4" />
            Approve
          </Button>

          <Button
            onClick={() => updateStatus("REVISION_REQUESTED")}
            loading={loading === "REVISION_REQUESTED"}
            disabled={loading !== null || currentStatus === "REVISION_REQUESTED"}
            variant="secondary"
            className="w-full border-yellow-300 text-yellow-700 hover:bg-yellow-50"
          >
            <RotateCcw className="h-4 w-4" />
            Request Revision
          </Button>

          <Button
            onClick={() => updateStatus("REJECTED")}
            loading={loading === "REJECTED"}
            disabled={loading !== null || currentStatus === "REJECTED"}
            variant="danger"
            className="w-full"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </Button>
        </div>
      </div>
    </Card>
  );
}
