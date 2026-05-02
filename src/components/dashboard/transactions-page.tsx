"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CheckSquare2, ChevronDown, Download, Plus, Search, Square, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { CalcInput } from "@/components/ui/calc-input";
import { IconPickerPopover } from "@/components/ui/icon-picker-popover";
import { Field } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney } from "@/utils/currency";
import { toDateInputValue, formatMonthLabel } from "@/utils/date";
import { evalExpr } from "@/utils/expr";
import { downloadExcelWorkbook } from "@/utils/export";
import { useDashboardStore } from "@/store/dashboard";
import type { CategoryIconKey } from "@/utils/icons";
import type { Category, Transaction } from "@/types/expense";
import { TransactionRow } from "./transaction-row";
import { EditTransactionModal } from "./edit-transaction-modal";

export function TransactionsPage() {
  const { accounts, categories, createCategory, createTransaction, createTag, currency, deleteTransaction, updateTransaction, isAuthorized, tags, transactions } = useDashboardStore();
  const searchParams = useSearchParams();
  const requestedCategoryId = searchParams.get("categoryId");
  const requestedType = searchParams.get("type");
  const requestedCategory = categories.find((category) => category.id === requestedCategoryId);
  const [manualType, setManualType] = useState<Transaction["type"] | null>(null);
  const [manualCategoryId, setManualCategoryId] = useState<string | null>(null);
  const [manualAccountId, setManualAccountId] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [pendingTagIds, setPendingTagIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [txnIconKey, setTxnIconKey] = useState<"auto" | CategoryIconKey>("auto");
  const [amountValue, setAmountValue] = useState("");
  const [descriptionValue, setDescriptionValue] = useState("");
  const [dateValue, setDateValue] = useState(() => toDateInputValue(new Date()));
  const [exportCategoryId, setExportCategoryId] = useState<string>(() => requestedCategoryId ?? "__all__");
  const [isExporting, setIsExporting] = useState(false);
  const [sortOrder, setSortOrder] = useState<"date-asc" | "date-desc" | "amount-desc">("date-desc");
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [filterCategoryMenuOpen, setFilterCategoryMenuOpen] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState("");
  const [quickCategorySeparate, setQuickCategorySeparate] = useState(false);
  const [pendingCreatedCategoryName, setPendingCreatedCategoryName] = useState<string | null>(null);
  const exportMonth = toDateInputValue(new Date()).slice(0, 7);

  const sortedTransactions = useMemo(() => {
    const list = [...transactions];
    if (sortOrder === "date-asc") return list.sort((a, b) => a.occurredOn.localeCompare(b.occurredOn));
    if (sortOrder === "date-desc") return list.sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
    if (sortOrder === "amount-desc") return list.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    return list;
  }, [transactions, sortOrder]);

  const visibleTransactions = exportCategoryId === "__all__"
    ? sortedTransactions
    : sortedTransactions.filter((transaction) => transaction.categoryId === exportCategoryId);
  const visibleExpenseTotal = visibleTransactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const visibleIncomeTotal = visibleTransactions.filter((t) => t.type === "income").reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const visibleSeparateCount = visibleTransactions.filter((t) => categories.find((c) => c.id === t.categoryId)?.excludeFromTotals).length;
  const activeCategoryName = exportCategoryId === "__all__"
    ? "All categories"
    : categories.find((c) => c.id === exportCategoryId)?.name ?? "Category";

  const type = manualType ?? (requestedType === "expense" || requestedType === "income" || requestedType === "transfer" ? requestedType : requestedCategory?.kind ?? "expense");
  const matchingCategories = categories.filter((c) => (type === "transfer" ? true : c.kind === type));
  const selectedCategoryId =
    (manualCategoryId && matchingCategories.some((c) => c.id === manualCategoryId) ? manualCategoryId : null) ??
    (pendingCreatedCategoryName ? matchingCategories.find((category) => category.name.trim().toLowerCase() === pendingCreatedCategoryName)?.id ?? null : null) ??
    (requestedCategoryId && matchingCategories.some((c) => c.id === requestedCategoryId) ? requestedCategoryId : null) ??
    matchingCategories[0]?.id ??
    categories[0]?.id ??
    "";
  const selectedAccountId =
    (manualAccountId && accounts.some((account) => account.id === manualAccountId) ? manualAccountId : null) ??
    accounts[0]?.id ??
    "";
  const canCreate = isAuthorized && accounts.length > 0 && matchingCategories.length > 0;
  const typeOptions = [
    { value: "expense", label: "Expense" },
    { value: "income", label: "Income" },
    { value: "transfer", label: "Transfer" },
  ] as const;
  const sortOptions = [
    { value: "date-desc", label: "Newest first" },
    { value: "date-asc", label: "Oldest first" },
    { value: "amount-desc", label: "Highest amount" },
  ] as const;
  const filterCategoryOptions = [
    { value: "__all__", label: "All categories" },
    ...categories.map((category) => ({
      value: category.id,
      label: `${category.name}${category.excludeFromTotals ? " (separate)" : ""}`,
    })),
  ];

  function setOpenMenu(menu: "type" | "category" | "account" | "sort" | "filter" | null) {
    setTypeMenuOpen(menu === "type");
    setCategoryMenuOpen(menu === "category");
    setAccountMenuOpen(menu === "account");
    setSortMenuOpen(menu === "sort");
    setFilterCategoryMenuOpen(menu === "filter");
  }

  async function handleExportExcel() {
    try {
      setIsExporting(true);
      await downloadExcelWorkbook({
        categories,
        currency,
        reportMonth: "",
        transactions: visibleTransactions,
        filterCategoryId: exportCategoryId === "__all__" ? null : exportCategoryId,
        includeExcluded: true,
      });
      toast.success("Excel exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  }

  function handleAddTag() {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    const tag = createTag(trimmed);
    if (tag) {
      if (pendingTagIds.includes(tag.id)) {
        toast.error(`"${tag.name}" already added`);
      } else {
        setPendingTagIds((ids) => [...ids, tag.id]);
      }
    }
    setTagInput("");
  }

  function handleRemovePendingTag(tagId: string) {
    setPendingTagIds((ids) => ids.filter((id) => id !== tagId));
  }

  function handleQuickCategoryCreate() {
    if (!isAuthorized) return;
    if (type === "transfer") {
      toast.error("Switch to expense or income before creating a category.");
      return;
    }

    const trimmedName = quickCategoryName.trim();
    if (trimmedName.length < 2) {
      toast.error("Category name must be at least 2 characters.");
      return;
    }

    const createdCategory = createCategory({
      name: trimmedName,
      kind: type,
      excludeFromTotals: quickCategorySeparate,
      iconKey: null,
    });

    if (createdCategory) {
      setManualCategoryId(createdCategory.id);
      setPendingCreatedCategoryName(trimmedName.toLowerCase());
      setQuickCategoryName("");
      setQuickCategorySeparate(false);
      setOpenMenu(null);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreate || !isAuthorized) return;
    const form = new FormData(event.currentTarget);
    createTransaction({
      type,
      amount: evalExpr(amountValue),
      title: String(form.get("title") || "Untitled"),
      description: descriptionValue.trim() || undefined,
      categoryId: String(form.get("categoryId") || selectedCategoryId || categories[0]?.id),
      accountId: String(form.get("accountId") || selectedAccountId || accounts[0]?.id),
      tagIds: pendingTagIds,
      occurredOn: dateValue,
      iconKey: txnIconKey === "auto" ? null : txnIconKey,
    });
    event.currentTarget.reset();
    setManualType(null);
    setManualCategoryId(null);
    setManualAccountId(null);
    setAmountValue("");
    setDescriptionValue("");
    setDateValue(toDateInputValue(new Date()));
    setPendingTagIds([]);
    setTagInput("");
    setTxnIconKey("auto");
    setOpenMenu(null);
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === visibleTransactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleTransactions.map((t) => t.id)));
    }
  }

  if (exportCategoryId !== "__legacy__") {
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(360px,410px)_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-28 xl:self-start">
          <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/80 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
            <div className="border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.18),transparent_48%),linear-gradient(135deg,rgba(255,255,255,0.92),rgba(250,243,255,0.9))] px-5 py-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.22),transparent_44%),linear-gradient(135deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))]">
              <div className="inline-flex rounded-full border border-violet-200/80 bg-white/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
                Quick capture
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[1.55rem] font-semibold tracking-tight text-ink-950 dark:text-stone-50">New transaction</h2>
                  <p className="mt-1 max-w-sm text-sm leading-6 text-ink-500 dark:text-stone-400">
                    Capture spending as it happens with category, account, date, and tags in one calm workspace.
                  </p>
                </div>
                <div className="hidden rounded-2xl border border-white/80 bg-white/80 px-3 py-2 text-right shadow-sm sm:block dark:border-white/10 dark:bg-white/5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-400 dark:text-stone-500">Month</p>
                  <p className="mt-1 text-sm font-semibold text-ink-950 dark:text-stone-100">{formatMonthLabel(exportMonth)}</p>
                </div>
              </div>
            </div>

            <CardContent className="p-5">
              {categories.length ? (
                <form className="grid gap-4" onSubmit={handleSubmit}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Type">
                      <SelectPicker
                        disabled={!isAuthorized}
                        isOpen={typeMenuOpen}
                        onOpenChange={(open) => setOpenMenu(open ? "type" : null)}
                        onSelect={(value) => {
                          setManualType(value as Transaction["type"]);
                          setManualCategoryId(null);
                          setPendingCreatedCategoryName(null);
                          setOpenMenu(null);
                        }}
                        options={typeOptions}
                        selectedValue={type}
                        title="Choose type"
                      />
                    </Field>
                    <Field label="Date">
                      <DatePicker value={dateValue} onChange={setDateValue} disabled={!isAuthorized} />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
                    <Field label="Amount">
                      <CalcInput value={amountValue} onChange={setAmountValue} disabled={!isAuthorized} placeholder="0" />
                    </Field>
                    <Field label="Title">
                      <input className="form-control" disabled={!isAuthorized} name="title" placeholder="Dinner, train, salary" required />
                    </Field>
                  </div>

                  <Field label="Description">
                    <input className="form-control" disabled={!isAuthorized} placeholder="Optional note..." value={descriptionValue} onChange={(e) => setDescriptionValue(e.target.value)} />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Category">
                      <CategoryPicker
                        categories={matchingCategories}
                        disabled={!isAuthorized || matchingCategories.length === 0}
                        isOpen={categoryMenuOpen}
                        onCreateCategory={handleQuickCategoryCreate}
                        onOpenChange={(open) => setOpenMenu(open ? "category" : null)}
                        onQuickCategoryNameChange={setQuickCategoryName}
                        onQuickCategorySeparateChange={setQuickCategorySeparate}
                        onSelect={(categoryId) => {
                          setManualCategoryId(categoryId);
                          setPendingCreatedCategoryName(null);
                          setOpenMenu(null);
                        }}
                        quickCategoryName={quickCategoryName}
                        quickCategorySeparate={quickCategorySeparate}
                        selectedCategoryId={selectedCategoryId}
                        showQuickCreate={type !== "transfer"}
                      />
                    </Field>
                    <Field label="Account">
                      <AccountPicker
                        accounts={accounts}
                        disabled={!isAuthorized}
                        isOpen={accountMenuOpen}
                        onOpenChange={(open) => setOpenMenu(open ? "account" : null)}
                        onSelect={(accountId) => {
                          setManualAccountId(accountId);
                          setOpenMenu(null);
                        }}
                        selectedAccountId={selectedAccountId}
                      />
                    </Field>
                  </div>

                  <div className="grid gap-4 rounded-[28px] border border-stone-200/80 bg-[linear-gradient(180deg,rgba(249,245,255,0.9),rgba(255,255,255,0.92))] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-ink-950 dark:text-stone-100">Details</p>
                        <p className="mt-1 text-xs leading-5 text-ink-500 dark:text-stone-400">Personalize the entry so it stays easy to scan later.</p>
                      </div>
                      <div className="grid gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Icon</span>
                        <IconPickerPopover value={txnIconKey} onChange={setTxnIconKey} disabled={!isAuthorized} />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Tags</span>
                      {pendingTagIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {pendingTagIds.map((id) => {
                            const tag = tags.find((item) => item.id === id);
                            return tag ? (
                              <span key={id} className="flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-ink-700 shadow-sm ring-1 ring-stone-200/70 dark:bg-white/10 dark:text-stone-100 dark:ring-white/10">
                                <Tag size={10} />
                                {tag.name}
                                <button type="button" onClick={() => handleRemovePendingTag(id)} className="rounded-full hover:text-ink-950 dark:hover:text-white">
                                  <X size={10} />
                                </button>
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          className="form-control flex-1"
                          disabled={!isAuthorized}
                          placeholder="work, travel..."
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTag(); } }}
                        />
                        <Button type="button" size="sm" variant="secondary" disabled={!isAuthorized || !tagInput.trim()} onClick={handleAddTag} className="h-11 rounded-2xl px-4">
                          <Tag size={14} />
                        </Button>
                      </div>
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {tags.filter((t) => !pendingTagIds.includes(t.id)).map((tag) => (
                            <button
                              key={tag.id}
                              type="button"
                              disabled={!isAuthorized}
                              onClick={() => setPendingTagIds((ids) => [...ids, tag.id])}
                              className="rounded-full border border-stone-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-ink-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-300 dark:hover:border-violet-400/20 dark:hover:bg-violet-500/10 dark:hover:text-violet-200"
                            >
                              {tag.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <Button disabled={!canCreate} type="submit" className="h-12 rounded-2xl text-base shadow-[0_16px_36px_rgba(109,40,217,0.24)]">
                    <Plus size={18} />
                    Save transaction
                  </Button>
                </form>
              ) : (
                <EmptyState actionHref="/dashboard/categories" actionLabel="Create category" compact disabled={!isAuthorized} title="No categories" description="Add one before entering expenses." />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/80 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
          <CardHeader className="flex-col items-stretch gap-6 border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.14),transparent_35%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(250,245,255,0.9))] p-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.15),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_280px] xl:items-start">
              <div className="space-y-3">
                <div className="inline-flex rounded-full border border-rose-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-700 shadow-sm dark:border-rose-400/20 dark:bg-white/10 dark:text-rose-200">
                  Ledger
                </div>
                <div>
                  <CardTitle className="text-[1.7rem] tracking-tight">Transactions</CardTitle>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500 dark:text-stone-400">
                    Review the month at a glance, filter by category, and export cleanly when you need to share or reconcile.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 rounded-[26px] border border-white/80 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05] sm:min-w-[230px]">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">View</p>
                  <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">
                    {visibleTransactions.length} entries
                  </span>
                </div>
                <div>
                  <p className="text-base font-semibold text-ink-950 dark:text-stone-100">{activeCategoryName}</p>
                  <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">{formatMonthLabel(exportMonth)}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[24px] border border-rose-100 bg-white/80 p-4 shadow-sm dark:border-rose-400/10 dark:bg-white/[0.05]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-500 dark:text-rose-300">Spent</p>
                <p className="mt-3 text-2xl font-semibold text-ink-950 dark:text-stone-50">{formatMoney(visibleExpenseTotal, currency)}</p>
                <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Outgoing for the visible list</p>
              </div>
              <div className="rounded-[24px] border border-emerald-100 bg-white/80 p-4 shadow-sm dark:border-emerald-400/10 dark:bg-white/[0.05]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-300">Income</p>
                <p className="mt-3 text-2xl font-semibold text-ink-950 dark:text-stone-50">{formatMoney(visibleIncomeTotal, currency)}</p>
                <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Money flowing back in</p>
              </div>
              <div className="rounded-[24px] border border-amber-100 bg-white/80 p-4 shadow-sm dark:border-amber-400/10 dark:bg-white/[0.05]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">Separate</p>
                <p className="mt-3 text-2xl font-semibold text-ink-950 dark:text-stone-50">{visibleSeparateCount}</p>
                <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Entries kept outside totals</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto_auto_auto]">
              <SelectPicker
                buttonClassName="h-11 rounded-2xl text-sm"
                disabled={!isAuthorized}
                isOpen={sortMenuOpen}
                onOpenChange={(open) => setOpenMenu(open ? "sort" : null)}
                onSelect={(value) => {
                  setSortOrder(value as typeof sortOrder);
                  setOpenMenu(null);
                }}
                options={sortOptions}
                selectedValue={sortOrder}
                title="Sort transactions"
              />
              <SelectPicker
                buttonClassName="h-11 rounded-2xl text-sm"
                disabled={!isAuthorized}
                isOpen={filterCategoryMenuOpen}
                onOpenChange={(open) => setOpenMenu(open ? "filter" : null)}
                onSelect={(value) => {
                  setExportCategoryId(value);
                  setOpenMenu(null);
                }}
                options={filterCategoryOptions}
                selectedValue={exportCategoryId}
                title="Filter category"
              />
              <Button type="button" size="sm" variant="secondary" disabled={!isAuthorized || isExporting} onClick={handleExportExcel} className="h-11 rounded-2xl px-4">
                <Download size={15} />
                {isExporting ? "Exporting..." : "Excel"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!isAuthorized}
                onClick={toggleSelectAll}
                aria-label="Select all"
                className="h-11 w-11 rounded-2xl"
                title={selectedIds.size === visibleTransactions.length && visibleTransactions.length > 0 ? "Deselect all" : "Select all"}
              >
                {selectedIds.size === visibleTransactions.length && visibleTransactions.length > 0
                  ? <CheckSquare2 size={17} />
                  : <Square size={17} />}
              </Button>
              {selectedIds.size > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setBulkEditOpen(true)}
                  className="h-11 rounded-2xl px-4"
                >
                  Edit {selectedIds.size}
                </Button>
              )}
              <Button disabled={!isAuthorized} size="icon" variant="secondary" aria-label="Search transactions" className="h-11 w-11 rounded-2xl">
                <Search size={17} />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="max-h-[calc(100vh-14rem)] space-y-3 overflow-y-auto bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(245,239,250,0.38))] p-4 dark:bg-transparent">
            {visibleTransactions.length ? (
              visibleTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  selected={selectedIds.has(transaction.id)}
                  onSelect={isAuthorized ? () => toggleSelect(transaction.id) : undefined}
                  onDelete={() => deleteTransaction(transaction.id)}
                  onEdit={() => setEditingId(transaction.id)}
                />
              ))
            ) : (
              <div className="grid min-h-[280px] place-items-center rounded-[28px] border border-dashed border-stone-300/80 bg-white/55 p-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <div>
                  <p className="text-base font-semibold text-ink-950 dark:text-stone-100">No transactions in this view</p>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-ink-500 dark:text-stone-400">
                    Try another category filter, switch the sort, or add a fresh transaction from the panel on the left.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {editingId && (
          <EditTransactionModal
            transactionId={editingId}
            onClose={() => setEditingId(null)}
            onSave={(id, input) => { updateTransaction(id, input); setEditingId(null); }}
          />
        )}
        {bulkEditOpen && selectedIds.size > 0 && (
          <BulkEditModal
            transactionIds={Array.from(selectedIds)}
            onClose={() => setBulkEditOpen(false)}
            onDone={() => { setBulkEditOpen(false); setSelectedIds(new Set()); }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>New entry</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length ? (
            <form className="grid gap-3" onSubmit={handleSubmit}>
              <Field label="Type">
                <select className="form-control" disabled={!isAuthorized} value={type} onChange={(e) => { setManualType(e.target.value as Transaction["type"]); setManualCategoryId(null); }}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                  <option value="transfer">Transfer</option>
                </select>
              </Field>
              <Field label="Amount">
                <CalcInput value={amountValue} onChange={setAmountValue} disabled={!isAuthorized} placeholder="0" />
              </Field>
              <Field label="Title">
                <input className="form-control" disabled={!isAuthorized} name="title" placeholder="Hotel, lunch, salary" required />
              </Field>
              <Field label="Date">
                <DatePicker value={dateValue} onChange={setDateValue} disabled={!isAuthorized} />
              </Field>
              <Field label="Description">
                <input className="form-control" disabled={!isAuthorized} placeholder="Optional note…" value={descriptionValue} onChange={(e) => setDescriptionValue(e.target.value)} />
              </Field>
              <Field label="Category">
                <select className="form-control" disabled={!isAuthorized || matchingCategories.length === 0} name="categoryId" onChange={(e) => setManualCategoryId(e.target.value)} value={selectedCategoryId}>
                  {matchingCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}{c.excludeFromTotals ? " (separate)" : ""}</option>
                  ))}
                </select>
              </Field>
              <Field label="Account">
                <select className="form-control" disabled={!isAuthorized} name="accountId">
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </Field>
              <div className="flex items-start gap-3">
                <div className="grid gap-1.5">
                  <span className="text-xs font-medium text-ink-500 dark:text-stone-400">Icon</span>
                  <IconPickerPopover value={txnIconKey} onChange={setTxnIconKey} disabled={!isAuthorized} />
                </div>
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <span className="text-xs font-medium text-ink-500 dark:text-stone-400">Tags</span>
                  {pendingTagIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pendingTagIds.map((id) => {
                        const tag = tags.find((t) => t.id === id);
                        return tag ? (
                          <span key={id} className="flex items-center gap-1 rounded-full bg-moss-100 px-2 py-0.5 text-xs font-medium text-moss-600 dark:bg-moss-100/15 dark:text-moss-100">
                            <Tag size={10} />
                            {tag.name}
                            <button type="button" onClick={() => handleRemovePendingTag(id)} className="ml-0.5 rounded-full hover:text-ink-950 dark:hover:text-stone-50">
                              <X size={10} />
                            </button>
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input className="form-control flex-1" disabled={!isAuthorized} placeholder="work, travel…" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTag(); } }} />
                    <Button type="button" size="sm" variant="secondary" disabled={!isAuthorized || !tagInput.trim()} onClick={handleAddTag}>
                      <Tag size={14} />
                    </Button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {tags.filter((t) => !pendingTagIds.includes(t.id)).map((tag) => (
                        <button key={tag.id} type="button" disabled={!isAuthorized} onClick={() => setPendingTagIds((ids) => [...ids, tag.id])} className="rounded-full border border-earth-200 px-2 py-0.5 text-[11px] text-ink-500 hover:border-moss-200 hover:text-ink-950 dark:border-white/10 dark:text-stone-400 dark:hover:text-stone-50">
                          {tag.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <Button disabled={!canCreate} type="submit">
                <Plus size={17} />
                Save
              </Button>
            </form>
          ) : (
            <EmptyState actionHref="/dashboard/categories" actionLabel="Create category" compact disabled={!isAuthorized} title="No categories" description="Add one before entering expenses." />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-wrap gap-y-2">
          <CardTitle>Transactions</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <select className="form-control h-9 text-sm" value={sortOrder} onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)} disabled={!isAuthorized} aria-label="Sort transactions">
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="amount-desc">Highest amount</option>
            </select>
            <select className="form-control h-9 text-sm" value={exportCategoryId} onChange={(e) => setExportCategoryId(e.target.value)} disabled={!isAuthorized}>
              <option value="__all__">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <Button type="button" size="sm" variant="secondary" disabled={!isAuthorized || isExporting} onClick={handleExportExcel}>
              <Download size={15} />
              {isExporting ? "..." : "Excel"}
            </Button>
            <Button disabled={!isAuthorized} size="icon" variant="secondary" aria-label="Search transactions">
              <Search size={17} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="max-h-[calc(100vh-12rem)] overflow-y-auto space-y-2">
          {sortedTransactions.length ? (
            sortedTransactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                onDelete={() => deleteTransaction(transaction.id)}
                onEdit={() => setEditingId(transaction.id)}
              />
            ))
          ) : (
            <p className="text-sm text-ink-500 dark:text-stone-400">0 transactions</p>
          )}
        </CardContent>
      </Card>

      {editingId && (
        <EditTransactionModal
          transactionId={editingId}
          onClose={() => setEditingId(null)}
          onSave={(id, input) => { updateTransaction(id, input); setEditingId(null); }}
        />
      )}
    </div>
  );
}

function BulkEditModal({
  transactionIds,
  onClose,
  onDone,
}: {
  transactionIds: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { accounts, categories, tags, createTag, updateTransaction, transactions } = useDashboardStore();
  const overlayRef = useRef<HTMLDivElement>(null);

  // Determine shared type so we show matching categories
  const selectedTxns = transactions.filter((t) => transactionIds.includes(t.id));
  const allSameType = selectedTxns.every((t) => t.type === selectedTxns[0]?.type);
  const sharedType = allSameType ? selectedTxns[0]?.type : null;
  const matchingCategories = sharedType
    ? categories.filter((c) => (sharedType === "income" ? c.kind === "income" : c.kind === "expense"))
    : categories;

  const [bulkCategoryId, setBulkCategoryId] = useState<string>("");
  const [bulkAccountId, setBulkAccountId] = useState<string>("");
  const [bulkDate, setBulkDate] = useState<string>("");
  const [bulkTagIds, setBulkTagIds] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function handleAddTag() {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    const tag = createTag(trimmed);
    if (tag && !bulkTagIds.includes(tag.id)) setBulkTagIds((ids) => [...ids, tag.id]);
    setTagInput("");
  }

  function handleApply() {
    const hasChanges = bulkCategoryId || bulkAccountId || bulkDate || bulkTagIds.length > 0;
    if (!hasChanges) { onClose(); return; }

    for (const txn of selectedTxns) {
      updateTransaction(txn.id, {
        title: txn.title,
        description: txn.description,
        amount: Math.abs(txn.amount),
        categoryId: bulkCategoryId || txn.categoryId,
        accountId: bulkAccountId || txn.accountId,
        occurredOn: bulkDate || txn.occurredOn,
        tagIds: bulkTagIds.length > 0 ? [...new Set([...txn.tagIds, ...bulkTagIds])] : txn.tagIds,
        iconKey: txn.iconKey,
      });
    }
    onDone();
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 grid place-items-center bg-ink-900/40 p-4 backdrop-blur-sm"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="animate-in fade-in zoom-in-95 w-full max-w-md overflow-hidden rounded-[28px] border border-white/70 bg-white/95 shadow-[0_32px_80px_rgba(72,38,111,0.22)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#1a1027]/98">
        <div className="border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.14),transparent_48%),linear-gradient(180deg,rgba(255,255,255,0.9),rgba(250,243,255,0.82))] px-5 py-4 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.2),transparent_44%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex rounded-full border border-violet-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
                Bulk edit
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-ink-950 dark:text-stone-50">
                Edit {transactionIds.length} transaction{transactionIds.length !== 1 ? "s" : ""}
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-ink-500 dark:text-stone-400">
                Only filled fields will be applied. Empty fields keep their original values.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 rounded-2xl border border-stone-200/80 bg-white/80 p-2 text-ink-500 shadow-sm transition hover:border-rose-200 hover:text-rose-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-400 dark:hover:text-rose-300"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <Field label="Category (optional)">
            <select
              className="form-control"
              value={bulkCategoryId}
              onChange={(e) => setBulkCategoryId(e.target.value)}
            >
              <option value="">— keep original —</option>
              {matchingCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.excludeFromTotals ? " (separate)" : ""}</option>
              ))}
            </select>
          </Field>

          <Field label="Account (optional)">
            <select
              className="form-control"
              value={bulkAccountId}
              onChange={(e) => setBulkAccountId(e.target.value)}
            >
              <option value="">— keep original —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </Field>

          <Field label="Date (optional)">
            <DatePicker value={bulkDate} onChange={setBulkDate} />
          </Field>

          <div className="grid gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Add tags (optional)</span>
            {bulkTagIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {bulkTagIds.map((id) => {
                  const tag = tags.find((t) => t.id === id);
                  return tag ? (
                    <span key={id} className="flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-ink-700 shadow-sm ring-1 ring-stone-200/70 dark:bg-white/10 dark:text-stone-100 dark:ring-white/10">
                      <Tag size={10} />
                      {tag.name}
                      <button type="button" onClick={() => setBulkTagIds((ids) => ids.filter((i) => i !== id))} className="rounded-full hover:text-rose-600">
                        <X size={10} />
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
            <div className="flex gap-2">
              <input
                className="form-control flex-1"
                placeholder="work, travel..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTag(); } }}
              />
              <Button type="button" size="sm" variant="secondary" disabled={!tagInput.trim()} onClick={handleAddTag} className="h-11 rounded-2xl px-4">
                <Tag size={14} />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.filter((t) => !bulkTagIds.includes(t.id)).map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => setBulkTagIds((ids) => [...ids, tag.id])}
                    className="rounded-full border border-stone-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-ink-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-300 dark:hover:border-violet-400/20 dark:hover:bg-violet-500/10 dark:hover:text-violet-200"
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="secondary" className="flex-1 rounded-2xl" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" className="flex-1 rounded-2xl" onClick={handleApply}>
              Apply to {transactionIds.length}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryPicker({
  categories,
  disabled,
  isOpen,
  onCreateCategory,
  onOpenChange,
  onQuickCategoryNameChange,
  onQuickCategorySeparateChange,
  onSelect,
  quickCategoryName,
  quickCategorySeparate,
  selectedCategoryId,
  showQuickCreate,
}: {
  categories: Category[];
  disabled: boolean;
  isOpen: boolean;
  onCreateCategory: () => void;
  onOpenChange: (open: boolean) => void;
  onQuickCategoryNameChange: (value: string) => void;
  onQuickCategorySeparateChange: (value: boolean) => void;
  onSelect: (categoryId: string) => void;
  quickCategoryName: string;
  quickCategorySeparate: boolean;
  selectedCategoryId: string;
  showQuickCreate: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedCategory = categories.find((category) => category.id === selectedCategoryId);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div className="relative min-w-0" ref={containerRef}>
      <input name="categoryId" type="hidden" value={selectedCategoryId} />
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpenChange(!isOpen)}
        className="form-control flex h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left disabled:cursor-not-allowed"
      >
        <span className="truncate text-sm text-ink-950 dark:text-stone-100">
          {selectedCategory ? `${selectedCategory.name}${selectedCategory.excludeFromTotals ? " (separate)" : ""}` : "Select category"}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-ink-400 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {!disabled ? (
        <PickerSurface
          footer={showQuickCreate ? (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Quick add</p>
              <div className="mt-3 grid gap-3">
                <input
                  className="form-control h-11"
                  placeholder="New category"
                  value={quickCategoryName}
                  onChange={(event) => onQuickCategoryNameChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      onCreateCategory();
                    }
                  }}
                />
                <Button type="button" size="sm" onClick={onCreateCategory} className="h-11 w-full rounded-2xl justify-center px-4">
                  <Plus size={14} />
                  Add new category
                </Button>
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-ink-500 dark:text-stone-400">
                <input
                  checked={quickCategorySeparate}
                  className="h-3.5 w-3.5 accent-ink-900 dark:accent-stone-100"
                  onChange={(event) => onQuickCategorySeparateChange(event.target.checked)}
                  type="checkbox"
                />
                Track this category separately
              </label>
            </>
          ) : null}
          isOpen={isOpen}
          onOpenChange={onOpenChange}
          title="Choose category"
        >
          {categories.map((category) => {
            const isSelected = category.id === selectedCategoryId;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelect(category.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left text-sm transition ${
                  isSelected
                    ? "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-100"
                    : "text-ink-700 hover:bg-stone-100/80 dark:text-stone-200 dark:hover:bg-white/5"
                }`}
              >
                <span className="truncate">
                  {category.name}
                  {category.excludeFromTotals ? " (separate)" : ""}
                </span>
                {isSelected ? <Check size={15} className="shrink-0" /> : null}
              </button>
            );
          })}
        </PickerSurface>
      ) : null}
    </div>
  );
}

function SelectPicker({
  buttonClassName,
  disabled,
  isOpen,
  onOpenChange,
  onSelect,
  options,
  selectedValue,
  title,
}: {
  buttonClassName?: string;
  disabled: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  selectedValue: string;
  title: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find((option) => option.value === selectedValue);
  const controlClassName = buttonClassName
    ? `form-control flex w-full items-center justify-between gap-3 rounded-2xl px-4 text-left disabled:cursor-not-allowed ${buttonClassName}`
    : "form-control flex h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left disabled:cursor-not-allowed";

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div className="relative min-w-0" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpenChange(!isOpen)}
        className={controlClassName}
      >
        <span className="truncate text-sm text-ink-950 dark:text-stone-100">
          {selectedOption?.label ?? title}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-ink-400 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {!disabled ? (
        <PickerSurface isOpen={isOpen} onOpenChange={onOpenChange} title={title}>
          {options.map((option) => {
            const isSelected = option.value === selectedValue;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelect(option.value)}
                className={`flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left text-sm transition ${
                  isSelected
                    ? "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-100"
                    : "text-ink-700 hover:bg-stone-100/80 dark:text-stone-200 dark:hover:bg-white/5"
                }`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected ? <Check size={15} className="shrink-0" /> : null}
              </button>
            );
          })}
        </PickerSurface>
      ) : null}
    </div>
  );
}

function AccountPicker({
  accounts,
  disabled,
  isOpen,
  onOpenChange,
  onSelect,
  selectedAccountId,
}: {
  accounts: { id: string; name: string }[];
  disabled: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (accountId: string) => void;
  selectedAccountId: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div className="relative min-w-0" ref={containerRef}>
      <input name="accountId" type="hidden" value={selectedAccountId} />
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpenChange(!isOpen)}
        className="form-control flex h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left disabled:cursor-not-allowed"
      >
        <span className="truncate text-sm text-ink-950 dark:text-stone-100">
          {selectedAccount?.name ?? "Select account"}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-ink-400 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {!disabled ? (
        <PickerSurface isOpen={isOpen} onOpenChange={onOpenChange} title="Choose account">
          {accounts.map((account) => {
            const isSelected = account.id === selectedAccountId;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => onSelect(account.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left text-sm transition ${
                  isSelected
                    ? "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-100"
                    : "text-ink-700 hover:bg-stone-100/80 dark:text-stone-200 dark:hover:bg-white/5"
                }`}
              >
                <span className="truncate">{account.name}</span>
                {isSelected ? <Check size={15} className="shrink-0" /> : null}
              </button>
            );
          })}
        </PickerSurface>
      ) : null}
    </div>
  );
}

function PickerSurface({
  children,
  footer,
  isOpen,
  onOpenChange,
  title,
}: {
  children: ReactNode;
  footer?: ReactNode;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
}) {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink-950/45 backdrop-blur-sm md:hidden" onClick={() => onOpenChange(false)} />
      <div className="fixed inset-x-3 bottom-3 z-50 md:hidden">
        <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[#1a1027]/98 shadow-[0_30px_80px_rgba(6,4,18,0.6)] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Select</p>
              <h3 className="text-sm font-semibold text-stone-100">{title}</h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-full border border-white/10 p-2 text-stone-400 transition hover:bg-white/5 hover:text-stone-100"
            >
              <X size={16} />
            </button>
          </div>
          <div className="max-h-[min(52vh,22rem)] overflow-y-auto p-2">{children}</div>
          {footer ? (
            <div className="border-t border-white/10 bg-white/[0.03] p-3">
              {footer}
            </div>
          ) : null}
        </div>
      </div>

      <div className="absolute left-0 right-0 top-[calc(100%+0.6rem)] z-40 hidden overflow-hidden rounded-[24px] border border-white/80 bg-white/95 shadow-[0_24px_54px_rgba(72,38,111,0.16)] backdrop-blur-2xl md:block dark:border-white/10 dark:bg-[#1a1027]/95">
        <div className="max-h-64 overflow-y-auto p-2">{children}</div>
        {footer ? (
          <div className="border-t border-stone-200/70 bg-[linear-gradient(180deg,rgba(250,245,255,0.82),rgba(255,255,255,0.92))] p-3 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
            {footer}
          </div>
        ) : null}
      </div>
    </>
  );
}
