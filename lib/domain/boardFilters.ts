import type { ProjectStatus, SubitemStatus } from "@/lib/types";
import { COMPANY_LABELS, companyForOffice, type Company } from "./companies";
import { accountingOwnerId, findPayrollEntrySubitem } from "./payrollEntry";

// Pure board filtering/sorting logic, kept free of React so it can be unit-tested and
// reused without pulling in the Toolbar component (and its JSX) at import time.

export type SortKey = "position" | "name" | "code" | "company" | "lastUpdated" | "timeline";

/** Company label for sorting; projects without a known company sort last. */
function companySortLabel(office: string | null): string {
  const company = companyForOffice(office);
  return company ? COMPANY_LABELS[company] : "\uffff";
}

export interface BoardFilters {
  search: string;
  /** Matches the Certified Payroll Entry assignee (the board's Owner column). */
  ownerIds: string[];
  projectManagerIds: string[];
  projectDirectorIds: string[];
  /** Matches the Certified Payroll Entry status (the board's Status column). */
  payrollStatuses: SubitemStatus[];
  companies: Company[];
  hideCompleted: boolean;
  mineOnly: boolean;
  sort: SortKey;
  subitemStatuses: SubitemStatus[];
  subitemNames: string[];
  subitemOwnerIds: string[];
}

export const DEFAULT_FILTERS: BoardFilters = {
  search: "",
  ownerIds: [],
  projectManagerIds: [],
  projectDirectorIds: [],
  payrollStatuses: [],
  companies: [],
  hideCompleted: false,
  mineOnly: true,
  sort: "position",
  subitemStatuses: [],
  subitemNames: [],
  subitemOwnerIds: []
};

/** Filters chosen in the Filter dropdown (search, Only mine and sort are separate controls). */
export function countActiveFilters(filters: BoardFilters): number {
  return (
    filters.ownerIds.length +
    filters.projectManagerIds.length +
    filters.projectDirectorIds.length +
    filters.payrollStatuses.length +
    filters.companies.length +
    filters.subitemStatuses.length +
    filters.subitemNames.length +
    filters.subitemOwnerIds.length +
    (filters.hideCompleted ? 1 : 0)
  );
}

/** Clears every Filter-dropdown selection while keeping search, Only mine and sort. */
export function clearDropdownFilters(filters: BoardFilters): BoardFilters {
  return {
    ...DEFAULT_FILTERS,
    search: filters.search,
    mineOnly: filters.mineOnly,
    sort: filters.sort
  };
}

export function applyFilters<
  P extends {
    id: string;
    code: string;
    name: string;
    ownerId: string | null;
    projectManagerId: string | null;
    projectDirectorId: string | null;
    status: ProjectStatus;
    group: string;
    lastUpdatedAt: string;
    timelineStart: string | null;
    position: number;
    office: string | null;
  }
>(
  projects: P[],
  subitemsByProject: Record<string, { name: string; ownerId: string | null; status: string }[]>,
  filters: BoardFilters,
  meId: string | null
): P[] {
  let result = [...projects];

  if (filters.mineOnly && meId) {
    result = result.filter((p) => {
      if (p.ownerId === meId) return true;
      if (p.projectManagerId === meId) return true;
      if (p.projectDirectorId === meId) return true;
      const subs = subitemsByProject[p.id] ?? [];
      return subs.some((s) => s.ownerId === meId);
    });
  }
  if (filters.hideCompleted) {
    result = result.filter((p) => p.group !== "Completed");
  }
  if (filters.payrollStatuses.length > 0) {
    result = result.filter((p) => {
      const entry = findPayrollEntrySubitem(subitemsByProject[p.id] ?? []);
      return entry !== undefined && filters.payrollStatuses.includes(entry.status as SubitemStatus);
    });
  }
  if (filters.companies.length > 0) {
    result = result.filter((p) => {
      const company = companyForOffice(p.office);
      return company !== null && filters.companies.includes(company);
    });
  }
  if (filters.ownerIds.length > 0) {
    result = result.filter((p) => {
      const ownerId = accountingOwnerId(p, subitemsByProject[p.id] ?? []);
      return ownerId !== null && filters.ownerIds.includes(ownerId);
    });
  }
  if (filters.projectManagerIds.length > 0) {
    result = result.filter(
      (p) => p.projectManagerId && filters.projectManagerIds.includes(p.projectManagerId)
    );
  }
  if (filters.projectDirectorIds.length > 0) {
    result = result.filter(
      (p) => p.projectDirectorId && filters.projectDirectorIds.includes(p.projectDirectorId)
    );
  }

  const hasSubFilters =
    filters.subitemStatuses.length > 0 ||
    filters.subitemNames.length > 0 ||
    filters.subitemOwnerIds.length > 0;

  if (hasSubFilters) {
    result = result.filter((p) => {
      const subs = subitemsByProject[p.id] ?? [];
      return subs.some((s) => {
        if (filters.subitemStatuses.length > 0 && !filters.subitemStatuses.includes(s.status as SubitemStatus)) return false;
        if (filters.subitemNames.length > 0 && !filters.subitemNames.includes(s.name)) return false;
        if (filters.subitemOwnerIds.length > 0 && (!s.ownerId || !filters.subitemOwnerIds.includes(s.ownerId))) return false;
        return true;
      });
    });
  }

  if (filters.search.trim()) {
    const q = filters.search.toLowerCase();
    result = result.filter((p) => {
      if (p.code.toLowerCase().includes(q)) return true;
      if (p.name.toLowerCase().includes(q)) return true;
      const subs = subitemsByProject[p.id] ?? [];
      return subs.some((s) => s.name.toLowerCase().includes(q));
    });
  }

  const cmp = (a: P, b: P): number => {
    switch (filters.sort) {
      case "name":
        return a.name.localeCompare(b.name);
      case "code":
        return a.code.localeCompare(b.code);
      case "company":
        return (
          companySortLabel(a.office).localeCompare(companySortLabel(b.office)) || a.position - b.position
        );
      case "lastUpdated":
        return new Date(b.lastUpdatedAt).getTime() - new Date(a.lastUpdatedAt).getTime();
      case "timeline":
        return (a.timelineStart ?? "9").localeCompare(b.timelineStart ?? "9");
      case "position":
        return a.position - b.position;
      default: {
        const unhandled: never = filters.sort;
        throw new Error(`Unhandled sort key: ${unhandled}`);
      }
    }
  };
  result.sort(cmp);
  return result;
}
