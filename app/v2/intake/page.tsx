import { Suspense } from "react";
import { V2IntakeStep } from "@/components/v2/wizard/V2IntakeStep";

export const metadata = {
  title: "Equipment intake — QualForge v2",
};

export default function V2IntakePage() {
  return (
    <Suspense fallback={<div className="p-10 text-ink-secondary">Loading intake…</div>}>
      <V2IntakeStep />
    </Suspense>
  );
}
