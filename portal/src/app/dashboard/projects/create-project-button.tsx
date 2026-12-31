"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function CreateProjectButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", clientEmails: "" });
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const emails = form.clientEmails
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        description: form.description || undefined,
        clientEmails: emails.length > 0 ? emails : undefined,
      }),
    });

    setLoading(false);

    if (res.ok) {
      toast("Project created successfully", "success");
      setOpen(false);
      setForm({ name: "", description: "", clientEmails: "" });
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Failed to create project", "error");
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> New Project
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Project">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="project-name"
            label="Project name *"
            placeholder="Brand Redesign 2026"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />

          <Textarea
            id="project-desc"
            label="Description"
            placeholder="Brief description of the project..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <Input
            id="client-emails"
            label="Client emails (comma-separated)"
            placeholder="client@example.com, another@example.com"
            value={form.clientEmails}
            onChange={(e) => setForm({ ...form, clientEmails: e.target.value })}
          />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" loading={loading} className="flex-1">
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
