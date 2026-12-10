"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { importProject, type ImportProjectResult } from "@/lib/client/importProjectApi";

export function ImportProjectDialog({ onClose }: { onClose: () => void }) {
  const [projectNumber, setProjectNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportProjectResult | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectNumber.trim()) {
      setError("Enter a project number.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult(await importProject(projectNumber.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const imported = result && !result.skipped;

  // Portal to body so the sticky board headers cannot cover the dialog.
  return createPortal(
    <div
      className="fixed inset-0 z-[200] bg-slate-900/40 grid place-items-center p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-project-title"
        className="bg-white rounded-lg shadow-2xl w-full max-w-md p-6 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h2 id="import-project-title" className="text-base font-semibold text-brand-dark">
            Import project from GMS
          </h2>
          <button onClick={onClose} disabled={busy} className="text-slate-400 hover:text-slate-700" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {result ? (
          <div className="mt-3 text-sm">
            <p className={imported ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>
              {imported
                ? `${result.project?.code ?? projectNumber} ${result.created ? "imported" : "updated"}.`
                : (result.message ?? "Nothing was imported.")}
            </p>
            {imported && (
              <p className="text-xs text-slate-500 mt-2">
                No emails were sent. If you don&apos;t see it on the board, switch &quot;Only mine&quot; to
                &quot;Show all&quot;. Set the Director and any missing details on the row.
              </p>
            )}
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => {
                  setResult(null);
                  setProjectNumber("");
                }}
                className="btn-ghost text-sm"
              >
                Import another
              </button>
              <button onClick={onClose} className="btn-primary text-sm">
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="text-sm text-slate-500 mb-4">
              Pulls a prevailing-wage project that&apos;s in GMS but not on this board. No emails are sent.
            </p>
            <label htmlFor="import-project-number" className="text-xs font-medium text-slate-600 mb-1.5 block">
              Project number
            </label>
            <input
              id="import-project-number"
              autoFocus
              value={projectNumber}
              onChange={(e) => setProjectNumber(e.target.value)}
              placeholder="e.g. 03071-32-50"
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-brand"
            />
            <p className="text-xs text-red-600 mt-2 min-h-[1rem]">{error}</p>
            <div className="flex justify-end gap-2 mt-3">
              <button type="button" onClick={onClose} disabled={busy} className="btn-ghost text-sm disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="btn-primary text-sm disabled:opacity-50">
                {busy ? "Importing…" : "Import"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
