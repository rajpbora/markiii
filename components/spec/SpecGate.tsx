"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EQUIPMENT_SPEC_FIELDS,
  specGroupLabel,
  emptySpec,
  deriveFieldStatus,
  type EquipmentSpec,
  type SpecFieldKey,
  type SpecFieldMeta,
  type SpecFieldStatus,
  type SpecFieldStatusMap,
  type SpecGroup,
  type SourceRef,
  type Disambiguation,
} from "@/lib/schemas/equipmentSpec";
import { SpecFieldRow } from "./SpecFieldRow";
import { DisambiguationCard } from "./DisambiguationCard";
import { LockSpecBar } from "./LockSpecBar";

const AUTOSAVE_MS = 800;

interface InitialSpec {
  spec: EquipmentSpec;
  source_refs: SourceRef[];
  disambiguation: Disambiguation | null;
  brochure_url: string | null;
  field_status: SpecFieldStatusMap | null;
  status: "draft" | "locked";
  locked_by: string | null;
  /** Per-equipment spec fields (from the QualificationProfile). Drives the grid. */
  spec_fields?: SpecFieldMeta[];
}

export function SpecGate({
  runId,
  initial,
  gapsHref = (id) => `/gaps?run=${encodeURIComponent(id)}`,
}: {
  runId: string;
  initial: InitialSpec | null;
  /** Override wizard navigation (e.g. v2 routes). */
  gapsHref?: (runId: string) => string;
}) {
  const router = useRouter();
  const [specFields, setSpecFields] = useState<SpecFieldMeta[]>(
    initial?.spec_fields?.length ? initial.spec_fields : EQUIPMENT_SPEC_FIELDS,
  );
  const [spec, setSpec] = useState<EquipmentSpec>(initial?.spec ?? emptySpec());
  const [fieldStatus, setFieldStatus] = useState<SpecFieldStatusMap>(
    initial?.field_status ??
      (initial
        ? deriveFieldStatus({
            spec: initial.spec,
            source_refs: initial.source_refs,
            disambiguation: null,
            brochure_url: initial.brochure_url,
          })
        : ({} as SpecFieldStatusMap)),
  );
  const [sourceRefs, setSourceRefs] = useState<SourceRef[]>(initial?.source_refs ?? []);
  const [disambiguation, setDisambiguation] = useState<Disambiguation | null>(
    initial?.disambiguation ?? null,
  );
  const [brochureUrl, setBrochureUrl] = useState<string | null>(initial?.brochure_url ?? null);
  const [locked, setLocked] = useState(initial?.status === "locked");
  const [lockedBy, setLockedBy] = useState<string | null>(initial?.locked_by ?? null);

  const [discovering, setDiscovering] = useState(!initial);
  const [resolving, setResolving] = useState(false);
  const [locking, setLocking] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sourceNote, setSourceNote] = useState<string | null>(null);

  const dirtyRef = useRef(false);
  const saveInFlightRef = useRef(false);
  // Guards the mount-time discovery so a StrictMode double-invoke (dev) or remount
  // can't fire /api/discover-brochure twice — two concurrent discoveries generate two
  // profiles and race the persisted spec_fields (the verify field-set bug).
  const discoverStartedRef = useRef(false);
  const specRef = useRef(spec);
  const fieldStatusRef = useRef(fieldStatus);
  specRef.current = spec;
  fieldStatusRef.current = fieldStatus;

  // Kick off discovery on mount when no draft exists yet.
  useEffect(() => {
    if (initial || discoverStartedRef.current) return;
    discoverStartedRef.current = true;
    // NB: no per-run `cancelled` flag. The discoverStartedRef guard already prevents a
    // StrictMode double-invoke from firing two discoveries; cancelling on the (simulated)
    // cleanup would discard the only in-flight discovery's result and hang the spinner.
    (async () => {
      try {
        // If the intake step uploaded a brochure/manual, extract from that text
        // (Nebius, no web_search) instead of discovering online.
        const uploadedText =
          typeof window !== "undefined"
            ? window.sessionStorage.getItem(`qf-brochure-text-${runId}`) ?? undefined
            : undefined;
        const controller = new AbortController();
        const abortTimer = setTimeout(() => controller.abort(), 4 * 60 * 1000);
        const res = await fetch("/api/discover-brochure", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ runId, uploadedText }),
          signal: controller.signal,
        }).finally(() => clearTimeout(abortTimer));
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Discovery failed");
        } else {
          applyPayload(data);
          setSourceNote(sourceLabel(data.source));
          // Keep the brochure text in sessionStorage until the spec is locked: a pending
          // disambiguation answer re-extracts from THIS brochure's chosen column (see
          // resolveDisambiguation). It's cleared in lock() once the spec is final.
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Discovery failed");
      } finally {
        setDiscovering(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The discovery routes ensure the per-equipment QualificationProfile server-side and
  // return its spec_fields, so there's no separate client profile trigger anymore.
  function sourceLabel(source?: string | null): string | null {
    if (source === "fixture") return "offline (cached fixture)";
    if (source === "knowledge") return "model knowledge — verify with SME";
    if (source === "scaffold") return "no datasheet found — enter specs manually";
    return source ?? null;
  }

  function applyPayload(data: {
    spec: EquipmentSpec;
    source_refs: SourceRef[];
    disambiguation: Disambiguation | null;
    brochure_url: string | null;
    field_status?: SpecFieldStatusMap;
    spec_fields?: SpecFieldMeta[];
  }) {
    const fields = data.spec_fields?.length ? data.spec_fields : specFields;
    if (data.spec_fields?.length) setSpecFields(data.spec_fields);
    setSpec(data.spec);
    setSourceRefs(data.source_refs ?? []);
    setDisambiguation(data.disambiguation ?? null);
    setBrochureUrl(data.brochure_url ?? null);
    setFieldStatus(
      data.field_status ??
        deriveFieldStatus(
          {
            spec: data.spec,
            source_refs: data.source_refs ?? [],
            disambiguation: null,
            brochure_url: data.brochure_url ?? null,
          },
          fields,
        ),
    );
  }

  const refByField = useMemo(() => {
    const m = new Map<SpecFieldKey, SourceRef>();
    for (const r of sourceRefs) if (!m.has(r.field)) m.set(r.field, r);
    return m;
  }, [sourceRefs]);

  const unknownCount = useMemo(
    () => Object.values(fieldStatus).filter((s) => s === "unknown").length,
    [fieldStatus],
  );

  // Distinct groups in field-declaration order (drives the section layout) — derived
  // from the per-equipment spec_fields so the grid matches THIS equipment.
  const groupOrder = useMemo<SpecGroup[]>(
    () =>
      specFields.reduce<SpecGroup[]>((acc, f) => {
        if (!acc.includes(f.group)) acc.push(f.group);
        return acc;
      }, []),
    [specFields],
  );

  const saveDraft = useCallback(
    async (opts?: { keepalive?: boolean; force?: boolean }) => {
      if (locked || discovering) return true;
      if (!opts?.force && !dirtyRef.current) return true;
      if (saveInFlightRef.current) return false;

      saveInFlightRef.current = true;
      setSavingDraft(true);
      setError(null);
      try {
        const res = await fetch("/api/save-spec-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            runId,
            spec: specRef.current,
            fieldStatus: fieldStatusRef.current,
          }),
          keepalive: opts?.keepalive,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError((data as { error?: string }).error ?? "Save failed");
          return false;
        }
        dirtyRef.current = false;
        setSavedNote("Saved.");
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
        return false;
      } finally {
        saveInFlightRef.current = false;
        setSavingDraft(false);
      }
    },
    [runId, locked, discovering],
  );

  useEffect(() => {
    if (locked || discovering || !dirtyRef.current) return;
    const t = setTimeout(() => {
      void saveDraft();
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [spec, fieldStatus, locked, discovering, saveDraft]);

  useEffect(() => {
    if (locked) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current || saveInFlightRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [locked]);

  useEffect(() => {
    return () => {
      if (dirtyRef.current && !locked) {
        void fetch("/api/save-spec-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            runId,
            spec: specRef.current,
            fieldStatus: fieldStatusRef.current,
          }),
          keepalive: true,
        });
      }
    };
  }, [runId, locked]);

  function onChange(key: SpecFieldKey, v: string) {
    setSpec((s) => ({ ...s, [key]: v }));
    setFieldStatus((fs) => ({ ...fs, [key]: "edited" }));
    dirtyRef.current = true;
    setSavedNote(null);
  }

  function onStatus(key: SpecFieldKey, s: SpecFieldStatus) {
    setFieldStatus((fs) => ({ ...fs, [key]: s }));
    if (s === "unknown") setSpec((sp) => ({ ...sp, [key]: null }));
    dirtyRef.current = true;
    setSavedNote(null);
  }

  async function onSaveDraft() {
    await saveDraft({ force: true });
  }

  async function resolveDisambiguation(model: string) {
    setResolving(true);
    setError(null);
    try {
      // Re-supply the uploaded brochure text (if any) so extraction re-reads THIS datasheet's
      // chosen model column rather than falling back to web search for the pinned model.
      const uploadedText =
        typeof window !== "undefined"
          ? window.sessionStorage.getItem(`qf-brochure-text-${runId}`) ?? undefined
          : undefined;
      const res = await fetch("/api/extract-spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, model, uploadedText }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Extraction failed");
      else {
        applyPayload(data);
        setSourceNote(sourceLabel(data.source));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed");
    } finally {
      setResolving(false);
    }
  }

  async function lock(signer: { name: string; role: string }) {
    setLocking(true);
    setError(null);
    try {
      const res = await fetch("/api/lock-spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, spec, fieldStatus, signer }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Lock failed");
      else {
        setLocked(true);
        setLockedBy(`${signer.name} — ${signer.role}`);
        // Spec is final — the uploaded brochure text is no longer needed for re-extraction.
        if (typeof window !== "undefined")
          window.sessionStorage.removeItem(`qf-brochure-text-${runId}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lock failed");
    } finally {
      setLocking(false);
    }
  }

  if (discovering) {
    return (
      <div className="mt-10 flex items-center gap-3 text-ink-secondary">
        <Loader2 className="size-[18px] animate-spin" aria-hidden />
        <span className="ui-body">Discovering the manufacturer datasheet and extracting specs…</span>
      </div>
    );
  }

  // Block the spec grid behind the disambiguation question until it's answered.
  if (disambiguation && !disambiguation.resolved) {
    return (
      <div className="mt-8">
        <DisambiguationCard
          disambiguation={disambiguation}
          busy={resolving}
          onResolve={resolveDisambiguation}
        />
        {error && <p className="ui-body mt-4 text-return-fg">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <p className="ui-body text-ink-secondary">
          Confirm, edit, or mark-unknown each extracted spec. Every value carries its
          brochure citation; unknowns become gap markers downstream.
        </p>
        {sourceNote && <span className="mono-id text-ink-muted">source: {sourceNote}</span>}
      </div>

      {brochureUrl && (
        <a
          href={brochureUrl}
          target="_blank"
          rel="noreferrer"
          className="mono-id mt-2 inline-block text-ink-muted hover:text-primary"
        >
          datasheet: {brochureUrl}
        </a>
      )}

      <div className="mt-6 flex flex-col gap-6">
        {groupOrder.map((group) => {
          const fields = specFields.filter((f) => f.group === group);
          return (
            <section key={group} className="rounded-md border border-hairline bg-surface p-5 shadow-card">
              <h2 className="ui-micro text-ink-muted">{specGroupLabel(group)}</h2>
              <div className="mt-1">
                {fields.map((meta) => (
                  <SpecFieldRow
                    key={meta.key}
                    meta={meta}
                    value={spec[meta.key]}
                    status={fieldStatus[meta.key] ?? "edited"}
                    sourceRef={refByField.get(meta.key)}
                    locked={locked}
                    onChange={(v) => onChange(meta.key, v)}
                    onStatus={(s) => onStatus(meta.key, s)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {error && <p className="ui-body mt-4 text-return-fg">{error}</p>}

      <LockSpecBar
        locked={locked}
        lockedBy={lockedBy}
        busy={locking}
        unknownCount={unknownCount}
        savingDraft={savingDraft}
        savedNote={savedNote}
        onSaveDraft={locked ? undefined : onSaveDraft}
        onLock={lock}
      />

      {locked && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="ui-label text-ink-muted">
            Next: gap elicitation (step 3) — then URS → IQ → OQ → PQ generation.
          </span>
          <Button onClick={() => router.push(gapsHref(runId))}>
            Continue to gap elicitation
            <ArrowRight aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
