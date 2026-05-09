'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { WebSocketStatus } from '@/components/websocket/WebSocketStatus';
import { useAuth } from '@/hooks/useAuth';
import { ConfirmModal } from '../shared/confirm-modal';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  wsNamespace?: 'orders' | 'products' | 'users' | 'auth';
}

const navItems: NavItem[] = [
  { name: 'Analytics', href: '/analytics', icon: LayoutDashboard, wsNamespace: 'auth' },
  { name: 'Avis', href: '/reviews', icon: Star, wsNamespace: 'auth' },
  { name: 'Commandes', href: '/orders', icon: ShoppingBag, wsNamespace: 'orders' },
  { name: 'Produits', href: '/products', icon: Package, wsNamespace: 'products' },
  { name: 'Sociétés', href: '/companies', icon: Building2, wsNamespace: 'auth' },
  { name: 'Profil', href: '/profile', icon: User, wsNamespace: 'users' },
];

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
  basePath = '/managers',
}: ManagerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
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

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    router.push('/auth/connexion');
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  React.useEffect(() => {
    if (mobileOpen) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [mobileOpen]);

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo Section - avec rounded sur l'image */}
      <div className="px-4 py-4 border-b border-blue-100/50">
        {(!collapsed || mobileOpen) && (
         <div className="flex flex-col items-start gap-2">
            <Link href="/" className="flex-shrink-0">
              <div className="h-8 w-8 overflow-hidden shadow-sm">
                <Image
                  src="/favicon.png"
                  alt="Logo"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover"
                />
              </div>
            </Link>
            <span className="font-semibold text-gray-800 dark:text-white text-xs text-start">
              Manager Portal
            </span>
          </div>
        )}
      </div>

      {/* WebSocket Status */}
      {(!collapsed || mobileOpen) && (
        <div className="px-4 py-2 border-b border-blue-100/50">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 dark:text-gray-400">Live Connexion</span>
            <WebSocketStatus namespace="auth" showDetailed={false} />
          </div>
        </div>
      )}

      {/* Navigation - Thème BLEU */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={`${basePath}${item.href}`}
              onClick={handleMobileClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                'group relative',
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400' 
              )}
              title={collapsed && !mobileOpen ? item.name : undefined}
            >
              <Icon className={cn(
                'h-5 w-5 transition-colors',
                active
                  ? 'text-white' // ✅ Icône blanche sur fond bleu
                  : 'text-gray-500 group-hover:text-blue-500 dark:text-gray-500' // ✅ Bleu au hover
              )} />
              {(!collapsed || mobileOpen) && (
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
              )}
              {collapsed && !mobileOpen && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                  <div className="flex items-center gap-2">
                    <span>{item.name}</span>
                    <WebSocketStatus 
                      namespace={item.wsNamespace || 'auth'} 
                      showDetailed={false}
                    />
                  </div>
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer avec utilisateur et bouton déconnexion */}
      <div className="border-t border-blue-100/50 p-4 space-y-3">
        {(!collapsed || mobileOpen) && (
          <>
            {/* Infos utilisateur */}
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-medium shadow-sm overflow-hidden flex-shrink-0">
                <span className="text-sm font-semibold">
                  {user?.firstName?.charAt(0)?.toUpperCase() || 
                   user?.email?.charAt(0)?.toUpperCase() || 
                   'M'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-white truncate">
                  {user ? `${user.firstName} ${user.lastName}` : 'Manager'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user?.email || 'manager@example.com'}
                </p>
              </div>
            </div>

            {/* Bouton de déconnexion - BLEU */}
            <button
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-red-600 transition-all duration-200 cursor-pointer shadow-sm text-white"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-sm font-medium">
                Se déconnecter
              </span>
            </button>

            {/* Statut global WebSocket */}
            <div className="flex items-center justify-between pt-2 border-t border-blue-100/50">
              <span className="text-xs text-gray-500">Connexion temps réel</span>
              <WebSocketStatus namespace="orders" showDetailed={false} />
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={handleMobileOpen}
        className="fixed top-4 left-4 z-40 lg:hidden bg-white dark:bg-gray-900 rounded-lg p-2 shadow-md border border-gray-200 dark:border-gray-800"
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5 text-gray-600 dark:text-gray-400" />
      </button>

      {/* Desktop Toggle Button (when collapsed) */}
      {collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className={cn(
            'fixed z-50 bg-white dark:bg-gray-900 rounded-lg p-2 shadow-lg border border-gray-200 dark:border-gray-800',
            'hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200',
            'top-1/2 -translate-y-1/2 left-4'
          )}
          aria-label="Déplier la sidebar"
          title="Déplier la sidebar"
        >
          <ChevronRight className="h-5 w-5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" />
        </button>
      )}

      {/* Desktop Collapse Button (when expanded) */}
      {!collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className={cn(
            'fixed z-50 bg-white dark:bg-gray-900 rounded-lg p-2 shadow-lg border border-gray-200 dark:border-gray-800',
            'hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200',
            'top-1/2 -translate-y-1/2',
            collapsed ? 'left-4' : 'left-56'
          )}
          aria-label="Rétracter la sidebar"
          title="Rétracter la sidebar"
        >
          <ChevronLeft className="h-5 w-5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" />
        </button>
      )}

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={handleMobileClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen',
          'bg-white/95 backdrop-blur-xl dark:bg-gray-900/95',
          'border-r border-gray-200/50 dark:border-gray-800/50',
          'transition-all duration-300 ease-in-out',
          'flex flex-col shadow-xl',
          collapsed && !mobileOpen ? 'w-14' : 'w-56',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          className
        )}
        aria-label="Menu principal"
      >
        {/* Version simplifiée pour mode collapsed */}
        {collapsed && !mobileOpen ? (
          <div className="flex flex-col items-center py-4 space-y-4">
            <Link href="/" className="block">
              <div className="h-8 w-8 rounded-xl overflow-hidden shadow-sm">
                <Image
                  src="/favicon.png"
                  alt="Logo"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </Link>
            <div className="w-8 h-px bg-blue-100/50" />
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={`${basePath}${item.href}`}
                  onClick={handleMobileClose}
                  className={cn(
                    'p-2 rounded-lg transition-all duration-200 relative group',
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600' 
                  )}
                  title={item.name}
                >
                  <Icon className="h-5 w-5" />
                  <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                    {item.name}
                  </div>
                </Link>
              );
            })}
            
            {/* Bouton déconnexion en mode collapsed - BLEU */}
            <button
              onClick={handleLogoutClick}
              className="p-2 rounded-lg transition-all duration-200 text-blue-600 hover:bg-blue-50 relative group mt-auto"
              title="Se déconnecter"
            >
              <LogOut className="h-5 w-5" />
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                Se déconnecter
              </div>
            </button>
          </div>
        ) : (
          sidebarContent
        )}
      </aside>

      {/* Confirm Logout Modal */}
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