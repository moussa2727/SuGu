// app/(main)/product/[slug]/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Heart,
  ShoppingCart,
  Star,
  ChevronRight,
  ChevronLeft,
  Package,
  Truck,
  Shield,
  RotateCcw,
  Minus,
  Plus,
  Share2,
  ZoomIn,
  Tag,
  CheckCircle,
  XCircle,
  AlertCircle,
  MessageSquare,
  ThumbsUp,
  User,
} from "lucide-react";
import { useCart } from "@/src/hooks/useCart";
import { useFavorites } from "@/src/hooks/useFavorites";
import { useReviewsRealtime } from "@/src/hooks/useReview";
import { useProductWatch } from "@/src/hooks/useProduct";
import { cn } from "@/src/lib/utils";
import { useProductStore } from "@/src/stores/product.store";
import { useReviewStore } from "@/src/stores/review.store";
import type { ProductDetail } from "@/src/types/product";
import { toast } from "sonner";

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const router = useRouter();

  // Stores
  const fetchProductBySlug = useProductStore((s) => s.fetchProductBySlug);
  const fetchProductDetails = useProductStore((s) => s.fetchProductDetails);
  const fetchProductReviews = useReviewStore((s) => s.fetchProductReviews);
  const fetchRatingSummary = useReviewStore((s) => s.fetchRatingSummary);
  const reviews = useReviewStore((s) => s.reviews);
  const ratingSummary = useReviewStore((s) => s.ratingSummary);
  const reviewsLoading = useReviewStore((s) => s.isLoading);

  const { addToCart, isLoading: cartLoading } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  // State
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "description" | "reviews" | "specs"
  >("description");
  const [isZoomed, setIsZoomed] = useState(false);

  // WebSocket
  useReviewsRealtime({ productId: product?.id });
  useProductWatch(product?.id);

  useEffect(() => {
    if (!slug) return;
    setPageLoading(true);
    setPageError(false);

    const load = async () => {
      try {
        const basic = await fetchProductBySlug(slug);
        const productId = basic?.id;

        if (!productId) {
          toast.error("Produit introuvable");
          setPageError(true);
          setPageLoading(false);
          return;
        }

        const detail = await fetchProductDetails(productId);

        if (detail?.id) {
          setProduct(detail as unknown as ProductDetail);
        } else {
          setProduct(basic as unknown as ProductDetail);
        }

        fetchProductReviews(productId).catch(() => {});
        fetchRatingSummary(productId).catch(() => {});
      } catch (err) {
        toast.error("Erreur lors du chargement du produit");
        setPageError(true);
      } finally {
        setPageLoading(false);
      }
    };

    load();
  }, [
    slug,
    fetchProductBySlug,
    fetchProductDetails,
    fetchProductReviews,
    fetchRatingSummary,
  ]);

  const handleAddToCart = useCallback(async () => {
    if (!product) return;
    setIsAdding(true);
    try {
      await addToCart({ productId: product.id, quantity });
      toast.success(`${product.name} ajouté au panier`);
    } catch {
      toast.error("Erreur lors de l'ajout au panier");
    } finally {
      setIsAdding(false);
    }
  }, [product, quantity, addToCart]);

  const handleToggleFavorite = useCallback(async () => {
    if (!product) return;
    try {
      await toggleFavorite(product.id);
      toast.success(
        isFavorite(product.id) ? "Retiré des favoris" : "Ajouté aux favoris",
      );
    } catch {
      toast.error("Erreur favoris");
    }
  }, [product, isFavorite, toggleFavorite]);

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({ title: product?.name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Lien copié !");
    }
  }, [product]);

  if (pageLoading && !product) {
    return <ProductDetailSkeleton />;
  }

  if (pageError || (!pageLoading && !product)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <AlertCircle className="h-12 w-12 text-red-400" />
        <p className="text-blue-700 font-medium">Produit introuvable</p>
        <Link
          href="/products"
          className="text-red-500 hover:text-red-600 text-sm underline"
        >
          Retour aux produits
        </Link>
      </div>
    );
  }

  if (!product) return null;

  const images = product.images?.length
    ? product.images.map((img: any) => img.url || img.photoUrl || "")
    : [product.photoUrl || "/images/placeholder-product.jpg"];

  const finalPrice = product.discountPrice ?? product.price ?? 0;
  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.price > 0 &&
    product.discountPrice < product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.price - (product.discountPrice || 0)) / product.price) * 100,
      )
    : 0;
  const isOutOfStock =
    product.isOutOfStock || (product.stockQuantity ?? 0) <= 0;
  const isFav = isFavorite(product.id);
  const maxQty = Math.min(product.stockQuantity ?? 10, 10);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Fil d'Ariane */}
      <div className="bg-white border-b border-blue-100">
        <div className="container mx-auto px-4 py-3">
          <nav className="flex items-center gap-1.5 text-xs text-blue-400">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              Accueil
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link
              href="/products"
              className="hover:text-blue-600 transition-colors"
            >
              Produits
            </Link>
            {product.category && (
              <>
                <ChevronRight className="h-3 w-3" />
                <Link
                  href={`/products?category=${product.category.id}`}
                  className="hover:text-blue-600 transition-colors"
                >
                  {product.category.name}
                </Link>
              </>
            )}
            <ChevronRight className="h-3 w-3" />
            <span className="text-blue-700 font-medium line-clamp-1 max-w-40">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Section principale */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Galerie */}
          <div className="space-y-3">
            <div
              className="relative bg-white border border-blue-100 rounded-xl overflow-hidden aspect-square cursor-zoom-in"
              onClick={() => setIsZoomed(!isZoomed)}
            >
              {hasDiscount && (
                <span className="absolute top-3 left-3 z-10 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                  -{discountPercent}%
                </span>
              )}
              {isOutOfStock && (
                <span className="absolute top-3 right-3 z-10 bg-gray-500 text-white text-xs font-bold px-2 py-1 rounded">
                  Rupture de stock
                </span>
              )}
              <button
                className="absolute bottom-3 right-3 z-10 p-1.5 bg-white/80 backdrop-blur-sm rounded-lg border border-blue-100 text-blue-600 hover:text-blue-800 transition-colors"
                aria-label="Zoomer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <Image
                src={images[selectedImage]}
                alt={product.name}
                fill
                className="object-contain p-4 transition-transform duration-300 hover:scale-105"
                priority
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "/images/placeholder-product.jpg";
                }}
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage((i) => Math.max(0, i - 1));
                    }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-1.5 bg-white rounded-full border border-blue-100 text-blue-600 hover:text-red-500 shadow-sm disabled:opacity-30 transition-colors"
                    disabled={selectedImage === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage((i) =>
                        Math.min(images.length - 1, i + 1),
                      );
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1.5 bg-white rounded-full border border-blue-100 text-blue-600 hover:text-red-500 shadow-sm disabled:opacity-30 transition-colors"
                    disabled={selectedImage === images.length - 1}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      "shrink-0 w-16 h-16 rounded-lg border-2 overflow-hidden bg-white transition-all duration-200",
                      selectedImage === i
                        ? "border-red-400 shadow-sm"
                        : "border-blue-100 hover:border-blue-300",
                    )}
                  >
                    <div className="relative w-full h-full">
                      <Image
                        src={img}
                        alt={`Vue ${i + 1}`}
                        fill
                        className="object-contain p-1"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Infos produit */}
          <div className="space-y-5">
            <div>
              {product.category && (
                <Link
                  href={`/products?category=${product.category.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 mb-2 transition-colors"
                >
                  <Tag className="h-3 w-3" />
                  {product.category.name}
                </Link>
              )}
              <h1 className="text-2xl font-bold text-blue-900 leading-tight mb-2">
                {product.name}
              </h1>
              {product.reference && (
                <p className="text-xs text-blue-400">
                  Réf: <span className="font-mono">{product.reference}</span>
                </p>
              )}
              {(product.averageRating ?? 0) > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-4 w-4",
                          i < Math.round(product.averageRating ?? 0)
                            ? "text-yellow-400 fill-yellow-400"
                            : "text-gray-200 fill-gray-200",
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-blue-700">
                    {(product.averageRating ?? 0).toFixed(1)}
                  </span>
                  <button
                    onClick={() => setActiveTab("reviews")}
                    className="text-xs text-blue-400 hover:text-blue-600 transition-colors"
                  >
                    ({product.reviewCount ?? 0} avis)
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-blue-50" />

            <div className="flex items-end gap-3">
              <span className="text-3xl font-bold text-red-500">
                {finalPrice.toLocaleString("fr-FR")} FCFA
              </span>
              {hasDiscount && (
                <div className="flex flex-col">
                  <span className="text-sm text-blue-400 line-through">
                    {product.price.toLocaleString("fr-FR")} FCFA
                  </span>
                  <span className="text-xs font-medium text-green-600">
                    Économisez{" "}
                    {(product.price - finalPrice).toLocaleString("fr-FR")} FCFA
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isOutOfStock ? (
                <>
                  <XCircle className="h-4 w-4 text-red-400" />
                  <span className="text-sm text-red-500 font-medium">
                    Rupture de stock
                  </span>
                </>
              ) : (product.stockQuantity ?? 0) <= 5 ? (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  <span className="text-sm text-amber-600 font-medium">
                    Plus que {product.stockQuantity} en stock
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600 font-medium">
                    En stock
                  </span>
                </>
              )}
            </div>

            {!isOutOfStock && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-blue-600 font-medium">
                    Quantité
                  </span>
                  <div className="flex items-center border border-blue-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="px-3 py-2 text-blue-600 hover:bg-blue-50 disabled:opacity-30 transition-colors"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-4 py-2 text-sm font-semibold text-blue-800 border-x border-blue-200 min-w-12 text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={() =>
                        setQuantity((q) => Math.min(maxQty, q + 1))
                      }
                      disabled={quantity >= maxQty}
                      className="px-3 py-2 text-blue-600 hover:bg-blue-50 disabled:opacity-30 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={isAdding || cartLoading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-60 shadow-sm"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {isAdding ? "Ajout en cours..." : "Ajouter au panier"}
                  </button>
                  <button
                    onClick={handleToggleFavorite}
                    className={cn(
                      "p-3 rounded-xl border-2 transition-all duration-200 active:scale-95",
                      isFav
                        ? "border-red-300 bg-red-50 text-red-500"
                        : "border-blue-200 bg-white text-blue-400 hover:border-red-300 hover:text-red-400",
                    )}
                    aria-label={
                      isFav ? "Retirer des favoris" : "Ajouter aux favoris"
                    }
                  >
                    <Heart className={cn("h-5 w-5", isFav && "fill-current")} />
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-3 rounded-xl border-2 border-blue-200 bg-white text-blue-400 hover:border-blue-300 hover:text-blue-600 transition-all duration-200"
                    aria-label="Partager"
                  >
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: Truck, label: "Livraison rapide", sub: "Sous 24-48h" },
                {
                  icon: Shield,
                  label: "Paiement sécurisé",
                  sub: "100% protégé",
                },
                { icon: RotateCcw, label: "Retour facile", sub: "30 jours" },
                {
                  icon: Package,
                  label: "Emballage soigné",
                  sub: "Garanti intact",
                },
              ].map(({ icon: Icon, label, sub }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 p-3 bg-white border border-blue-100 rounded-xl"
                >
                  <div className="p-2 bg-blue-50 rounded-lg shrink-0">
                    <Icon className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-blue-800">
                      {label}
                    </p>
                    <p className="text-[10px] text-blue-400">{sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="text-[11px] px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full border border-blue-100"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Onglets */}
        <div className="bg-white border border-blue-100 rounded-xl overflow-hidden mb-12">
          <div className="flex border-b border-blue-100">
            {[
              { id: "description", label: "Description" },
              { id: "specs", label: "Caractéristiques" },
              { id: "reviews", label: `Avis (${product.reviewCount ?? 0})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "px-6 py-4 text-sm font-medium transition-all duration-200 border-b-2",
                  activeTab === tab.id
                    ? "border-red-500 text-red-500 bg-red-50/50"
                    : "border-transparent text-blue-500 hover:text-blue-700 hover:bg-blue-50/50",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === "description" && (
              <div className="prose prose-blue max-w-none">
                {product.description ? (
                  <div
                    className="text-blue-700 text-sm leading-relaxed whitespace-pre-line"
                    dangerouslySetInnerHTML={{
                      __html: product.description.replace(/\n/g, "<br/>"),
                    }}
                  />
                ) : (
                  <p className="text-blue-400 text-sm italic">
                    Aucune description disponible.
                  </p>
                )}
              </div>
            )}

            {activeTab === "specs" && (
              <div className="divide-y divide-blue-50">
                {[
                  { label: "Référence", value: product.reference, mono: true },
                  { label: "Catégorie", value: product.category?.name },
                  {
                    label: "Prix",
                    value: product.price.toLocaleString("fr-FR") + " FCFA",
                  },
                  ...(product.discountPrice
                    ? [
                        {
                          label: "Prix remisé",
                          value:
                            product.discountPrice.toLocaleString("fr-FR") +
                            " FCFA",
                        },
                      ]
                    : []),
                  {
                    label: "Stock disponible",
                    value: product.stockQuantity + " unités",
                  },
                  {
                    label: "Seuil stock faible",
                    value: product.lowStockThreshold + " unités",
                  },
                  {
                    label: "Total vendu",
                    value: product.totalSold + " unités",
                  },
                  ...(product.manager
                    ? [{ label: "Vendeur", value: product.manager.companyName }]
                    : []),
                ].map((row) => (
                  <div key={row.label} className="flex py-3">
                    <span className="w-1/3 text-sm font-medium text-blue-700">
                      {row.label}
                    </span>
                    <span
                      className={
                        row.mono
                          ? "text-sm text-blue-600 font-mono"
                          : "text-sm text-blue-600"
                      }
                    >
                      {row.value ?? "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-6">
                {ratingSummary && (
                  <div className="flex gap-8 p-5 bg-blue-50 rounded-xl border border-blue-100">
                    <div className="text-center shrink-0">
                      <div className="text-5xl font-bold text-blue-800">
                        {(ratingSummary.averageRating ?? 0).toFixed(1)}
                      </div>
                      <div className="flex items-center justify-center gap-0.5 my-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-4 w-4",
                              i < Math.round(ratingSummary.averageRating ?? 0)
                                ? "text-yellow-400 fill-yellow-400"
                                : "text-gray-200 fill-gray-200",
                            )}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-blue-400">
                        {ratingSummary.totalReviews} avis
                      </p>
                    </div>
                    {ratingSummary.distribution && (
                      <div className="flex-1 space-y-1.5">
                        {[5, 4, 3, 2, 1].map((star) => {
                          const count = ratingSummary.distribution?.[star] ?? 0;
                          const pct =
                            ratingSummary.totalReviews > 0
                              ? (count / ratingSummary.totalReviews) * 100
                              : 0;
                          return (
                            <div key={star} className="flex items-center gap-2">
                              <span className="text-xs text-blue-500 w-6 text-right">
                                {star}
                              </span>
                              <Star className="h-3 w-3 text-yellow-400 fill-yellow-400 shrink-0" />
                              <div className="flex-1 bg-blue-100 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-yellow-400 h-full rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-xs text-blue-400 w-8">
                                {count}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {reviewsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse space-y-2">
                        <div className="h-4 bg-blue-100 rounded w-1/4" />
                        <div className="h-3 bg-blue-100 rounded w-3/4" />
                        <div className="h-3 bg-blue-100 rounded w-2/3" />
                      </div>
                    ))}
                  </div>
                ) : reviews.length > 0 ? (
                  <div className="space-y-5">
                    {reviews.map((review) => (
                      <div
                        key={review.id}
                        className="border-b border-blue-50 pb-5 last:border-0"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <User className="h-4 w-4 text-blue-400" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-semibold text-blue-800">
                                {(review as any).user?.firstName ||
                                  (review as any).userName ||
                                  "Anonyme"}
                              </span>
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={cn(
                                      "h-3 w-3",
                                      i < review.rating
                                        ? "text-yellow-400 fill-yellow-400"
                                        : "text-gray-200 fill-gray-200",
                                    )}
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-blue-300">
                                {new Date(review.createdAt).toLocaleDateString(
                                  "fr-FR",
                                )}
                              </span>
                            </div>
                            {review.title && (
                              <p className="text-sm font-medium text-blue-700 mb-1">
                                {review.title}
                              </p>
                            )}
                            <p className="text-sm text-blue-600 leading-relaxed">
                              {review.comment}
                            </p>
                            {(review.likeCount ?? 0) > 0 && (
                              <div className="flex items-center gap-1 mt-2 text-xs text-blue-400">
                                <ThumbsUp className="h-3 w-3" />
                                <span>
                                  {review.likeCount} personnes ont trouvé cet
                                  avis utile
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <MessageSquare className="h-10 w-10 text-blue-200 mx-auto mb-3" />
                    <p className="text-blue-400 text-sm">
                      Aucun avis pour ce produit.
                    </p>
                    <p className="text-blue-300 text-xs mt-1">
                      Soyez le premier à donner votre avis !
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-blue-100 h-10" />
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-square bg-blue-100 rounded-xl" />
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="h-3 bg-blue-100 rounded w-24" />
              <div className="h-7 bg-blue-100 rounded w-3/4" />
              <div className="h-3 bg-blue-100 rounded w-32" />
            </div>
            <div className="border-t border-blue-50" />
            <div className="h-9 bg-blue-100 rounded w-48" />
            <div className="h-4 bg-blue-100 rounded w-32" />
            <div className="space-y-2">
              <div className="h-4 bg-blue-100 rounded w-24" />
              <div className="flex gap-2">
                <div className="h-12 bg-blue-100 rounded-xl flex-1" />
                <div className="h-12 w-12 bg-blue-100 rounded-xl" />
                <div className="h-12 w-12 bg-blue-100 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-16 bg-blue-100 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
