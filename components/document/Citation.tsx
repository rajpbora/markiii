// Renders a field's provenance string. Real citations (<source: …>) read as quiet
// meta; gap markers ([GAP: …] / [NEEDS SME REVIEW]) are surfaced in the return/amber
// status color so an SME's eye lands on what still needs input (golden rule #6).

export function isGapMarker(s: string): boolean {
  return /\[GAP:/i.test(s) || /\[NEEDS SME REVIEW\]/i.test(s);
}

export function Citation({ source }: { source: string }) {
  if (!source) return null;
  if (isGapMarker(source)) {
    return (
      <span className="rounded-sm bg-prog-bg px-1.5 py-0.5 font-mono text-[11px] text-prog-fg">
        {source}
      </span>
    );
  }
  return <span className="font-mono text-[11px] text-ink-muted">{source}</span>;
}
