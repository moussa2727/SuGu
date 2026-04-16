"use client";

import * as React from "react";
import { Suspense } from "react";
import { AdminSidebar } from "../../src/components/shared/admin/admin-sidebar";
import { GestionnaireLoader } from "../../src/components/shared/admin/gestionnaire-loader";
import { cn } from "../../src/lib/utils";

export default function GestionnairesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100">
      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        basePath="/administrators"
      />

      {/* Main content */}
      <main
        className={cn(
          "transition-all duration-300 min-h-screen",
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-64",
          "ml-0",
        )}
      >
        {/* Page content with Suspense */}
        <Suspense fallback={<GestionnaireLoader />}>
          <div className="p-6">{children}</div>
        </Suspense>
      </main>
    </div>
  );
}
