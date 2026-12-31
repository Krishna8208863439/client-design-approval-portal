"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface Props {
  projectId: string;
}

export function UploadDesignButton({ projectId }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    const fd = new FormData();
    fd.append("title", title);
    fd.append("projectId", projectId);
    fd.append("file", file);
    if (description) fd.append("description", description);

    const res = await fetch("/api/designs", { method: "POST", body: fd });
    setLoading(false);

    if (res.ok) {
      toast("Design uploaded successfully", "success");
      setOpen(false);
      setTitle("");
      setDescription("");
      setFile(null);
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Upload failed", "error");
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Upload Design
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Design" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="design-title"
            label="Design title *"
            placeholder="Homepage Mockup v1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Textarea
            id="design-desc"
            label="Description"
            placeholder="Notes about this design..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {/* Drop zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              dragOver ? "border-indigo-400 bg-indigo-50" : "border-gray-300 hover:border-gray-400"
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            {file ? (
              <div>
                <p className="font-medium text-gray-900">{file.name}</p>
                <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            ) : (
              <div>
                <p className="text-gray-600">Drop a file here or <span className="text-indigo-600">browse</span></p>
                <p className="text-sm text-gray-400 mt-1">PNG, JPG, PDF, GIF up to 20MB</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex gap-3 pt-2">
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
