import type { ReactNode } from "react";
import { V2TopBar } from "./V2TopBar";
import { V2Nav } from "./V2Nav";
import { V2UserMenu } from "./V2UserMenu";

export function V2AppShell({
  children,
  equipmentContext,
  topBarRight,
  showNav = true,
}: {
  children: ReactNode;
  equipmentContext?: ReactNode;
  topBarRight?: ReactNode;
  showNav?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg-app">
      <V2TopBar
        equipmentContext={equipmentContext}
        right={topBarRight ?? <V2UserMenu />}
      />
      {showNav && <V2Nav />}
      <main id="main" className="flex min-h-0 flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
