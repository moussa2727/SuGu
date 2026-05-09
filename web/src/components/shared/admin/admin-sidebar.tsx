'use client';

import * as React from 'react';
import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  User as UserIcon,
  MessageSquare,
  Star,
  ShoppingBag,
  Users,
  Package,
  Building2,
  ChevronLeft,
  ChevronRight,
  Menu,
  BarChart3,
  Power,
  Shield,
  MoveLeft,
  Tag,
  Bell,
  Layers,
  UserCog,
  Warehouse,
} from 'lucide-react';
import { ConfirmModal } from '../confirm-modal';
import { WebSocketStatus } from '@/components/websocket/WebSocketStatus';
import { useAuth } from '@/hooks/useAuth';
import { useContact } from '@/hooks/useContact';
import { cn } from '@/lib/utils';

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

// Configuration de la navigation - Routes ADMIN uniquement
const navigationConfig: NavItem[] = [
  {
    title: 'Analytics',
    href: '/analytics',
    icon: <BarChart3 className='h-5 w-5' />,
  },
  {
    title: 'Messages',
    href: '/messages',
    icon: <MessageSquare className='h-5 w-5' />,
  },
  {
    title: 'Notifications',
    href: '/notifications',
    icon: <Bell className='h-5 w-5' />,
  },
  {
    title: 'Reviews',
    href: '/reviews',
    icon: <Star className='h-5 w-5' />,
  },
  {
    title: 'Orders',
    href: '/orders',
    icon: <ShoppingBag className='h-5 w-5' />,
  },
  {
    title: 'Users',
    href: '/users',
    icon: <Users className='h-5 w-5' />,
  },
  {
    title: 'Managers',
    href: '/managers',
    icon: <UserCog className='h-5 w-5' />,
  },
  {
    title: 'Products',
    href: '/products',
    icon: <Package className='h-5 w-5' />,
  },
  {
    title: 'Stock',
    href: '/stock',
    icon: <Warehouse className='h-5 w-5' />,
  },
  {
    title: 'Categories',
    href: '/categories',
    icon: <Layers className='h-5 w-5' />,
  },
  {
    title: 'Tags',
    href: '/tags',
    icon: <Tag className='h-5 w-5' />,
  },
  {
    title: 'Companies',
    href: '/companies',
    icon: <Building2 className='h-5 w-5' />,
  },
  {
    title: 'Profile',
    href: '/profile',
    icon: <UserIcon className='h-5 w-5' />,
  },
];

