"use client";

export interface ImportProjectResult {
  created?: boolean;
  /** Set when GMS says the job isn't prevailing wage / union, so nothing was imported. */
  skipped?: string;
  message?: string;
  project?: { id: string; code: string };
}

/** Imports a project from GMS by project number (board admins only). Throws a readable Error. */
export async function importProject(projectNumber: string): Promise<ImportProjectResult> {
  const res = await fetch("/api/admin/import-project", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ projectNumber })
  });
  let body: (ImportProjectResult & { error?: string }) | null = null;
  try {
    body = (await res.json()) as ImportProjectResult & { error?: string };
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok) {
    throw new Error(body?.message ?? `Import failed (${res.status}). Please try again.`);
  }
  return body ?? {};
}
