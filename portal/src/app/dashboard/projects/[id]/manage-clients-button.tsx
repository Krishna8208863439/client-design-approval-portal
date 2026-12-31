"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface Client {
  id: string;
  user: { id: string; name: string | null; email: string };
}

interface Props {
  projectId: string;
  clients: Client[];
}

export function ManageClientsButton({ projectId, clients: initialClients }: Props) {
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState(initialClients);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function addClient(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch(`/api/projects/${projectId}/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    setLoading(false);

    if (res.ok) {
      const data = await res.json();
      setClients((prev) => [...prev, { id: data.user.id + "-pc", user: data.user }]);
      setEmail("");
      toast("Client added", "success");
      router.refresh();
    } else {
      const data = await res.json();
      toast(data.error ?? "Failed to add client", "error");
    }
  }

  async function removeClient(userId: string) {
    const res = await fetch(`/api/projects/${projectId}/clients?userId=${userId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setClients((prev) => prev.filter((c) => c.user.id !== userId));
      toast("Client removed", "success");
      router.refresh();
    } else {
      toast("Failed to remove client", "error");
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Users className="h-4 w-4" /> Manage Clients
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Manage Clients">
        <div className="space-y-4">
          <form onSubmit={addClient} className="flex gap-2">
            <Input
              placeholder="client@example.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1"
            />
            <Button type="submit" loading={loading} size="md">
              Add
            </Button>
          </form>

          <div className="space-y-2">
            {clients.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No clients added yet</p>
            ) : (
              clients.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{c.user.name ?? c.user.email}</p>
                    <p className="text-xs text-gray-500">{c.user.email}</p>
                  </div>
                  <button
                    onClick={() => removeClient(c.user.id)}
                    className="text-red-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
