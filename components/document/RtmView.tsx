import type { ReactNode } from "react";
import type { RtmDocument } from "@/lib/schemas/rtm";
import { Citation } from "./Citation";

// Read-only render of the DERIVED Requirements Traceability Matrix (golden rule #4).
// A coverage banner over the matrix: each URS requirement linked to its spec ref, the
// IQ/OQ/PQ test cases that verify it, reserved (greyed) DQ/CSV columns, and a trace
// status. Nothing here is authored — it is computed from the URS + protocols.

export function RtmView({ doc }: { doc: RtmDocument }) {
  return (
    <article className="flex flex-col gap-5">
      <p className="ui-body text-ink-secondary">{doc.purpose}</p>

      <CoverageBanner doc={doc} />

      <div className="overflow-x-auto rounded-sm border border-hairline">
        <table className="w-full min-w-[1040px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line-strong">
              <Th>URS</Th>
              <Th className="min-w-[16rem]">Requirement</Th>
              <Th>Crit.</Th>
              <Th>Spec ref</Th>
              <Th className="text-ink-muted">DQ</Th>
              <Th>IQ</Th>
              <Th>OQ</Th>
              <Th>PQ</Th>
              <Th className="text-ink-muted">CSV</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {doc.rows.map((r) => {
              const traced = r.status === "Traced";
              return (
                <tr
                  key={r.id}
                  className={`border-b border-hairline align-top ${traced ? "" : "bg-return-bg/30"}`}
                >
                  <Td className="whitespace-nowrap font-mono text-[11px] text-ink-muted">
                    {r.urs_id}
                  </Td>
                  <Td className="text-ink">{r.requirement}</Td>
                  <Td className="whitespace-nowrap">
                    <span
                      className={`rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
                        r.criticality === "Critical"
                          ? "bg-return-bg text-return-fg"
                          : "bg-locked-bg text-locked-fg"
                      }`}
                    >
                      {r.criticality === "Critical" ? "Crit" : "Non"}
                    </span>
                  </Td>
                  <Td>
                    <Citation source={r.spec_ref} />
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-[11px] text-ink-muted/60">
                    {r.dq_ref}
                  </Td>
                  <RefCell refs={r.iq_refs} />
                  <RefCell refs={r.oq_refs} />
                  <RefCell refs={r.pq_refs} />
                  <Td className="whitespace-nowrap font-mono text-[11px] text-ink-muted/60">
                    {r.csv_ref}
                  </Td>
                  <Td className="whitespace-nowrap">
                    <span
                      className={`ui-micro ${traced ? "text-signed-fg" : "text-return-fg"}`}
                    >
                      {traced ? "✓ Traced" : "⚠ Not traced"}
                    </span>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="ui-micro text-ink-muted">
        DQ and CSV columns are reserved for the deferred branches (modeled only). Execution
        results are recorded against the linked IQ/OQ/PQ protocols.
      </p>
    </article>
  );
}

function CoverageBanner({ doc }: { doc: RtmDocument }) {
  const c = doc.coverage;
  const ok = c.all_critical_traced;
  return (
    <div
      className={`rounded-sm border p-3 ${
        ok ? "border-signed-fg/30 bg-signed-bg/40" : "border-return-fg/30 bg-return-bg/40"
      }`}
    >
      <div className={`ui-label ${ok ? "text-signed-fg" : "text-return-fg"}`}>
        {ok
          ? `✓ All ${c.critical_total} critical requirements traced to a test case`
          : `⚠ ${c.untraced.length} requirement(s) not yet traced`}
      </div>
      <div className="ui-micro mt-1 text-ink-secondary">
        Critical: {c.critical_traced}/{c.critical_total} · Non-critical:{" "}
        {c.noncritical_traced}/{c.noncritical_total}
        {c.untraced.length > 0 && (
          <>
            {" "}
            · Untraced:{" "}
            <span className="font-mono text-return-fg">{c.untraced.join(", ")}</span>
          </>
        )}
      </div>
    </div>
  );
}

function RefCell({ refs }: { refs: string[] }) {
  return (
    <Td className="whitespace-nowrap">
      {refs.length === 0 ? (
        <span className="text-ink-muted/50">—</span>
      ) : (
        <span className="font-mono text-[11px] text-ink-secondary">{refs.join(", ")}</span>
      )}
    </Td>
  );
}

function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th className={`px-2 py-1.5 ui-micro font-medium text-ink-muted ${className}`}>{children}</th>
  );
}

function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-2 py-2 ui-body ${className}`}>{children}</td>;
}
