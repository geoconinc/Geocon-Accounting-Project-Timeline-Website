"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Search,
  Filter,
  ArrowUpDown,
  ChevronsDownUp,
  ChevronsUpDown,
  EyeOff,
  Download,
  X,
  User as UserIcon
} from "lucide-react";
import type { SubitemStatus, User } from "@/lib/types";
import { subColors, subLabel } from "./StatusCell";
import { Avatar } from "./Avatar";
import { usePopover } from "./Popover";
import { ImportProjectDialog } from "./ImportProjectDialog";
import { rosterDirectorPickerUsers, rosterPmPickerUsers } from "@/lib/domain/roleAssigneeRoster";
import { DEFAULT_SUBITEM_NAMES } from "@/lib/domain/projectDefaults";
import { COMPANIES, COMPANY_LABELS } from "@/lib/domain/companies";
import {
  applyFilters,
  clearDropdownFilters,
  countActiveFilters,
  DEFAULT_FILTERS,
  type BoardFilters,
  type SortKey
} from "@/lib/domain/boardFilters";

export { applyFilters, DEFAULT_FILTERS };
export type { BoardFilters, SortKey };

const SUBITEM_STATUSES: SubitemStatus[] = ["NotStarted", "InProgress", "Completed", "Missing", "NA"];

const SORT_OPTIONS: { k: SortKey; label: string }[] = [
  { k: "position", label: "Manual order" },
  { k: "name", label: "Project name (A→Z)" },
  { k: "code", label: "Project # (A→Z)" },
  { k: "company", label: "Company (A→Z)" },
  { k: "lastUpdated", label: "Last updated" },
  { k: "timeline", label: "Timeline start" }
];

/** Filter keys whose value is a multi-select list. */
type ListFilterKey = {
  [K in keyof BoardFilters]: BoardFilters[K] extends readonly unknown[] ? K : never;
}[keyof BoardFilters];

