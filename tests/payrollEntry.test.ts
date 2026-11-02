import { describe, expect, it } from "vitest";
import {
  accountingOwnerId,
  findPayrollEntrySubitem,
  pinPayrollEntryFirst
} from "@/lib/domain/payrollEntry";
import {
  clearDropdownFilters,
  countActiveFilters,
  DEFAULT_FILTERS
} from "@/lib/domain/boardFilters";

const entry = { name: "Certified Payroll Entry", ownerId: "jill" };
const fringe = { name: "Fringe Benefit Statement", ownerId: "kailua" };
const setup = { name: "DAS Setup Sheet", ownerId: "pm" };

describe("pinPayrollEntryFirst", () => {
  it("moves Certified Payroll Entry to the top and keeps the rest in order", () => {
    expect(pinPayrollEntryFirst([setup, fringe, entry]).map((s) => s.name)).toEqual([
      "Certified Payroll Entry",
      "DAS Setup Sheet",
      "Fringe Benefit Statement"
    ]);
  });

  it("returns the list unchanged when the entry is already first or missing", () => {
    const alreadyFirst = [entry, setup];
    expect(pinPayrollEntryFirst(alreadyFirst)).toBe(alreadyFirst);
    const missing = [setup, fringe];
    expect(pinPayrollEntryFirst(missing)).toBe(missing);
  });
});

describe("accountingOwnerId", () => {
  it("uses the Certified Payroll Entry assignee", () => {
    expect(findPayrollEntrySubitem([setup, entry])).toBe(entry);
    expect(accountingOwnerId({ ownerId: "pm" }, [setup, entry])).toBe("jill");
  });

  it("is unassigned when the entry has no owner", () => {
    expect(accountingOwnerId({ ownerId: "pm" }, [{ ...entry, ownerId: null }])).toBeNull();
  });

  it("falls back to the stored owner when there is no entry row", () => {
    expect(accountingOwnerId({ ownerId: "pm" }, [setup])).toBe("pm");
  });
});

describe("Clear all filters", () => {
  it("counts every dropdown selection", () => {
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
    expect(
      countActiveFilters({ ...DEFAULT_FILTERS, companies: ["INC", "WEST"], payrollStatuses: ["Completed"], hideCompleted: true })
    ).toBe(4);
  });

  it("clears dropdown selections but keeps search, Only mine and sort", () => {
    const busy = {
      ...DEFAULT_FILTERS,
      search: "harbor",
      mineOnly: false,
      sort: "company" as const,
      companies: ["WEST" as const],
      ownerIds: ["u1"],
      subitemNames: ["Training Fund"]
    };
    const cleared = clearDropdownFilters(busy);
    expect(countActiveFilters(cleared)).toBe(0);
    expect(cleared).toMatchObject({ search: "harbor", mineOnly: false, sort: "company" });
  });
});
