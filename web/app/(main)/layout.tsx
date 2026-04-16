"use client";

import { Suspense } from "react";
import { WebSocketProvider } from "../../src/contexts/WebSocketContext";
import { MainLoader } from "../../src/components/shared/main-loader";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WebSocketProvider>
      <Suspense fallback={<MainLoader />}>
        <main className="min-h-full flex flex-col">{children}</main>
      </Suspense>
    </WebSocketProvider>
  );
}
