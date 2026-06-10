"use client";

import { Suspense, useEffect, useState } from "react";
import { AuthRedirectGuard } from "@/src/components/auth/AuthRedirectGuard";
import { cn } from "@/src/lib/utils";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <AuthRedirectGuard
      redirectTo="/" // Redirige vers la page d'accueil si déjà connecté
      allowedRoles={[]} // Pas de rôle requis, mais redirige si authentifié
      requireAuth={false} // Pas besoin d'être authentifié pour accéder à ces pages
    >
      <div className="relative min-h-screen bg-linear-to-br from-gray-50 via-gray-50/80 to-blue-50/30">
        {/* Contenu principal */}
        <main className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <Suspense
            fallback={
              <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            }
          >
            <div
              className={cn(
                "w-full max-w-md transition-all duration-500",
                isMounted &&
                  "animate-in fade-in slide-in-from-bottom-4 duration-500",
              )}
            >
              {children}
            </div>
          </Suspense>
        </main>
      </div>
    </AuthRedirectGuard>
  );
}
