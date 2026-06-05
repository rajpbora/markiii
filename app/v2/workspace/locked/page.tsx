import { V2WorkspaceStatePage } from "@/components/v2/workspace/V2WorkspaceStateViews";

export const metadata = { title: "Locked document — QualForge v2" };

export default function V2WorkspaceLockedPage() {
  return <V2WorkspaceStatePage preset="locked" />;
}
