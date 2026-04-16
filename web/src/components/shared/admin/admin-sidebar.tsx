"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/src/lib/utils";
import { WebSocketStatus } from "@/src/components/websocket/WebSocketStatus";
import {
  User,
  MessageSquare,
  Star,
  ShoppingBag,
  Users,
  Package,
  Building2,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  BarChart3,
} from "lucide-react";

// Types pour les items de navigation
interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
}

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  className?: string;
  basePath?: string;
}

// Configuration de la navigation - Sans sous-menus
const navigationConfig: NavItem[] = [
  {
    title: "Analytics",
    href: "/analytics",
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    title: "Profile",
    href: "/profile",
    icon: <User className="h-5 w-5" />,
  },
  {
    title: "Messages",
    href: "/messages",
    icon: <MessageSquare className="h-5 w-5" />,
    badge: 12,
  },
  {
    title: "Reviews",
    href: "/reviews",
    icon: <Star className="h-5 w-5" />,
    badge: 8,
  },
  {
    title: "Orders",
    href: "/orders",
    icon: <ShoppingBag className="h-5 w-5" />,
    badge: 24,
  },
  {
    title: "Users",
    href: "/users",
    icon: <Users className="h-5 w-5" />,
  },
  {
    title: "Managers",
    href: "/managers",
    icon: <Users className="h-5 w-5" />,
    badge: 5,
  },
  {
    title: "Products",
    href: "/products",
    icon: <Package className="h-5 w-5" />,
  },
  {
    title: "Companies",
    href: "/companies",
    icon: <Building2 className="h-5 w-5" />,
  },
];

// Composant Sidebar principal
export function AdminSidebar({
  collapsed = false,
  onToggle,
  className,
  basePath = "",
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isActive = (href: string) => {
    const fullPath = `${basePath}${href}`;
    return pathname === fullPath;
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-white rounded-lg p-2 shadow-md border border-gray-200 hover:bg-gray-50 transition-colors"
      >
        <Menu className="h-5 w-5 text-gray-600" />
      </button>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen bg-linear-to-b from-gray-900 to-black border-r border-gray-800 transition-all duration-300",
          "flex flex-col shadow-xl",
          collapsed ? "w-20" : "w-54",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          className,
        )}
      >
        {/* Logo / Header */}
        <div
          className={cn(
            "flex items-center h-16 px-4 border-b border-gray-800 bg-transparent",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed ? (
            <>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                  <span className="text-white font-bold text-lg">G</span>
                </div>
                <span className="font-semibold text-white">Gestionnaire</span>
              </div>
              {onToggle && (
                <button
                  onClick={onToggle}
                  className="p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className="h-5 w-5 text-gray-400 hover:text-white" />
                </button>
              )}
            </>
          ) : (
            <div className="relative">
              <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                <span className="text-white font-bold text-lg">G</span>
              </div>
              {onToggle && (
                <button
                  onClick={onToggle}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-gray-800 border border-gray-700 shadow-sm hover:bg-gray-700 transition-colors"
                >
                  <ChevronRight className="h-4 w-4 text-gray-400 hover:text-white" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 bg-transparent">
          <div className="space-y-1">
            {navigationConfig.map((item) => (
              <Link
                key={item.href}
                href={`${basePath}${item.href}`}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                  "hover:bg-white/10 hover:text-white group",
                  isActive(item.href) &&
                    "bg-blue-600/20 text-white border-l-2 border-blue-600",
                  collapsed && "justify-center",
                )}
              >
                <span
                  className={cn(
                    "transition-colors",
                    isActive(item.href)
                      ? "text-blue-400"
                      : "text-gray-400 group-hover:text-white",
                  )}
                >
                  {item.icon}
                </span>

                {!collapsed && (
                  <>
                    <span className="flex-1 text-left text-sm font-medium text-gray-200">
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            ))}
          </div>
        </nav>

        {/* Footer / User Info */}
        <div
          className={cn(
            "border-t border-gray-800 bg-transparent p-4",
            collapsed ? "flex justify-center" : "space-y-2",
          )}
        >
          {/* WebSocket Status */}
          <div
            className={cn(
              "flex items-center",
              collapsed ? "justify-center" : "justify-start",
            )}
          >
            <WebSocketStatus />
          </div>

          {!collapsed ? (
            <>
              <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer group">
                <div className="h-9 w-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium shadow-sm">
                  AD
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    Admin User
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    admin@example.com
                  </p>
                </div>
              </div>

              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-500/20 hover:text-red-400 transition-colors group">
                <LogOut className="h-5 w-5 text-gray-400 group-hover:text-red-400 transition-colors" />
                <span className="text-sm font-medium text-gray-200">
                  Déconnexion
                </span>
              </button>
            </>
          ) : (
            <div className="relative group">
              <div className="h-9 w-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium cursor-pointer shadow-sm">
                AD
              </div>
              {/* Tooltip on hover */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded-md opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50 border border-gray-700">
                Admin User
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