// Composant Sidebar principal
export function AdminSidebar({
  collapsed = false,
  onToggle,
  className,
  basePath = '/administrators',
}: AdminSidebarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { logoutAll, logout, user } = useAuth();
  const { unreadCount } = useContact();

  // Refs to track listener state
  const handleClickOutsideRef = React.useRef<
    ((event: MouseEvent) => void) | null
  >(null);
  const handleScrollRef = React.useRef<(() => void) | null>(null);
  const isMountedRef = React.useRef(true);

  const isActive = (href: string) => {
    const fullPath = `${basePath}${href}`;
    return pathname === fullPath;
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    // LogoutAll pour admin (déconnecte tous les utilisateurs SAUF l'admin)
    if (user?.role === 'ADMIN') {
      await logoutAll();
      // L'admin reste connecté, pas de redirection
    } else {
      await logout();
      router.push('/auth/connexion');
    }
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const handleSimpleLogout = async () => {
    await logout();
    router.push('/auth/connexion');
  };

  // Fermer la sidebar mobile au clic extérieur et au scroll
  useEffect(() => {
    isMountedRef.current = true;

    const handleClickOutside = (event: MouseEvent) => {
      if (!isMountedRef.current) return;
      const sidebar = document.getElementById('admin-sidebar');
      if (sidebar && !sidebar.contains(event.target as Node) && mobileOpen) {
        setMobileOpen(false);
      }
    };

    const handleScroll = () => {
      if (!isMountedRef.current) return;
      if (mobileOpen) {
        setMobileOpen(false);
      }
    };

    // Store refs for cleanup
    handleClickOutsideRef.current = handleClickOutside;
    handleScrollRef.current = handleScroll;

    if (mobileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', handleScroll);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('sidebar-open');
      }
    }

    return () => {
      isMountedRef.current = false;

      if (handleClickOutsideRef.current) {
        document.removeEventListener(
          'mousedown',
          handleClickOutsideRef.current
        );
      }
      if (handleScrollRef.current) {
        window.removeEventListener('scroll', handleScrollRef.current);
      }

      if (
        typeof document !== 'undefined' &&
        document.body &&
        document.body.classList.contains('sidebar-open')
      ) {
        document.body.classList.remove('sidebar-open');
      }

      handleClickOutsideRef.current = null;
      handleScrollRef.current = null;
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(true)}
        className='fixed top-4 left-4 z-50 lg:hidden bg-white dark:bg-gray-900 rounded-lg p-2 shadow-md border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors'
      >
        <Menu className='h-5 w-5 text-gray-600 dark:text-gray-400' />
      </button>

      {/* Sidebar */}
      <aside
        id='admin-sidebar'
        className={cn(
          'fixed top-0 left-0 z-50 h-screen',
          'bg-white/95 backdrop-blur-xl dark:bg-gray-900/95',
          'border-r border-gray-200/50 dark:border-gray-800/50',
          'transition-all duration-300 ease-in-out flex flex-col shadow-xl',
          // Sidebar avec largeur réduite à 54 (13.5rem au lieu de 16rem)
          'w-54',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          className
        )}
      >
        {/* Contenu - masqué par opacity/visibility en mode collapsed sur desktop uniquement */}
        <div
          className={cn(
            'w-full h-full flex flex-col transition-all duration-300',
            collapsed && !mobileOpen
              ? 'opacity-0 invisible lg:opacity-0 lg:invisible'
              : 'opacity-100 visible'
          )}
        >
          {/* Logo / Header */}
          <div className='px-3 py-4 border-b border-gray-200/50 dark:border-gray-800/50'>
            <div className='flex flex-col items-start gap-3'>
              {/* Logo - légèrement réduit */}
              <Link
                href='/'
                className='h-9 w-9 to-blue-600 rounded-xl flex items-center justify-center shadow-md'
              >
                <Image
                  src='/favicon.png'
                  alt='Logo'
                  width={40}
                  height={40}
                  className='object-contain w-full h-full rounded'
                />
              </Link>

              {/* Titre et boutons */}
              <div className='flex items-center justify-between w-full'>
                {(!collapsed || mobileOpen) && (
                  <h1 className='text-base font-bold text-gray-800 dark:text-white'>
                    Administrateur
                  </h1>
                )}

                <div className='flex items-center gap-1'>
                  {mobileOpen && (
                    <button
                      onClick={() => setMobileOpen(false)}
                      className='p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors lg:hidden'
                      title='Fermer la sidebar'
                    >
                      <MoveLeft className='h-4 w-4 text-gray-500 dark:text-gray-400' />
                    </button>
                  )}

                  {!collapsed && onToggle && !mobileOpen && (
                    <button
                      onClick={onToggle}
                      className='p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors hidden lg:block'
                      title='Rétracter la sidebar'
                    >
                      <ChevronLeft className='h-4 w-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200' />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* WebSocket Status */}
            {(!collapsed || mobileOpen) && (
              <div className='mt-2'>
                <WebSocketStatus namespace='users' showDetailed={false} />
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className='flex-1 py-4 px-2 overflow-y-auto no-scrollbar'>
            <nav className='space-y-1'>
              {navigationConfig.map(item => (
                <Link
                  key={item.href}
                  href={`${basePath}${item.href}`}
                  className={cn(
                    'flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap',
                    isActive(item.href)
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                      : 'text-gray-600 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400'
                  )}
                >
                  <span className={cn(
                    'transition-colors flex-shrink-0',
                    isActive(item.href)
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-gray-500 group-hover:text-red-500'
                  )}>
                    {item.icon}
                  </span>
                  <span className='flex-1 truncate text-sm'>{item.title}</span>
                  {item.title === 'Messages' && unreadCount > 0 && (
                    <span className='bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full flex-shrink-0'>
                      {unreadCount}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Footer avec utilisateur et actions */}
          <div className='p-3 border-t border-gray-200/50 dark:border-gray-800/50 space-y-2'>
            {(!collapsed || mobileOpen) && (
              <>
                {/* Infos utilisateur - version compacte */}
                <div className='flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group'>
                  <div className='h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-medium shadow-sm overflow-hidden flex-shrink-0'>
                    {user?.avatarUrl ? (
                      <img
                        src={user?.avatarUrl}
                        alt='Avatar'
                        className='w-full h-full object-cover'
                      />
                    ) : (
                      <span className='text-xs font-semibold'>
                        {user?.firstName?.charAt(0)?.toUpperCase() ||
                         user?.email?.charAt(0)?.toUpperCase() ||
                         'U'}
                      </span>
                    )}
                  </div>
                  <div className='flex-1 min-w-0'>
                    <p className='text-xs font-medium text-gray-800 dark:text-white truncate'>
                      {user ? `${user.firstName} ${user.lastName}` : ''}
                    </p>
                    <p className='text-xs text-gray-500 dark:text-gray-400 truncate'>
                      {user?.email}
                    </p>
                  </div>
                </div>

                {/* Bouton logout simple - version compacte */}
                <button
                  onClick={handleSimpleLogout}
                  className='w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-200 cursor-pointer'
                >
                  <Power className='h-3.5 w-3.5 text-gray-600 dark:text-gray-400 flex-shrink-0' />
                  <span className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                    Se déconnecter
                  </span>
                </button>

                {/* Bouton logoutAll admin - version compacte */}
                {user?.role === 'ADMIN' && (
                  <button
                    onClick={handleLogout}
                    className='w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 transition-all duration-200 cursor-pointer'
                  >
                    <Shield className='h-3.5 w-3.5 text-red-600 dark:text-red-400 flex-shrink-0' />
                    <span className='text-xs font-medium text-red-600 dark:text-red-400'>
                      Déconnecter tous
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Bouton toggle pour sidebar collapsed - visible uniquement quand collapsed=true ET pas en mobile */}
      {collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className={cn(
            'fixed z-50 bg-white dark:bg-gray-900 rounded-lg p-1.5 shadow-lg border border-gray-200 dark:border-gray-800',
            'hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200',
            'top-1/2 -translate-y-1/2 left-4'
          )}
          aria-label="Déplier la sidebar"
          title="Déplier la sidebar"
        >
          <ChevronRight className='h-4 w-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200' />
        </button>
      )}

      {/* Modal de confirmation de déconnexion */}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        title={
          user?.role === 'ADMIN'
            ? 'Déconnexion globale'
            : 'Confirmer la déconnexion'
        }
        message={
          user?.role === 'ADMIN'
            ? 'Vous êtes sur le point de déconnecter tous les utilisateurs connectés (sauf vous-même). Cette action forcera tous les autres utilisateurs à se reconnecter. Êtes-vous sûr de vouloir continuer ?'
            : 'Êtes-vous sûr de vouloir vous déconnecter de votre session ?'
        }
        confirmLabel='Oui, déconnecter'
        cancelLabel='Non, annuler'
        variant='danger'
        onConfirm={handleConfirmLogout}
        onCancel={handleCancelLogout}
      />
    </>
  );
}