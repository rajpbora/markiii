import type { DocumentContent } from "@/lib/schemas/document";

/** Protocol test scripts and the RTM matrix need a wider document column. */
export function documentUsesWideLayout(
  content: DocumentContent | null | undefined,
): boolean {
  if (!content) return false;
  return content.kind === "protocol" || content.kind === "rtm";
}

export const DOC_LAYOUT_WIDE_CLASS = "max-w-[1280px]";
export const DOC_LAYOUT_NARROW_CLASS = "max-w-[900px]";

export function documentLayoutClass(
  content: DocumentContent | null | undefined,
): string {
  return documentUsesWideLayout(content)
    ? DOC_LAYOUT_WIDE_CLASS
    : DOC_LAYOUT_NARROW_CLASS;
}
