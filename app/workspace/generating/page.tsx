import { V2WorkspaceStatePage } from "@/components/v2/workspace/V2WorkspaceStateViews";

export const metadata = { title: "Generating — QualForge v2" };

export default function V2WorkspaceGeneratingPage() {
  return <V2WorkspaceStatePage preset="generating" />;
}
