"use client";

import { useEffect, useState, type FormEvent, useRef, JSX } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  User,
  UserPlus,
  Menu,
  X,
  LogOut,
  Settings,
  Heart,
  Package,
  ShoppingCart,
} from "lucide-react";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";
import { CartIcon } from "@/src/components/cart/CartIcon";
import { useAuth } from "@/src/hooks/useAuth";
import { useCategory } from "@/src/hooks/useCategory";

interface HeaderProps {
  className?: string;
  variant?: "default" | "transparent" | "fixed";
  showSearch?: boolean;
  onSearchSubmit?: (term: string, categoryId?: string) => void;
}

export default function Header({
  className = "",
  variant = "fixed",
  showSearch = true,
  onSearchSubmit,
}: HeaderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Hooks d'état
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const {
    categoryTree,
    isLoading: categoriesLoading,
    fetchCategoryTree,
  } = useCategory();

  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    searchParams.get("category") || "",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerRef = useRef<HTMLElement>(null);

  // État pour savoir si les données sont prêtes à être affichées
  const [isReady, setIsReady] = useState(false);

  // Charger les catégories au montage
  useEffect(() => {
    fetchCategoryTree();
  }, [fetchCategoryTree]);

  // Attendre que l'auth et les catégories soient chargées
  useEffect(() => {
    // Dès que l'auth a fini de charger (même si non authentifié) et que les catégories sont chargées
    if (!authLoading && !categoriesLoading) {
      setIsReady(true);
    }
  }, [authLoading, categoriesLoading]);

  // Détecter le scroll pour l'apparence du header fixe
  useEffect(() => {
    if (variant === "fixed") {
      let ticking = false;

      const handleScroll = () => {
        if (!ticking) {
          requestAnimationFrame(() => {
            setIsScrolled(window.scrollY > 10);
            ticking = false;
          });
          ticking = true;
        }
      };

      window.addEventListener("scroll", handleScroll, { passive: true });
      return () => window.removeEventListener("scroll", handleScroll);
    }
  }, [variant]);

  // Mesurer la hauteur du header pour éviter le layout shift
  useEffect(() => {
    if (variant === "fixed" && headerRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setHeaderHeight(entry.contentRect.height);
        }
      });

      resizeObserver.observe(headerRef.current);
      return () => resizeObserver.disconnect();
    }
  }, [variant]);

  // Gestion du dropdown accessible
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isDropdownOpen) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isDropdownOpen]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchTerm.trim(), selectedCategoryId);
    } else if (searchTerm.trim() || selectedCategoryId) {
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (selectedCategoryId) params.set("category", selectedCategoryId);
      router.push(`/products?${params.toString()}`);
    }
  };

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    await logout();
    router.push("/");
  };

  // Fonction pour générer les options du select depuis l'arbre des catégories
  const renderCategoryOptions = (
    categoriesList: any[],
    level = 0,
  ): JSX.Element[] => {
    if (
      !categoriesList ||
      !Array.isArray(categoriesList) ||
      categoriesList.length === 0
    ) {
      return [];
    }

    const options: JSX.Element[] = [];

    for (const cat of categoriesList) {
      if (!cat) continue;

      options.push(
        <option key={cat.id} value={cat.id}>
          {"\u00A0".repeat(level * 2)}
          {cat.name}
        </option>,
      );

      if (
        cat.children &&
        Array.isArray(cat.children) &&
        cat.children.length > 0
      ) {
        options.push(...renderCategoryOptions(cat.children, level + 1));
      }
    }

    return options;
  };

  const variantStyles = {
    default: "bg-white border-b border-blue-100 relative",
    transparent: "bg-white/90 backdrop-blur-sm relative",
    fixed: cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
      isScrolled
        ? "bg-white shadow-md border-b border-blue-100"
        : "bg-white/95 backdrop-blur-sm border-b border-blue-100",
    ),
  };

  const categories = categoryTree;
  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`
    : user?.email?.split("@")[0] || "Mon compte";

  // Pendant le chargement, ne rien afficher du tout (ou garder le header vide mais avec la bonne hauteur)
  if (!isReady) {
    return (
      <header
        ref={headerRef}
        className={cn(variantStyles[variant], className)}
        style={{ visibility: "hidden" }}
      >
        <div className="mx-auto min-w-full px-4 sm:px-6 lg:px-8">
          <div className="h-16" />
        </div>
      </header>
    );
  }

  return (
    <>
      <header ref={headerRef} className={cn(variantStyles[variant], className)}>
        <div className="mx-auto min-w-full px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 py-3 lg:py-4">
            <div className="flex items-center justify-between lg:justify-start gap-4">
              {/* Logo */}
              <Link href="/" className="shrink-0">
                <Image
                  className="h-12 w-auto"
                  src="/favicon.png"
                  alt="Logo"
                  width={100}
                  height={100}
                  priority
                />
              </Link>

              {/* Barre de recherche */}
              {showSearch && (
                <div className="flex-1 max-w-2xl">
                  <form onSubmit={handleSearchSubmit} className="relative">
                    <div className="flex">
                      <select
                        value={selectedCategoryId}
                        onChange={(e) => setSelectedCategoryId(e.target.value)}
                        className="hidden sm:flex items-center border border-blue-200 border-r-0 rounded-l-full px-3 text-sm text-blue-700 cursor-pointer hover:bg-blue-100 transition-colors focus:ring-0 focus:outline-none focus:border-blue-400"
                        aria-label="Catégorie de produits"
                      >
                        <option value="">Toutes les catégories</option>
                        {renderCategoryOptions(categories)}
                      </select>

                      <Input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Rechercher des produits"
                        className="h-12 w-full border-blue-300 text-base placeholder:text-blue-400 focus:ring-0 focus:outline-none focus:border-blue-400 rounded-none sm:rounded-l-none sm:rounded-r-none"
                      />

                      <button
                        type="submit"
                        className="bg-red-500 px-6 rounded-r-full hover:bg-red-600 transition-colors flex items-center justify-center shadow-sm hover:shadow-md"
                        aria-label="Lancer la recherche"
                      >
                        <Search className="h-5 w-5 text-white" />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Actions desktop */}
              <div className="hidden lg:flex items-center gap-3 shrink-0 ml-auto">
                <CartIcon />

                <div className="relative" ref={dropdownRef}>
                  {isAuthenticated ? (
                    <>
                      <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                        aria-expanded={isDropdownOpen}
                      >
                        <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-red-500">
                            {user?.firstName?.[0] || user?.email?.[0] || "U"}
                          </span>
                        </div>
                        <span className="hidden xl:inline">{displayName}</span>
                      </button>

                      {isDropdownOpen && (
                        <div className="absolute top-full right-0 mt-1 w-56 bg-white rounded-lg shadow-lg z-50 border border-blue-100 overflow-hidden">
                          <div className="px-4 py-3 border-b border-blue-100 bg-blue-50/30">
                            <p className="text-sm font-semibold text-blue-800">
                              {user?.firstName} {user?.lastName}
                            </p>
                            <p className="text-xs text-blue-500 truncate">
                              {user?.email}
                            </p>
                            {user?.role && (
                              <span className="inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                                {user.role === "ADMIN" && "Administrateur"}
                                {user.role === "MANAGER" && "Manager"}
                                {user.role === "CLIENT" && "Client"}
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => {
                              router.push("/mon-compte");
                              setIsDropdownOpen(false);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-blue-700 hover:bg-blue-50"
                          >
                            <User className="h-4 w-4 text-blue-400" />
                            Mon profil
                          </button>

                          <button
                            onClick={() => {
                              router.push("/commandes");
                              setIsDropdownOpen(false);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-blue-700 hover:bg-blue-50"
                          >
                            <Package className="h-4 w-4 text-blue-400" />
                            Mes commandes
                          </button>

                          <button
                            onClick={() => {
                              router.push("/favoris");
                              setIsDropdownOpen(false);
                            }}
                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-blue-700 hover:bg-blue-50"
                          >
                            <Heart className="h-4 w-4 text-blue-400" />
                            Mes favoris
                          </button>

                          {user?.role === "ADMIN" && (
                            <button
                              onClick={() => {
                                router.push("/admin");
                                setIsDropdownOpen(false);
                              }}
                              className="flex w-full items-center gap-3 px-4 py-2 text-sm text-purple-700 hover:bg-purple-50 border-t border-blue-100"
                            >
                              <Settings className="h-4 w-4 text-purple-400" />
                              Administration
                            </button>
                          )}

                          {user?.role === "MANAGER" && (
                            <button
                              onClick={() => {
                                router.push("/manager");
                                setIsDropdownOpen(false);
                              }}
                              className="flex w-full items-center gap-3 px-4 py-2 text-sm text-green-700 hover:bg-green-50 border-t border-blue-100"
                            >
                              <Settings className="h-4 w-4 text-green-400" />
                              Espace Manager
                            </button>
                          )}

                          <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 border-t border-blue-100"
                          >
                            <LogOut className="h-4 w-4" />
                            Se déconnecter
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                        aria-expanded={isDropdownOpen}
                      >
                        <User className="h-4 w-4 text-red-400" />
                        <span>Connexion</span>
                      </button>

                      {isDropdownOpen && (
                        <div className="absolute top-full right-0 mt-1 w-48 bg-white rounded-lg shadow-lg z-50 border border-blue-100">
                          <button
                            onClick={() => {
                              router.push("/connexion");
                              setIsDropdownOpen(false);
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-blue-700 hover:bg-blue-50 rounded-t-lg"
                          >
                            <User className="h-4 w-4 text-red-400 inline-block mr-2" />
                            Se connecter
                          </button>
                          <button
                            onClick={() => {
                              router.push("/inscription");
                              setIsDropdownOpen(false);
                            }}
                            className="block w-full text-left px-4 py-2 text-sm text-blue-700 hover:bg-blue-50 rounded-b-lg"
                          >
                            <UserPlus className="h-4 w-4 text-red-400 inline-block mr-2" />
                            S'inscrire
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Menu mobile button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 transition-colors lg:hidden"
                aria-label={
                  mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"
                }
              >
                {mobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Menu mobile - affiché seulement si les données sont prêtes */}
      {mobileMenuOpen && isReady && (
        <div
          className="fixed inset-0 top-(--header-height) z-40 bg-white lg:hidden overflow-y-auto"
          style={
            { "--header-height": `${headerHeight}px` } as React.CSSProperties
          }
        >
          <div className="flex flex-col p-4 space-y-2">
            {isAuthenticated && user && (
              <div className="mb-2 p-3 bg-blue-50 rounded-lg">
                <p className="font-semibold text-blue-800">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-blue-500 truncate">{user.email}</p>
              </div>
            )}

            <div className="mb-4">
              <form onSubmit={handleSearchSubmit}>
                <div className="flex flex-col gap-2">
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    className="block w-full border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-700 bg-white cursor-pointer hover:bg-blue-50"
                  >
                    <option value="">Toutes les catégories</option>
                    {renderCategoryOptions(categories)}
                  </select>
                  <div className="flex">
                    <Input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Rechercher des produits"
                      className="flex-1 border-blue-300 rounded-l-lg focus:ring-0 focus:outline-0 focus:border-blue-400"
                    />
                    <button
                      type="submit"
                      className="bg-red-500 px-4 rounded-r-lg hover:bg-red-600"
                    >
                      <Search className="h-5 w-5 text-white" />
                    </button>
                  </div>
                </div>
              </form>
            </div>

            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-4 py-3 text-blue-700 hover:bg-blue-50"
            >
              <ShoppingCart className="h-5 w-5 text-blue-500" />
              Panier
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  href="/mon-compte"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-4 py-3 text-blue-600 hover:bg-blue-50"
                >
                  <User className="h-4 w-4 text-blue-400" />
                  Mon profil
                </Link>
                <Link
                  href="/commandes"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-4 py-3 text-blue-600 hover:bg-blue-50"
                >
                  <Package className="h-4 w-4 text-blue-400" />
                  Mes commandes
                </Link>
                <Link
                  href="/favoris"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-4 py-3 text-blue-600 hover:bg-blue-50"
                >
                  <Heart className="h-4 w-4 text-blue-400" />
                  Mes favoris
                </Link>
                {user?.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-4 py-3 text-purple-600 hover:bg-purple-50"
                  >
                    <Settings className="h-4 w-4" />
                    Administration
                  </Link>
                )}
                {user?.role === "MANAGER" && (
                  <Link
                    href="/manager"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-4 py-3 text-green-600 hover:bg-green-50"
                  >
                    <Settings className="h-4 w-4" />
                    Espace Manager
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-4 py-3 text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Se déconnecter
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    router.push("/connexion");
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg px-4 py-3 text-blue-600 hover:bg-blue-50"
                >
                  <User className="h-4 w-4 text-red-400" />
                  Se connecter
                </button>
                <button
                  onClick={() => {
                    router.push("/inscription");
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-white hover:bg-red-600"
                >
                  <UserPlus className="h-4 w-4" />
                  Créer un compte
                </button>
              </>
            )}

            <hr className="my-2 border-blue-100" />
          </div>
        </div>
      )}

      {variant === "fixed" && <div style={{ height: headerHeight }} />}
    </>
  );
}
