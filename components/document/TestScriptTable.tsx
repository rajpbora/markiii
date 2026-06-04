import type { QualificationProtocol } from "@/lib/schemas/testScript";
import { Citation } from "./Citation";

// Read-only render of an IQ/OQ/PQ test script (M4 preview — the editable form-view is
// M6). The four execution columns (Actual / P-F / By / Date) render as empty cells with
// a faint editable tint, exactly as they'll be signed-into during execution; the
// drafted columns are plain. This is the structure an SME reviews and an operator runs.

const EXEC_COLS = ["Actual result", "Pass / Fail", "Performed by", "Date"];

export function TestScriptTable({ doc }: { doc: QualificationProtocol }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-hairline">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-b border-line-strong bg-bg-app">
            <th className="px-2 py-2 font-mono text-[11px] font-medium text-ink-muted">ID</th>
            <th className="px-2 py-2 font-medium text-ink-secondary">Test step</th>
            <th className="px-2 py-2 font-medium text-ink-secondary">Method</th>
            <th className="px-2 py-2 font-medium text-ink-secondary">Acceptance criteria</th>
            <th className="px-2 py-2 font-medium text-ink-secondary">Expected</th>
            {EXEC_COLS.map((c) => (
              <th key={c} className="px-2 py-2 font-medium text-ink-muted">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.test_cases.map((tc) => (
            <tr key={tc.id} className="border-b border-hairline align-top last:border-0">
              <td className="whitespace-nowrap px-2 py-2 font-mono text-[11px] text-ink">
                {tc.id}
                {tc.urs_trace.length > 0 && (
                  <div className="mt-1 text-[10px] text-ink-muted">
                    {tc.urs_trace.join(", ")}
                  </div>
                )}
              </td>
              <td className="px-2 py-2 text-ink">{tc.test_step}</td>
              <td className="px-2 py-2 text-ink-secondary">{tc.method}</td>
              <td className="px-2 py-2 text-ink-secondary">
                {tc.acceptance_criteria}
                {tc.source && (
                  <div className="mt-1">
                    <Citation source={tc.source} />
                  </div>
                )}
              </td>
              <td className="px-2 py-2 text-ink-secondary">{tc.expected_result}</td>
              {/* Execution columns: blank, tinted as the editable fields they are. */}
              {EXEC_COLS.map((c) => (
                <td key={c} className="px-2 py-2">
                  <div className="h-5 min-w-[64px] rounded-sm border border-field-editable-line bg-field-editable-bg" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
