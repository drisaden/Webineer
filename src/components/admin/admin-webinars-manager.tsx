"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";

export interface AdminWebinarItem {
  id: string;
  title: string;
  workspace: string;
  type: string;
  status: string;
  registrations: number;
  paymentStatus: string;
}

export function AdminWebinarsManager({
  initialWebinars,
  canManage,
}: {
  initialWebinars: AdminWebinarItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [type, setType] = useState("LIVE");
  const [status, setStatus] = useState("DRAFT");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState("LIVE");
  const [editStatus, setEditStatus] = useState("DRAFT");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/webinars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, title, type, status }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not create webinar.");
      return;
    }
    setCreating(false);
    setTitle("");
    setOrganizationId("");
    router.refresh();
  };

  const handleSave = async (id: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/webinars/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle, type: editType, status: editStatus }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not update webinar.");
      return;
    }
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/webinars/${deleteTarget.id}`, { method: "DELETE" }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setError(body.error ?? "Could not delete webinar.");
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
          <h2 className="text-lg font-semibold text-primaryText">Webinars</h2>
          <p className="text-sm text-secondaryText">Platform-wide publish and moderation status</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge label={`${initialWebinars.length} monitored`} tone="info" />
          {canManage && (
            <Button type="button" size="sm" onClick={() => setCreating((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New webinar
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
        <form onSubmit={handleCreate} className="grid gap-3 border-b border-border bg-[#F7F9FC] p-5 md:grid-cols-[1fr_1fr_auto_auto_auto]">
          <input required placeholder="Webinar title" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
          <input required placeholder="Workspace UUID" value={organizationId} onChange={(e) => setOrganizationId(e.target.value)} className="input-field" />
          <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
            <option value="LIVE">LIVE</option>
            <option value="EVERGREEN">EVERGREEN</option>
            <option value="RECURRING">RECURRING</option>
            <option value="ON_DEMAND">ON_DEMAND</option>
            <option value="AUTOMATED">AUTOMATED</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
            <option value="DRAFT">DRAFT</option>
            <option value="SCHEDULED">SCHEDULED</option>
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
              <th className="px-5 py-3 font-medium">Title</th>
              <th className="px-5 py-3 font-medium">Workspace</th>
              <th className="px-5 py-3 font-medium">Type</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Registrations</th>
              <th className="px-5 py-3 font-medium">Payment</th>
              {canManage && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {initialWebinars.map((webinar) => {
              const isEditing = editingId === webinar.id;
              return (
                <tr key={webinar.id} className="border-t border-border">
                  <td className="px-5 py-4 font-medium text-primaryText">
                    {isEditing ? (
                      <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="input-field py-1.5 text-sm" />
                    ) : (
                      webinar.title
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{webinar.workspace}</td>
                  <td className="px-5 py-4 text-secondaryText">
                    {isEditing ? (
                      <select value={editType} onChange={(e) => setEditType(e.target.value)} className="input-field py-1.5 text-sm">
                        <option value="LIVE">LIVE</option>
                        <option value="EVERGREEN">EVERGREEN</option>
                        <option value="RECURRING">RECURRING</option>
                        <option value="ON_DEMAND">ON_DEMAND</option>
                        <option value="AUTOMATED">AUTOMATED</option>
                      </select>
                    ) : (
                      webinar.type
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {isEditing ? (
                      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="input-field py-1.5 text-sm">
                        <option value="DRAFT">DRAFT</option>
                        <option value="SCHEDULED">SCHEDULED</option>
                        <option value="LIVE">LIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="PAUSED">PAUSED</option>
                      </select>
                    ) : (
                      <Badge label={webinar.status} tone={webinar.status === "published" ? "success" : "warning"} />
                    )}
                  </td>
                  <td className="px-5 py-4 text-secondaryText">{webinar.registrations}</td>
                  <td className="px-5 py-4 text-secondaryText">{webinar.paymentStatus}</td>
                  {canManage && (
                    <td className="px-5 py-4">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <Button type="button" size="sm" onClick={() => void handleSave(webinar.id)} disabled={busy}>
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
                              setEditingId(webinar.id);
                              setEditTitle(webinar.title);
                              setEditType(webinar.type.toUpperCase());
                              setEditStatus(webinar.status.toUpperCase());
                            }}
                            aria-label={`Edit ${webinar.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-primaryText hover:bg-[#EEF5FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: webinar.id, title: webinar.title })}
                            aria-label={`Delete ${webinar.title}`}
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
        title="Delete webinar?"
        description={`This will archive and remove "${deleteTarget?.title ?? "this webinar"}" from public access. The action is recorded in the audit log.`}
        confirmLabel="Delete webinar"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </Card>
  );
}
