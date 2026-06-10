"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Star,
  ShoppingBag,
  Package,
  Building2,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { WebSocketStatus } from "@/src/components/websocket/WebSocketStatus";
import { useAuth } from "@/src/hooks/useAuth";
import { cn } from "@/src/lib/utils";
import ConfirmModal from "../confirm-modal";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { name: "Analytics", href: "/analytics", icon: LayoutDashboard },
  { name: "Avis", href: "/reviews", icon: Star },
  { name: "Commandes", href: "/orders", icon: ShoppingBag },
  { name: "Produits", href: "/products", icon: Package },
  { name: "Sociétés", href: "/companies", icon: Building2 },
  { name: "Profil", href: "/profile", icon: User },
];

// Simple Skeleton component
const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn("animate-pulse bg-blue-100 rounded", className)} />
);

interface ManagerSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  className?: string;
  basePath?: string;
}

export function ManagerSidebar({
  collapsed = false,
  onToggle,
  className,
  basePath = "/managers",
}: ManagerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);

  const isActive = (href: string) => {
    const fullPath = `${basePath}${href}`;
    return pathname === fullPath;
  };

  const handleMobileClose = () => {
    setMobileOpen(false);
  };

  const handleMobileOpen = () => {
    setMobileOpen(true);
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    router.push("/connexion");
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  // Lock body scroll when mobile sidebar is open
  React.useEffect(() => {
    if (mobileOpen) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => {
      document.body.classList.remove("overflow-hidden");
    };
  }, [mobileOpen]);

  // Close mobile sidebar on resize to desktop
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo Section - version compacte */}
      <div className="flex h-14 items-center justify-between px-3 border-b border-blue-100/60">
        {(!collapsed || mobileOpen) && (
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-linear-to-br from-blue-400 to-blue-500 flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-xs">MG</span>
            </div>
            <span className="font-semibold text-gray-800 dark:text-white text-xs">
              Manager
            </span>
          </div>
        )}
        {/* Mobile close button */}
        {mobileOpen && (
          <button
            onClick={handleMobileClose}
            className="lg:hidden p-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
            aria-label="Fermer le menu"
          >
            <X className="h-4 w-4 text-gray-500" />
          </button>
        )}
      </div>

      {/* WebSocket Status - intégré dans la sidebar */}
      {(!collapsed || mobileOpen) && (
        <div className="px-2 pt-2">
          <WebSocketStatus compact />
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          // Déterminer le namespace WebSocket pour chaque item
          const getWsNamespace = (
            href: string,
          ):
            | "orders"
            | "products"
            | "users"
            | "auth"
            | "companies"
            | "stock"
            | "reviews"
            | "analytics" => {
            switch (href) {
              case "/orders":
                return "orders";
              case "/products":
                return "products";
              case "/profile":
                return "users";
              case "/companies":
                return "companies";
              case "/reviews":
                return "reviews";
              case "/analytics":
                return "analytics";
              default:
                return "auth";
            }
          };

          return (
            <Link
              key={item.href}
              href={`${basePath}${item.href}`}
              onClick={handleMobileClose}
              className={cn(
                "flex items-center gap-2 px-2 py-2 rounded-lg transition-all duration-200",
                "group relative",
                active
                  ? "bg-blue-100/80 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                  : "text-gray-600 hover:bg-blue-50/60 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400",
              )}
              title={collapsed && !mobileOpen ? item.name : undefined}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-colors",
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-gray-500 group-hover:text-blue-500 dark:text-gray-500",
                )}
              />
              {(!collapsed || mobileOpen) && (
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
              )}
              {/* Tooltip for collapsed desktop */}
              {collapsed && !mobileOpen && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-blue-600 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg">
                  {item.name}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Section - version compacte */}
      <div className="border-t border-blue-100/60 p-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-linear-to-br from-blue-400 to-blue-500 flex items-center justify-center text-white font-medium shadow-sm overflow-hidden shrink-0">
            {isLoading ? (
              <Skeleton className="h-full w-full rounded-full" />
            ) : user?.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt="Avatar"
                width={32}
                height={32}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold">
                {user?.firstName?.charAt(0)?.toUpperCase() ||
                  user?.email?.charAt(0)?.toUpperCase() ||
                  "U"}
              </span>
            )}
          </div>
          {(!collapsed || mobileOpen) && (
            <div className="flex-1 min-w-0">
              {isLoading ? (
                <div className="space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-2 w-28" />
                </div>
              ) : (
                <>
                  <p className="text-xs font-medium text-gray-800 dark:text-white truncate">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {user?.email}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all duration-200 w-full",
            "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20",
            "group relative",
          )}
          title={collapsed && !mobileOpen ? "Se déconnecter" : undefined}
        >
          <LogOut className="h-4 w-4" />
          {(!collapsed || mobileOpen) && (
            <span className="text-xs font-medium">Se déconnecter</span>
          )}
          {/* Tooltip for collapsed desktop */}
          {collapsed && !mobileOpen && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-blue-600 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg">
              Se déconnecter
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={handleMobileOpen}
        className="fixed top-4 left-4 z-40 lg:hidden bg-white dark:bg-gray-900 rounded-lg p-2 shadow-md border border-blue-200/50 dark:border-gray-800 hover:bg-blue-50/50 transition-colors"
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5 text-blue-600 dark:text-blue-400" />
      </button>

      {/* Desktop Toggle Button (when collapsed) */}
      {collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className={cn(
            "fixed z-50 bg-white dark:bg-gray-900 rounded-lg p-1.5 shadow-lg border border-blue-200/50 dark:border-gray-800",
            "hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-all duration-200",
            "top-1/2 -translate-y-1/2 left-4",
          )}
          aria-label="Déplier la sidebar"
          title="Déplier la sidebar"
        >
          <ChevronRight className="h-4 w-4 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300" />
        </button>
      )}

      {/* Desktop Collapse Button (when expanded) */}
      {!collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className={cn(
            "fixed z-50 bg-white dark:bg-gray-900 rounded-lg p-1.5 shadow-lg border border-blue-200/50 dark:border-gray-800",
            "hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-all duration-200",
            "top-1/2 -translate-y-1/2 left-54",
          )}
          aria-label="Rétracter la sidebar"
          title="Rétracter la sidebar"
        >
          <ChevronLeft className="h-4 w-4 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300" />
        </button>
      )}

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={handleMobileClose}
        />
      )}

      {/* Sidebar - largeur réduite à w-54 */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-screen",
          "bg-white/95 backdrop-blur-xl dark:bg-gray-900/95",
          "border-r border-blue-100/50 dark:border-gray-800/50",
          "transition-all duration-300 ease-in-out",
          "flex flex-col shadow-xl",
          "w-54",
          collapsed && !mobileOpen ? "-translate-x-full" : "translate-x-0",
          className,
        )}
        aria-label="Menu principal"
      >
        {sidebarContent}
      </aside>

      {/* Confirm Logout Modal - adapté à l'interface ConfirmModalProps */}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Déconnexion"
        message="Êtes-vous sûr de vouloir vous déconnecter ?"
        confirmLabel="Se déconnecter"
        cancelLabel="Annuler"
        onConfirm={handleConfirmLogout}
        onCancel={handleCancelLogout}
        variant="danger"
      />
    </>
  );
}
