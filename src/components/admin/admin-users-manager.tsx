"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  status: string;
  workspaceCount: number;
  plan: string;
  lastActivity: string;
  role: string;
}

export function AdminUsersManager({
  initialUsers,
  canManage,
  canSuspend,
}: {
  initialUsers: AdminUserItem[];
  canManage: boolean;
  canSuspend: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState("ACTIVE");
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; label: string; kind: "delete" | "suspend" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, status: "ACTIVE" }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not create user.");
      return;
    }
    setCreating(false);
    setName("");
    setEmail("");
    router.refresh();
  };

  const handleSaveEdit = async (id: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(canManage ? { name: editName } : {}),
        ...(canManage || canSuspend ? { status: editStatus } : {}),
      }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not update user.");
      return;
    }
    setEditingId(null);
    router.refresh();
  };

  const handleConfirmDestructive = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    setError(null);
    const res =
      confirmTarget.kind === "delete"
        ? await fetch(`/api/admin/users/${confirmTarget.id}`, { method: "DELETE" }).catch(() => null)
        : await fetch(`/api/admin/users/${confirmTarget.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "SUSPENDED" }),
          }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Action failed.");
      setConfirmTarget(null);
      return;
    }
    setConfirmTarget(null);
    router.refresh();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-primaryText">Users</h2>
          <p className="text-sm text-secondaryText">Platform-wide user records and workspace access</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge label={`${initialUsers.length} users`} tone="info" />
          {canManage && (
            <Button type="button" size="sm" onClick={() => setCreating((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> Add user
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="border-b border-[#F5D7D7] bg-[#FFF6F6] px-5 py-3 text-sm text-[#B33A3A]">
          {error}
        </div>
      )}

      {creating && canManage && (
        <form onSubmit={handleCreate} className="grid gap-3 border-b border-border bg-[#F7F9FC] p-5 md:grid-cols-[1fr_1fr_auto]">
          <input
            required
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
          />
          <input
            required
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              Create
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#F7F9FC] text-secondaryText">
            <tr>
              <th className="px-5 py-3 font-medium">User</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Workspaces</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 font-medium">Last activity</th>
              {(canManage || canSuspend) && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {initialUsers.map((user) => {
              const isEditing = editingId === user.id;
              return (
                <tr key={user.id} className="border-t border-border">
                  <td className="px-5 py-4">
                    {isEditing && canManage ? (
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      <>
                        <div className="font-medium text-primaryText">{user.name}</div>
                        <div className="text-xs text-secondaryText">{user.role}</div>
                      </>
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{user.email}</td>
                  <td className="px-5 py-4">
                    {isEditing ? (
                      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="input-field py-1.5 text-sm">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="DEACTIVATED">DEACTIVATED</option>
                      </select>
                    ) : (
                      <Badge label={user.status} tone={user.status === "active" ? "success" : "warning"} />
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{user.workspaceCount}</td>
                  <td className="px-5 py-4 text-secondaryText">{user.plan}</td>
                  <td className="px-5 py-4 text-secondaryText">{user.lastActivity}</td>
                  {(canManage || canSuspend) && (
                    <td className="px-5 py-4">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <Button type="button" size="sm" onClick={() => void handleSaveEdit(user.id)} disabled={busy}>
                            Save
                          </Button>
                          <Button type="button" variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(user.id);
                              setEditName(user.name);
                              setEditStatus(user.status.toUpperCase());
                            }}
                            aria-label={`Edit ${user.email}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-primaryText hover:bg-[#EEF5FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget({ id: user.id, label: user.email, kind: "delete" })}
                              aria-label={`Delete ${user.email}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-[#B33A3A] hover:bg-[#FFF6F6]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AdminConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.kind === "delete" ? "Delete user?" : "Suspend user?"}
        description={`This will permanently ${confirmTarget?.kind === "delete" ? "remove" : "suspend"} ${confirmTarget?.label ?? "this user"}. This action is recorded in the audit log.`}
        confirmLabel={confirmTarget?.kind === "delete" ? "Delete user" : "Suspend user"}
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => void handleConfirmDestructive()}
      />
    </Card>
  );
}
