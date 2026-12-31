"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getRoleColor } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const { toast } = useToast();
  const [name, setName] = useState(session?.user.name ?? "");
  const [loading, setLoading] = useState(false);

  if (!session) return null;

  async function handleNameUpdate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch(`/api/users?id=${session!.user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    setLoading(false);

    if (res.ok) {
      await update({ name });
      toast("Name updated", "success");
    } else {
      toast("Failed to update name", "error");
    }
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="text-gray-500 mt-1">Manage your account settings</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-indigo-100 flex items-center justify-center">
              <span className="text-indigo-700 text-2xl font-bold">
                {(session.user.name ?? session.user.email).charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-lg">{session.user.name ?? "—"}</p>
              <p className="text-gray-500 text-sm">{session.user.email}</p>
              <Badge className={`mt-1 ${getRoleColor(session.user.role)}`}>
                {session.user.role.toLowerCase()}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleNameUpdate} className="space-y-4">
            <Input
              id="profile-name"
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              id="profile-email"
              label="Email address"
              value={session.user.email}
              disabled
              className="bg-gray-50"
            />
            <Button type="submit" loading={loading}>
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
