"use client";

import {
  CircleCheckBig,
  Pencil,
  FileText,
  Lock,
  ShieldCheck,
  History,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// The activity / audit feed (design-guidelines §7.6). Reverse-chronological events with
// mono timestamps — the product's proof of integrity (golden rule #11: every edit and
// signature is an event with author + timestamp). Newest on top; freshly-appended events
// slide+fade in.

export interface AuditItem {
  id: string;
  actor: string | null;
  action: string; // sign_document | edit_field | generate_document | lock_spec | …
  target: string | null;
  detail?: unknown;
  ts: string; // ISO
  fresh?: boolean;
}

function shortTs(iso: string): string {
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function actorName(actor: string | null): string {
  if (!actor) return "System";
  if (actor === "agent") return "Agent";
  return actor.split(" — ")[0];
}

interface Rendered {
  Icon: LucideIcon;
  tone: "sign" | "edit" | "gen";
  body: React.ReactNode;
}

function render(item: AuditItem): Rendered {
  const who = actorName(item.actor);
  const target = item.target?.toUpperCase();
  const field =
    item.detail && typeof item.detail === "object" && "field" in item.detail
      ? String((item.detail as { field: unknown }).field)
      : null;

  switch (item.action) {
    case "sign_document":
      return {
        Icon: CircleCheckBig,
        tone: "sign",
        body: (
          <>
            <b>{who}</b> signed <b>{target}</b>
          </>
        ),
      };
    case "edit_field":
      return {
        Icon: Pencil,
        tone: "edit",
        body: (
          <>
            <b>{who}</b> edited <b>{target}</b>
            {field ? ` · ${field}` : ""}
          </>
        ),
      };
    case "generate_document":
      return {
        Icon: FileText,
        tone: "gen",
        body: (
          <>
            <b>Agent</b> drafted <b>{target}</b>
          </>
        ),
      };
    case "lock_spec":
      return {
        Icon: Lock,
        tone: "edit",
        body: (
          <>
            <b>{who}</b> locked the equipment spec
          </>
        ),
      };
    case "review_compliance":
      return {
        Icon: ShieldCheck,
        tone: "edit",
        body: (
          <>
            <b>Agent</b> reviewed <b>{target}</b> for compliance
          </>
        ),
      };
    case "export_document":
    case "export_binder":
      return {
        Icon: FileText,
        tone: "gen",
        body: (
          <>
            <b>{who}</b> exported {item.action === "export_binder" ? "the binder" : <b>{target}</b>}
          </>
        ),
      };
    default:
      return {
        Icon: History,
        tone: "gen",
        body: (
          <>
            <b>{who}</b> {item.action.replace(/_/g, " ")}
            {target ? ` ${target}` : ""}
          </>
        ),
      };
  }
}

const TONE: Record<Rendered["tone"], string> = {
  sign: "bg-signed-bg text-signed-fg",
  edit: "bg-active-bg text-active-fg",
  gen: "bg-locked-bg text-ink-muted",
};

export function AuditFeed({ items }: { items: AuditItem[] }) {
  if (items.length === 0) {
    return (
      <p className="px-1 py-1.5 text-[12.5px] text-ink-muted">
        No activity yet. Signatures and edits will appear here.
      </p>
    );
  }

  return (
    <div>
      {items.map((item) => {
        const { Icon, tone, body } = render(item);
        return (
          <div
            key={item.id}
            className={cn(
              "flex gap-2.5 border-b border-hairline px-1 py-2.5",
              item.fresh && "qf-slide-in",
            )}
          >
            <span
              className={cn("grid size-[26px] shrink-0 place-items-center rounded-[7px]", TONE[tone])}
              aria-hidden
            >
              <Icon className="size-[14px]" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] leading-snug text-ink">{body}</div>
              <span className="mono-id mt-0.5 block text-[10.5px] text-ink-muted">
                {shortTs(item.ts)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
