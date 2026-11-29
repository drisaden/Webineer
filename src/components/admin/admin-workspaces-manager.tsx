"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";

export interface AdminWorkspaceItem {
  id: string;
  name: string;
  owner: string;
  members: number;
  webinars: number;
  plan: string;
  status: string;
}

export function AdminWorkspacesManager({
  initialWorkspaces,
  canManage,
}: {
  initialWorkspaces: AdminWorkspaceItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [plan, setPlan] = useState("FREE");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPlan, setEditPlan] = useState("FREE");
  const [editStatus, setEditStatus] = useState("ACTIVE");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, ownerUserId, plan }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not create workspace.");
      return;
    }
    setCreating(false);
    setName("");
    setOwnerUserId("");
    router.refresh();
  };

  const handleSave = async (id: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/workspaces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, plan: editPlan, status: editStatus }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not update workspace.");
      return;
    }
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/workspaces/${deleteTarget.id}`, { method: "DELETE" }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not delete workspace.");
      setDeleteTarget(null);
      return;
    }
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-primaryText">Workspaces</h2>
          <p className="text-sm text-secondaryText">Customer workspaces and their active usage</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge label={`${initialWorkspaces.length} total`} tone="info" />
          {canManage && (
            <Button type="button" size="sm" onClick={() => setCreating((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New workspace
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
        <form onSubmit={handleCreate} className="grid gap-3 border-b border-border bg-[#F7F9FC] p-5 md:grid-cols-[1fr_1fr_auto_auto]">
          <input required placeholder="Workspace name" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
          <input required placeholder="Owner user UUID" value={ownerUserId} onChange={(e) => setOwnerUserId(e.target.value)} className="input-field" />
          <select value={plan} onChange={(e) => setPlan(e.target.value)} className="input-field">
            <option value="FREE">FREE</option>
            <option value="STARTER">STARTER</option>
            <option value="PROFESSIONAL">PROFESSIONAL</option>
            <option value="BUSINESS">BUSINESS</option>
          </select>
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
              <th className="px-5 py-3 font-medium">Workspace</th>
              <th className="px-5 py-3 font-medium">Owner</th>
              <th className="px-5 py-3 font-medium">Members</th>
              <th className="px-5 py-3 font-medium">Webinars</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {canManage && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {initialWorkspaces.map((workspace) => {
              const isEditing = editingId === workspace.id;
              return (
                <tr key={workspace.id} className="border-t border-border">
                  <td className="px-5 py-4 font-medium text-primaryText">
                    {isEditing ? (
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      workspace.name
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{workspace.owner}</td>
                  <td className="px-5 py-4 text-secondaryText">{workspace.members}</td>
                  <td className="px-5 py-4 text-secondaryText">{workspace.webinars}</td>
                  <td className="px-5 py-4 text-secondaryText">
                    {isEditing ? (
                      <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)} className="input-field py-1.5 text-sm">
                        <option value="FREE">FREE</option>
                        <option value="STARTER">STARTER</option>
                        <option value="PROFESSIONAL">PROFESSIONAL</option>
                        <option value="BUSINESS">BUSINESS</option>
                      </select>
                    ) : (
                      workspace.plan
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {isEditing ? (
                      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="input-field py-1.5 text-sm">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                      </select>
                    ) : (
                      <Badge label={workspace.status} tone={workspace.status === "active" ? "success" : "warning"} />
                    )}
                  </td>
                  {canManage && (
                    <td className="px-5 py-4">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <Button type="button" size="sm" onClick={() => void handleSave(workspace.id)} disabled={busy}>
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
                              setEditingId(workspace.id);
                              setEditName(workspace.name);
                              setEditPlan(workspace.plan.toUpperCase());
                              setEditStatus(workspace.status === "deleted" ? "SUSPENDED" : workspace.status.toUpperCase());
                            }}
                            aria-label={`Edit ${workspace.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-primaryText hover:bg-[#EEF5FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: workspace.id, name: workspace.name })}
                            aria-label={`Delete ${workspace.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-[#B33A3A] hover:bg-[#FFF6F6]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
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
        open={Boolean(deleteTarget)}
        title="Delete workspace?"
        description={`This will suspend and archive "${deleteTarget?.name ?? "this workspace"}". The action is recorded in the audit log.`}
        confirmLabel="Delete workspace"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </Card>
  );
}
