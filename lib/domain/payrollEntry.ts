import { CPR_SUBITEM_NAME } from "./projectDefaults";

/**
 * The "Certified Payroll Entry" checklist row drives the board's Status and Owner columns:
 * Status shows its status and Owner shows the accounting person assigned to it.
 */
export function findPayrollEntrySubitem<S extends { name: string }>(subitems: S[]): S | undefined {
  return subitems.find((s) => s.name === CPR_SUBITEM_NAME);
}

/** Certified Payroll Entry first, everything else in its existing order. */
export function pinPayrollEntryFirst<S extends { name: string }>(subitems: S[]): S[] {
  const index = subitems.findIndex((s) => s.name === CPR_SUBITEM_NAME);
  if (index <= 0) return subitems;
  return [subitems[index], ...subitems.slice(0, index), ...subitems.slice(index + 1)];
}

/**
 * Owner shown on the board: the Certified Payroll Entry assignee (null when unassigned).
 * Projects without that row (manually trimmed checklists) fall back to the stored owner.
 */
export function accountingOwnerId<S extends { name: string; ownerId: string | null }>(
  project: { ownerId: string | null },
  subitems: S[]
): string | null {
  const entry = findPayrollEntrySubitem(subitems);
  return entry ? entry.ownerId : project.ownerId;
}
