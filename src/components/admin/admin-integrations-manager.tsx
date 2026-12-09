"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PlatformIntegrationRecord } from "@/server/admin/integrations-store";
import { AdminConfirmDialog } from "./admin-confirm-dialog";

export function AdminIntegrationsManager({
  initialIntegrations,
  canManage,
}: {
  initialIntegrations: PlatformIntegrationRecord[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState("Local configuration");
  const [status, setStatus] = useState<PlatformIntegrationRecord["status"]>("configured");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editMode, setEditMode] = useState("");
  const [editStatus, setEditStatus] = useState<PlatformIntegrationRecord["status"]>("configured");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category, mode, status }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not add integration.");
      return;
    }
    setCreating(false);
    setName("");
    setCategory("");
    setMode("Local configuration");
    router.refresh();
  };

  const handleSave = async (id: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/integrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, category: editCategory, mode: editMode, status: editStatus }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not update integration.");
      return;
    }
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/integrations/${deleteTarget.id}`, { method: "DELETE" }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not delete integration.");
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
          <h2 className="text-lg font-semibold text-primaryText">Integrations</h2>
          <p className="text-sm text-secondaryText">
            Externally configured environment providers and locally persisted platform integrations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge label={`${initialIntegrations.length} providers`} tone="info" />
          {canManage && (
            <Button type="button" size="sm" onClick={() => setCreating((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> Add local integration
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
        <form onSubmit={handleCreate} className="grid gap-3 border-b border-border bg-[#F7F9FC] p-5 md:grid-cols-[1fr_1fr_1fr_auto_auto]">
          <input required placeholder="Provider name" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
          <input required placeholder="Category (e.g. CRM, Analytics)" value={category} onChange={(e) => setCategory(e.target.value)} className="input-field" />
          <input required placeholder="Mode / notes" value={mode} onChange={(e) => setMode(e.target.value)} className="input-field" />
          <select value={status} onChange={(e) => setStatus(e.target.value as PlatformIntegrationRecord["status"])} className="input-field">
            <option value="configured">configured</option>
            <option value="healthy">healthy</option>
            <option value="disabled">disabled</option>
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
              <th className="px-5 py-3 font-medium">Provider</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Source</th>
              <th className="px-5 py-3 font-medium">Mode</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Updated</th>
              {canManage && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {initialIntegrations.map((integration) => {
              const isEditing = editingId === integration.id;
              return (
                <tr key={integration.id} className="border-t border-border">
                  <td className="px-5 py-4 font-medium text-primaryText">
                    {isEditing ? (
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      integration.name
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">
                    {isEditing ? (
                      <input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      integration.category
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <Badge
                      label={integration.source === "external" ? "External (env)" : "Locally persisted"}
                      tone={integration.source === "external" ? "info" : "default"}
                    />
                  </td>
                  <td className="px-5 py-4 text-secondaryText">
                    {isEditing ? (
                      <input value={editMode} onChange={(e) => setEditMode(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      integration.mode
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {isEditing ? (
                      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as PlatformIntegrationRecord["status"])} className="input-field py-1.5 text-sm">
                        <option value="configured">configured</option>
                        <option value="healthy">healthy</option>
                        <option value="unavailable">unavailable</option>
                        <option value="disabled">disabled</option>
                      </select>
                    ) : (
                      <Badge label={integration.status} tone={integration.status === "healthy" || integration.status === "configured" ? "success" : "warning"} />
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{integration.lastSuccess}</td>
                  {canManage && (
                    <td className="px-5 py-4">
                      {!integration.editable ? (
                        <span className="text-xs text-secondaryText">Managed by env</span>
                      ) : isEditing ? (
                        <div className="flex gap-2">
                          <Button type="button" size="sm" onClick={() => void handleSave(integration.id)} disabled={busy}>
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
                              setEditingId(integration.id);
                              setEditName(integration.name);
                              setEditCategory(integration.category);
                              setEditMode(integration.mode);
                              setEditStatus(integration.status);
                            }}
                            aria-label={`Edit ${integration.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-primaryText hover:bg-[#EEF5FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: integration.id, name: integration.name })}
                            aria-label={`Delete ${integration.name}`}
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
        title="Delete local integration?"
        description={`This will remove "${deleteTarget?.name ?? "this integration"}" from locally persisted platform settings. This action is recorded in the audit log.`}
        confirmLabel="Delete integration"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </Card>
  );
}
