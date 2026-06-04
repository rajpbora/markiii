// M0 scaffold placeholder. Replaced in M1 with the live intake → WorkflowRail.
export default function IntakePage() {
  return (
    <main className="min-h-screen">
      <header className="flex h-[var(--topbar-h)] items-center border-b border-hairline bg-surface px-6">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-[22px] w-[22px] rounded-sm bg-primary"
          />
          <span className="ui-h3 text-ink">QualForge</span>
        </div>
      </header>

      <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="ui-title text-ink">From brochure to validation binder</h1>
        <p className="ui-body mt-3 max-w-[520px] text-ink-secondary">
          Tell us what equipment you received and QualForge drafts the
          qualification set — URS, IQ, OQ, PQ, RTM, VSR — in dependency order,
          routed for sign-off like a DocuSign envelope.
        </p>
        <p className="mono-id mt-8 text-ink-muted">
          M0 scaffold — intake wired in M1
        </p>
      </div>
    </main>
  );
}
