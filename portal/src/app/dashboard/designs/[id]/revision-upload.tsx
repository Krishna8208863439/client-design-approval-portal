"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface Props {
  designId: string;
}

export function RevisionUpload({ designId }: Props) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    const fd = new FormData();
    fd.append("file", file);
    if (note) fd.append("note", note);

    const res = await fetch(`/api/designs/${designId}/revision`, {
      method: "POST",
      body: fd,
    });

    setLoading(false);

    if (res.ok) {
      toast("Revision uploaded. Status reset to Pending.", "success");
      setOpen(false);
      setFile(null);
      setNote("");
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Upload failed", "error");
    }
  }

  return (
    <>
      <Card>
        <div className="p-5 space-y-3">
          <h3 className="font-semibold text-gray-900">Upload Revision</h3>
          <p className="text-sm text-gray-500">Replace with an updated version. The current file will be saved in version history.</p>
          <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
            <RefreshCw className="h-4 w-4" /> Upload New Version
          </Button>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Revision">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="h-7 w-7 text-gray-400 mx-auto mb-2" />
            {file ? (
              <p className="font-medium text-gray-900">{file.name}</p>
            ) : (
              <p className="text-gray-500">Click to select file</p>
            )}
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <Textarea
            label="Revision note (optional)"
            placeholder="What changed in this version?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" loading={loading} disabled={!file} className="flex-1">
              Upload
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
