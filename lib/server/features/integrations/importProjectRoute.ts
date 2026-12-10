import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateRequest } from "@/lib/server/routeAuth";
import { forbidden, hasFullBoardAccessAsync, isSimulatingBoardView } from "@/lib/server/access";
import { badRequest, parseJsonBody } from "@/lib/server/http";
import { isTimelineTrackedJobFromGms } from "@/lib/domain/gmsDas";
import type { GmsProjectInput } from "@/lib/domain/gmsProjectPayload";
import {
  fetchGmsDasStatus,
  type GmsDasStatusProject
} from "@/lib/server/integrations/gmsDasStatusClient";
import { upsertProjectFromGms } from "@/lib/server/features/integrations/gmsProjectsRoute";

const importRequestSchema = z.object({
  projectNumber: z.string().trim().min(1, "Enter a project number.").max(60)
});

function normalizeNumber(value: string): string {
  return value.trim().toLowerCase();
}

/** Maps a GMS status row to import input. A job GMS doesn't flag either way is treated as PW:
 * an admin is explicitly asking for it, and only a clear "not prevailing wage" blocks it. */
function toImportInput(row: GmsDasStatusProject): GmsProjectInput {
  const { projectManager, ...fields } = row;
  const input: GmsProjectInput = {
    ...fields,
    projectName: row.projectName?.trim() || row.projectNumber,
    projectManager:
      projectManager?.name && projectManager.email
        ? { name: projectManager.name, email: projectManager.email }
        : undefined,
    skipNotifications: true
  };
  if (isTimelineTrackedJobFromGms(input) === undefined) input.prevailingWage = true;
  return input;
}

/** POST /api/admin/import-project — body `{ projectNumber }`; board admins only. */
export async function importProjectFromGms(req: Request) {
  const user = await authenticateRequest();
  if (user instanceof Response) return user;
  if (!(await hasFullBoardAccessAsync(user))) return forbidden();
  if (await isSimulatingBoardView(user)) return forbidden("exit_view_as_to_edit");

  const parsed = importRequestSchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Enter a project number.");
  const { projectNumber } = parsed.data;

  let rows: GmsDasStatusProject[];
  try {
    rows = (await fetchGmsDasStatus({ projectNumber })).projects;
  } catch (err) {
    console.warn("GMS project lookup failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "gms_unavailable", message: "Couldn't reach GMS. Please try again in a minute." },
      { status: 502 }
    );
  }

  const row = rows.find((r) => normalizeNumber(r.projectNumber) === normalizeNumber(projectNumber));
  if (!row) {
    return NextResponse.json(
      {
        error: "not_found_in_gms",
        message: `GMS has no prevailing-wage project numbered ${projectNumber}. Check the number, or use Add project.`
      },
      { status: 404 }
    );
  }

  const result = await upsertProjectFromGms(toImportInput(row));
  return NextResponse.json(await result.json(), { status: result.status });
}
