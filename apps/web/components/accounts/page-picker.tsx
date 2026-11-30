"use client";

import { completeConnect, connectChooseMany } from "@sparlby/sdk";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ConnectResult, PageChoice } from "@/lib/accounts";
import { browserApi, settle } from "@/lib/api/browser";
import { connectErrorCode } from "@/lib/accounts";

/*
 * P2-M1.5: a Facebook or Instagram sign-in that manages several Pages.
 * Allows connecting all Pages at once, selecting a subset, or picking an individual Page.
 */
export function PagePicker({
  code,
  choices,
  onDone,
}: {
  code: string;
  choices: PageChoice[];
  onDone: (result: ConnectResult) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(choices.map((c) => c.platform_account_id)),
  );
  const [pending, setPending] = useState<string | null>(null);

  const allSelected = choices.length > 0 && selected.size === choices.length;

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(choices.map((c) => c.platform_account_id)));
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function connectSelected(ids: string[]) {
    if (ids.length === 0) return;
    setPending(ids.length === 1 ? (ids[0] ?? "single") : "batch");

    // Use bulk choose endpoint when connecting multiple, or fallback to completeConnect if 1
    const r = await settle(
      connectChooseMany({
        client: browserApi,
        body: { connect_code: code, platform_account_ids: ids },
      }),
    );
    setPending(null);

    if (r.ok) {
      const items = r.data.data;
      if (items.length === 1 && items[0]) {
        const item = items[0];
        onDone({
          kind: item.outcome === "reconnected" ? "reconnected" : "connected",
          accountId: item.account_id,
        });
      } else {
        onDone({
          kind: "batch_connected",
          count: items.length,
          accountIds: items.map((i) => i.account_id),
        });
      }
    } else {
      onDone({
        kind: "error",
        code: connectErrorCode(r.error.code),
        message: r.error.message,
      });
    }
  }

  async function pickSingle(choice: PageChoice) {
    setPending(choice.platform_account_id);
    const r = await settle(
      completeConnect({
        client: browserApi,
        body: { connect_code: code, platform_account_id: choice.platform_account_id },
      }),
    );
    setPending(null);
    if (r.ok) {
      onDone({
        kind: r.data.outcome === "reconnected" ? "reconnected" : "connected",
        accountId: r.data.account_id,
      });
    } else {
      onDone({
        kind: "error",
        code: connectErrorCode(r.error.code),
        message: r.error.message,
      });
    }
  }

  return (
    <div className="mt-3 grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-primary cursor-pointer"
            checked={allSelected}
            onChange={toggleAll}
            disabled={pending !== null}
          />
          <span>{allSelected ? "Deselect all" : "Select all accounts"}</span>
        </label>

        <Button
          size="sm"
          variant="primary"
          disabled={pending !== null || selected.size === 0}
          onClick={() => void connectSelected(Array.from(selected))}
        >
          {pending === "batch"
            ? "Connecting accounts…"
            : selected.size === choices.length
              ? `Connect all (${choices.length})`
              : `Connect selected (${selected.size})`}
        </Button>
      </div>

      <ul className="grid gap-2" aria-label="Pages this sign-in manages">
        {choices.map((c) => {
          const isChecked = selected.has(c.platform_account_id);
          const isSinglePending = pending === c.platform_account_id;
          return (
            <li
              key={c.platform_account_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/40 p-2 hover:bg-surface-raised/40 transition-colors"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 truncate text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded accent-primary cursor-pointer"
                  checked={isChecked}
                  onChange={() => toggleOne(c.platform_account_id)}
                  disabled={pending !== null}
                />
                <span className="min-w-0 truncate">
                  <span className="font-medium text-fg">{c.display_name ?? c.handle}</span>
                  <span className="text-fg-subtle"> · @{c.handle}</span>
                  {c.account_type ? (
                    <span className="ml-1.5 rounded bg-surface-raised px-1.5 py-0.5 text-xs text-fg-muted">
                      {c.account_type}
                    </span>
                  ) : null}
                </span>
              </label>

              <Button
                size="sm"
                variant="ghost"
                disabled={pending !== null}
                onClick={() => void pickSingle(c)}
              >
                {isSinglePending ? "Connecting…" : `Connect ${c.display_name ?? c.handle}`}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
