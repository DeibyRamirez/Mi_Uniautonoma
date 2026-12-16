import type { ReactNode } from "react";
import BottomNav from "@/components/layout/BottomNav";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-app-bg pb-[calc(92px+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-[248px]">
      {children}
      <BottomNav />
    </div>
  );
}
