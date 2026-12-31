import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getRoleColor, formatDate } from "@/lib/utils";
import { Users } from "lucide-react";

export default async function UsersPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { projects: true, clientProjects: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const roleCounts = {
    ADMIN: users.filter((u) => u.role === "ADMIN").length,
    DESIGNER: users.filter((u) => u.role === "DESIGNER").length,
    CLIENT: users.filter((u) => u.role === "CLIENT").length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Users</h1>
        <p className="text-gray-500 mt-1">{users.length} total users</p>
      </div>

      {/* Role summary */}
      <div className="grid grid-cols-3 gap-4">
        {(["ADMIN", "DESIGNER", "CLIENT"] as const).map((role) => (
          <Card key={role}>
            <div className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-900">{roleCounts[role]}</p>
              <p className="text-sm text-gray-500 capitalize">{role.toLowerCase()}s</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Users table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">User</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Projects</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-900">{user.name ?? "—"}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge className={getRoleColor(user.role)}>{user.role.toLowerCase()}</Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {user.role === "DESIGNER" ? user._count.projects : user._count.clientProjects}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formatDate(user.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
