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
  X,
  MoveLeft,
  Tag,
  Bell,
  Layers,
  UserCog,
  Warehouse,
} from 'lucide-react';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
import { WebSocketStatus } from '@/src/components/websocket/WebSocketStatus';
import { useAuth } from '@/src/hooks/useAuth';
import { useContacts } from '@/src/hooks/useContacts';
import { cn } from '@/src/lib/utils';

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

// Configuration de la navigation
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
  const { unreadCount } = useContacts();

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
      // Utiliser une classe CSS au lieu de manipuler le style directement
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('sidebar-open');
      }
    }

    return () => {
      isMountedRef.current = false;

      // Remove listeners only if they were added
      if (handleClickOutsideRef.current) {
        document.removeEventListener(
          'mousedown',
          handleClickOutsideRef.current
        );
      }
      if (handleScrollRef.current) {
        window.removeEventListener('scroll', handleScrollRef.current);
      }

      // Guard against removeChild errors during hot reload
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
      {/* Mobile menu button - N'apparaît que sur mobile ET quand la sidebar n'est pas ouverte en mobile */}
      <button
        onClick={() => setMobileOpen(true)}
        className='fixed top-4 left-4 z-50 lg:hidden bg-white rounded-lg p-2 shadow-md border border-gray-200 hover:bg-gray-50 transition-colors'
      >
        <Menu className='h-5 w-5 text-gray-600' />
      </button>

      {/* Sidebar */}
      <aside
        id='admin-sidebar'
        className={cn(
          'fixed top-0 left-0 z-50 h-screen bg-gray-900/95 backdrop-blur-xl border-r border-white/20 transition-all duration-300 ease-in-out flex flex-col shadow-xl',

          collapsed && !mobileOpen ? 'w-0' : 'w-52',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          className
        )}
      >
        {/* Contenu avec opacité et visibilité conditionnelles */}
        <div
          className={cn(
            'w-52 h-full flex flex-col transition-all duration-300',
            collapsed && !mobileOpen
              ? 'opacity-0 invisible'
              : 'opacity-100 visible'
          )}
        >
          {/* Logo / Header */}
          <div className='px-4 py-2 border-b border-white bg-transparent'>
            {/* Logo et boutons - MODIFICATION: Stack vertical */}
            <div className='flex flex-col items-start'>
              {/* Logo centré ou à gauche */}
              <Link
                href='/'
                className='h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm'
              >
                <Image
                  src='/favicon.png'
                  alt='Logo'
                  width={45}
                  height={45}
                  className='object-contain w-full h-full rounded'
                />
              </Link>

              {/* Titre Gestionnaire - à gauche (start) et boutons dans une rangée */}
              <div className='flex items-center justify-between w-full'>
                {(mobileOpen || !collapsed) && (
                  <h1 className='text-lg font-bold text-white'>
                    Administrateur
                  </h1>
                )}

                {/* Boutons de contrôle */}
                <div className='flex items-center gap-2'>
                  {/* Bouton de fermeture mobile */}
                  {mobileOpen && (
                    <button
                      onClick={() => setMobileOpen(false)}
                      className='p-1 rounded-lg hover:bg-white/10 transition-colors lg:hidden'
                      title='Fermer la sidebar'
                    >
                      <MoveLeft className='h-5 w-5 text-white' />
                    </button>
                  )}

                  {/* Bouton de rétraction desktop */}
                  {!collapsed && onToggle && !mobileOpen && (
                    <button
                      onClick={onToggle}
                      className='p-1 rounded-lg hover:bg-white/10 transition-colors hidden lg:block'
                      title='Rétracter la sidebar'
                    >
                      <ChevronLeft className='h-5 w-5 text-gray-400 hover:text-white' />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* WebSocket Status - visible sur mobile et desktop */}
            {(mobileOpen || !collapsed) && (
              <div>
                <WebSocketStatus />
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
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive(item.href)
                      ? 'bg-blue-600/20 text-blue-400 border-l-2 border-blue-400'
                      : 'text-white hover:bg-white/10 hover:text-white'
                  )}
                >
                  {item.icon}
                  <span className='flex-1'>{item.title}</span>
                  {item.title === 'Messages' && unreadCount > 0 && (
                    <span className='bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full'>
                      {unreadCount}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Footer avec utilisateur et actions */}
          <div className='p-4 border-t border-white space-y-3'>
            {mobileOpen || !collapsed ? (
              <>
                {/* Infos utilisateur */}
                <div className='flex items-center gap-3 p-2 rounded-lg hover:bg-white/10 transition-colors group'>
                  <div className='h-9 w-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium shadow-sm overflow-hidden'>
                    {user?.avatarUrl ? (
                      <img
                        src={user?.avatarUrl}
                        alt='Avatar'
                        className='w-full h-full object-cover'
                      />
                    ) : (
                      <span>{user?.firstName?.charAt(0)}</span>
                    )}
                  </div>
                  <div className='flex-1 min-w-0'>
                    <p className='text-sm font-medium text-white truncate'>
                      {user ? `${user.firstName} ${user.lastName}` : ''}
                    </p>
                    <p className='text-xs text-gray-400 truncate'>
                      {user?.email}
                    </p>
                  </div>
                </div>

                {/* Bouton logout simple */}
                <button
                  onClick={handleSimpleLogout}
                  className='w-full flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg bg-gray-600/20 hover:bg-gray-600 hover:text-white transition-all duration-200 group border border-gray-500/30 hover:border-gray-600 cursor-pointer'
                >
                  <Power className='h-5 w-5 text-gray-400 group-hover:text-white transition-colors' />
                  <span className='text-sm font-semibold text-gray-400 group-hover:text-white'>
                    Se déconnecter
                  </span>
                </button>

                {/* Bouton logoutAll admin */}
                {user?.role === 'ADMIN' && (
                  <button
                    onClick={handleLogout}
                    className='w-full flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg bg-red-600/20 hover:bg-red-600 hover:text-white transition-all duration-200 group border border-red-500/30 hover:border-red-600 cursor-pointer'
                  >
                    <Shield className='h-5 w-5 text-red-400 group-hover:text-white transition-colors' />
                    <span className='text-sm font-semibold text-red-400 group-hover:text-white whitespace-nowrap'>
                      Déconnecter tous
                    </span>
                  </button>
                )}
              </>
            ) : null}
          </div>
        </div>
      </aside>

      {/* Bouton toggle pour sidebar collapsed - N'apparaît que quand collapsed est true ET pas en mode mobile ouvert */}
      {collapsed && onToggle && !mobileOpen && (
        <button
          onClick={onToggle}
          className='fixed top-20 left-4 z-50 bg-gray-800 rounded-lg p-2 shadow-lg border border-gray-700 hover:bg-gray-700 transition-colors -mt-16'
          title='Déplier la sidebar'
        >
          <ChevronRight className='h-5 w-5 text-gray-400 hover:text-white' />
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
