"use client";

import { ThemeToggle } from "./ThemeToggle";

/** Fixed theme control — visible on every route (auth, v1 wizard, v2 shell). */
export function ThemeToggleDock() {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[200]">
      <div className="pointer-events-auto">
        <ThemeToggle className="shadow-card" />
      </div>
    </div>
  );
}
