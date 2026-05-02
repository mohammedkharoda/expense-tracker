"use client";

import { useEffect, useRef, useState } from "react";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { CalcInput } from "@/components/ui/calc-input";
import { IconPickerPopover } from "@/components/ui/icon-picker-popover";
import { Field } from "@/components/ui/field";
import { useDashboardStore } from "@/store/dashboard";
import { evalExpr } from "@/utils/expr";
import { toDateInputValue } from "@/utils/date";
import type { CategoryIconKey } from "@/utils/icons";

export function EditTransactionModal({
  transactionId,
  onClose,
  onSave,
}: {
  transactionId: string;
  onClose: () => void;
  onSave: (id: string, input: { title: string; description?: string; amount: number; categoryId: string; accountId: string; tagIds: string[]; occurredOn: string; iconKey?: CategoryIconKey | null }) => void;
}) {
  const { accounts, categories, createTag, transactions, tags } = useDashboardStore();
  const transaction = transactions.find((t) => t.id === transactionId);
  const [tagInput, setTagInput] = useState("");
  const [pendingTagIds, setPendingTagIds] = useState<string[]>(transaction?.tagIds ?? []);
  const [editIconKey, setEditIconKey] = useState<"auto" | CategoryIconKey>(transaction?.iconKey ?? "auto");
  const [editAmountValue, setEditAmountValue] = useState(String(Math.abs(transaction?.amount ?? 0)));
  const [editDescription, setEditDescription] = useState(transaction?.description ?? "");
  const [editOccurredOn, setEditOccurredOn] = useState(transaction?.occurredOn ?? toDateInputValue(new Date()));
  const matchingCategories = categories.filter((c) => (transaction?.type === "income" ? c.kind === "income" : c.kind === "expense"));
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (!transaction) return null;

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave(transactionId, {
      title: String(form.get("title") || "Untitled"),
      description: editDescription.trim() || undefined,
      amount: evalExpr(editAmountValue),
      categoryId: String(form.get("categoryId") || matchingCategories[0]?.id),
      accountId: String(form.get("accountId") || accounts[0]?.id),
      tagIds: pendingTagIds,
      occurredOn: editOccurredOn,
      iconKey: editIconKey === "auto" ? null : editIconKey,
    });
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 grid place-items-center bg-ink-900/40 p-4 backdrop-blur-sm"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="animate-in fade-in zoom-in-95 w-full max-w-md rounded-xl border border-earth-200 bg-earth-50 p-5 shadow-xl dark:border-white/10 dark:bg-ink-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Edit transaction</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-ink-500 hover:bg-earth-100 hover:text-ink-950 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-50">
            <X size={18} />
          </button>
        </div>
        <form className="grid gap-3" onSubmit={handleSubmit}>
          <Field label="Title">
            <input className="form-control" name="title" defaultValue={transaction.title} required />
          </Field>
          <Field label="Description">
            <input className="form-control" placeholder="Optional note…" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
          </Field>
          <Field label="Amount">
            <CalcInput value={editAmountValue} onChange={setEditAmountValue} placeholder="0" />
          </Field>
          <Field label="Date">
            <DatePicker value={editOccurredOn} onChange={setEditOccurredOn} />
          </Field>
          <Field label="Category">
            <select className="form-control" name="categoryId" defaultValue={transaction.categoryId}>
              {matchingCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Account">
            <select className="form-control" name="accountId" defaultValue={transaction.accountId}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </Field>
          <div className="flex items-start gap-3">
            <div className="grid gap-1.5">
              <span className="text-xs font-medium text-ink-500 dark:text-stone-400">Icon</span>
              <IconPickerPopover value={editIconKey} onChange={setEditIconKey} />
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
                        <button type="button" onClick={() => setPendingTagIds((ids) => ids.filter((i) => i !== id))} className="ml-0.5 rounded-full hover:text-ink-950">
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
                  placeholder="work, travel…"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTag(); } }}
                />
                <Button type="button" size="sm" variant="secondary" disabled={!tagInput.trim()} onClick={handleAddTag}>
                  <Tag size={14} />
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tags.filter((t) => !pendingTagIds.includes(t.id)).map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setPendingTagIds((ids) => [...ids, tag.id])}
                      className="rounded-full border border-earth-200 px-2 py-0.5 text-[11px] text-ink-500 hover:border-moss-200 hover:text-ink-950 dark:border-white/10 dark:text-stone-400 dark:hover:text-stone-50"
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1">
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