export function Toolbar({
  filters,
  onChange,
  users,
  allCollapsed,
  onSetAllExpanded,
  canImport
}: {
  filters: BoardFilters;
  onChange: (next: BoardFilters) => void;
  /** Already sorted for display. */
  users: User[];
  allCollapsed: boolean;
  onSetAllExpanded: (expanded: boolean) => void;
  /** Board admins can import a project from GMS by number. */
  canImport: boolean;
}) {
  const filterPop = usePopover();
  const sortPop = usePopover();
  const [filterTab, setFilterTab] = useState<"project" | "subitem">("project");
  const [importing, setImporting] = useState(false);

  const pmFilterUsers = useMemo(() => rosterPmPickerUsers(users), [users]);
  const directorFilterUsers = useMemo(() => rosterDirectorPickerUsers(users), [users]);

  const activeCount = countActiveFilters(filters);

  function update<K extends keyof BoardFilters>(key: K, value: BoardFilters[K]) {
    onChange({ ...filters, [key]: value });
  }

  function toggle<K extends ListFilterKey>(key: K, value: BoardFilters[K][number]) {
    const list = filters[key] as readonly BoardFilters[K][number][];
    const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
    update(key, next as BoardFilters[K]);
  }

  return (
    <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex items-center gap-2 flex-wrap shrink-0">
      <div className="relative flex-1 min-w-[220px] max-w-md">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={filters.search}
          onChange={(e) => update("search", e.target.value)}
          placeholder="Search projects, subitems, codes..."
          className="w-full pl-8 pr-8 py-1.5 text-sm border border-slate-200 rounded-md outline-none focus:ring-2 focus:ring-brand"
        />
        {filters.search && (
          <button
            onClick={() => update("search", "")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="relative" ref={filterPop.ref}>
        <button
          onClick={() => filterPop.setOpen((o) => !o)}
          className={`btn-ghost text-sm border ${
            activeCount ? "border-brand text-brand" : "border-slate-200 text-slate-600"
          }`}
        >
          <Filter size={14} /> Filter {activeCount > 0 && <span className="ml-1 bg-brand text-white text-[10px] rounded-full px-1.5">{activeCount}</span>}
        </button>
        {filterPop.open && (
          <div className="absolute z-30 top-full left-0 mt-1 w-80 bg-white border border-slate-200 rounded-md shadow-lg max-h-[min(560px,70vh)] overflow-hidden flex flex-col">
            <label
              className={`flex items-center gap-2 px-3 py-2 border-b border-slate-200 text-xs font-medium shrink-0 ${
                activeCount ? "cursor-pointer text-slate-700" : "text-slate-400"
              }`}
              title={activeCount ? "Uncheck every filter below" : "No filters selected"}
            >
              <input
                type="checkbox"
                checked={activeCount === 0}
                disabled={activeCount === 0}
                onChange={() => onChange(clearDropdownFilters(filters))}
              />
              Clear all
              {activeCount > 0 && <span className="text-slate-400 font-normal">({activeCount} selected)</span>}
            </label>
            <div className="flex border-b border-slate-200 shrink-0">
              {(["project", "subitem"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`flex-1 text-xs font-medium py-2 capitalize transition-colors ${
                    filterTab === tab
                      ? "text-brand border-b-2 border-brand"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="p-3 overflow-y-auto flex-1">
              {filterTab === "project" ? (
                <>
                  <FilterSection title="Status (Certified Payroll Entry)">
                    {SUBITEM_STATUSES.map((s) => (
                      <CheckboxRow
                        key={s}
                        checked={filters.payrollStatuses.includes(s)}
                        onToggle={() => toggle("payrollStatuses", s)}
                      >
                        <span className={`w-2.5 h-2.5 rounded ${subColors[s]}`} />
                        {subLabel[s]}
                      </CheckboxRow>
                    ))}
                  </FilterSection>
                  <FilterSection title="Company">
                    {COMPANIES.map((c) => (
                      <CheckboxRow key={c} checked={filters.companies.includes(c)} onToggle={() => toggle("companies", c)}>
                        {COMPANY_LABELS[c]}
                      </CheckboxRow>
                    ))}
                  </FilterSection>
                  <FilterSection title="Owner" scroll="max-h-40">
                    <UserCheckboxes
                      users={users}
                      selectedIds={filters.ownerIds}
                      onToggle={(id) => toggle("ownerIds", id)}
                      emptyText="No users yet."
                    />
                  </FilterSection>
                  <FilterSection title="Project manager" scroll="max-h-36">
                    <UserCheckboxes
                      users={pmFilterUsers}
                      selectedIds={filters.projectManagerIds}
                      onToggle={(id) => toggle("projectManagerIds", id)}
                      emptyText="No roster PMs in directory."
                    />
                  </FilterSection>
                  <FilterSection title="Project director" scroll="max-h-36">
                    <UserCheckboxes
                      users={directorFilterUsers}
                      selectedIds={filters.projectDirectorIds}
                      onToggle={(id) => toggle("projectDirectorIds", id)}
                      emptyText="No roster directors in directory."
                    />
                  </FilterSection>
                </>
              ) : (
                <>
                  <FilterSection title="Subitem status">
                    {SUBITEM_STATUSES.map((s) => (
                      <CheckboxRow
                        key={s}
                        checked={filters.subitemStatuses.includes(s)}
                        onToggle={() => toggle("subitemStatuses", s)}
                      >
                        <span className={`w-2.5 h-2.5 rounded ${subColors[s]}`} />
                        {subLabel[s]}
                      </CheckboxRow>
                    ))}
                  </FilterSection>
                  <FilterSection title="Subitem type" scroll="max-h-48">
                    {DEFAULT_SUBITEM_NAMES.map((name) => (
                      <CheckboxRow
                        key={name}
                        checked={filters.subitemNames.includes(name)}
                        onToggle={() => toggle("subitemNames", name)}
                      >
                        <span className="truncate">{name}</span>
                      </CheckboxRow>
                    ))}
                  </FilterSection>
                  <FilterSection title="Assigned to" scroll="max-h-40">
                    <UserCheckboxes
                      users={users}
                      selectedIds={filters.subitemOwnerIds}
                      onToggle={(id) => toggle("subitemOwnerIds", id)}
                      emptyText="No users yet."
                    />
                  </FilterSection>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <button
        onClick={() => update("mineOnly", !filters.mineOnly)}
        className={`btn-ghost text-sm border ${
          filters.mineOnly ? "border-brand text-brand" : "border-slate-200 text-slate-600"
        }`}
        title="Show only items assigned to you"
      >
        <UserIcon size={14} /> {filters.mineOnly ? "Only mine" : "Show all"}
      </button>

      <button
        onClick={() => update("hideCompleted", !filters.hideCompleted)}
        className={`btn-ghost text-sm border ${
          filters.hideCompleted
            ? "border-brand text-brand"
            : "border-slate-200 text-slate-600"
        }`}
        title="Hide projects in the Completed group"
      >
        <EyeOff size={14} /> {filters.hideCompleted ? "Show completed" : "Hide completed"}
      </button>

      <button
        onClick={() => onSetAllExpanded(allCollapsed)}
        className="btn-ghost text-sm border border-slate-200 text-slate-600"
        title={allCollapsed ? "Show subitems on every project" : "Hide subitems on every project"}
      >
        {allCollapsed ? <ChevronsUpDown size={14} /> : <ChevronsDownUp size={14} />}
        {allCollapsed ? "Expand all" : "Collapse all"}
      </button>

      {canImport && (
        <button
          onClick={() => setImporting(true)}
          className="btn-ghost text-sm border border-slate-200 text-slate-600"
          title="Bring over a prevailing-wage project from GMS by project number"
        >
          <Download size={14} /> Import project
        </button>
      )}
      {importing && <ImportProjectDialog onClose={() => setImporting(false)} />}

      <div className="relative" ref={sortPop.ref}>
        <button
          onClick={() => sortPop.setOpen((o) => !o)}
          className="btn-ghost text-sm border border-slate-200 text-slate-600"
        >
          <ArrowUpDown size={14} /> Sort
        </button>
        {sortPop.open && (
          <div className="absolute z-30 top-full right-0 mt-1 w-48 bg-white border border-slate-200 rounded-md shadow-lg py-1">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.k}
                onClick={() => {
                  update("sort", opt.k);
                  sortPop.setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 ${
                  filters.sort === opt.k ? "text-brand font-medium" : "text-slate-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterSection({
  title,
  scroll,
  children
}: {
  title: string;
  /** Tailwind max-height class for long lists. */
  scroll?: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">{title}</div>
      <div className={`flex flex-col gap-1 mb-3 ${scroll ? `${scroll} overflow-y-auto` : ""}`}>{children}</div>
    </>
  );
}

function CheckboxRow({
  checked,
  onToggle,
  children
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-xs cursor-pointer">
      <input type="checkbox" checked={checked} onChange={onToggle} />
      {children}
    </label>
  );
}

function UserCheckboxes({
  users,
  selectedIds,
  onToggle,
  emptyText
}: {
  users: User[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  emptyText: string;
}) {
  if (users.length === 0) return <span className="text-xs text-slate-400">{emptyText}</span>;
  return (
    <>
      {users.map((u) => (
        <CheckboxRow key={u.id} checked={selectedIds.includes(u.id)} onToggle={() => onToggle(u.id)}>
          <Avatar user={u} size={20} />
          <span className="truncate">{u.name}</span>
        </CheckboxRow>
      ))}
    </>
  );
}
