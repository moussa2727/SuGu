// app/layout.tsx
"use client";

import Footer from "@/src/components/layout/Footer";
import Header from "@/src/components/layout/Header";
import { Inter } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import WebSocketStatus from "@/src/components/websocket/WebSocketStatus";
import { MainLoader } from "@/src/components/shared/main-loader";
import { useAuth } from "@/src/hooks/useAuth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WsProvider } from "@/src/providers/ws.provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Créer le client React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isAuthenticated } = useAuth();

  return (
    <html lang="fr">
      <body
        className={`${inter.variable} antialiased flex flex-col min-h-screen bg-white`}
      >
        {/* Provider WebSocket pour les real-time updates */}
        <WsProvider>
          {/* React Query Provider */}
          <QueryClientProvider client={queryClient}>
            {/* Plus de CartProvider - Zustand gère tout */}
            <Header />
            <Suspense fallback={<MainLoader />}>
              {isAuthenticated && (
                <div className="fixed top-4 right-4 z-50">
                  <WebSocketStatus compact />
                </div>
              )}
              <main className="grow">{children}</main>
              <Footer />
            </Suspense>
          </QueryClientProvider>
        </WsProvider>
      </body>
    </html>
  );
}
