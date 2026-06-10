"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Star,
  Search,
  Filter,
  RefreshCw,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Shield,
  Lock,
  Loader2,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useAnalytics } from "@/src/hooks/useAnalytics";
import { useAuth } from "@/src/hooks/useAuth";
import { useProduct } from "@/src/hooks/useProduct";
import { useReview } from "@/src/hooks/useReview";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";
import { moderateReviewSchema } from "@/validators/review.validator";
import type { ModerateReviewFormData } from "@/validators/review.validator";

export default function ManagerReviewsPage() {
  const { user, isAuthenticated } = useAuth();
  const isManager = user?.role === "MANAGER";
  const isAdmin = user?.role === "ADMIN";
  const canModerateReviews = isManager || isAdmin;

  const {
    reviews,
    isLoading: reviewsLoading,
    error: reviewsError,
    fetchProductReviewsForManager,
    moderateReview,
    clearError: clearReviewError,
  } = useReview();

  const { fetchManagerProducts, products: managerProducts } = useProduct();

  const { fetchManagerDashboard } = useAnalytics();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);

  const fetchManagerReviews = useCallback(async () => {
    if (!user?.id) return;

    setIsInitialLoading(true);
    clearReviewError();

    try {
      // Fetch manager's products first
      await fetchManagerProducts(true);

      // If a specific product is selected, fetch its reviews
      if (selectedProduct) {
        await fetchProductReviewsForManager(selectedProduct);
      } else {
        // Fetch reviews for all manager's products
        if (managerProducts && managerProducts.length > 0) {
          await Promise.all(
            managerProducts.map((product) =>
              fetchProductReviewsForManager(product.id),
            ),
          );
        }
      }

      // Track analytics for review view
      await fetchManagerDashboard(user.id);
    } catch (error) {
      console.error("Error fetching manager reviews:", error);
    } finally {
      setIsInitialLoading(false);
    }
  }, [
    user?.id,
    selectedProduct,
    managerProducts,
    fetchManagerProducts,
    fetchProductReviewsForManager,
    fetchManagerDashboard,
    clearReviewError,
  ]);

  useEffect(() => {
    if (isAuthenticated && canModerateReviews) {
      fetchManagerReviews();
    }
  }, [isAuthenticated, canModerateReviews, fetchManagerReviews]);

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
        }`}
      />
    ));
  };

  const handleModerate = async (reviewId: string, isVisible: boolean) => {
    try {
      // Validate moderation data using Zod schema
      const moderationData: ModerateReviewFormData = {
        isVisible,
        isVerified: false,
      };

      const validatedData = moderateReviewSchema.parse(moderationData);

      await moderateReview(reviewId, validatedData);

      // Track analytics for moderation action
      if (user?.id) {
        await fetchManagerDashboard(user.id);
      }
    } catch (error) {
      console.error("Error moderating review:", error);
      if (error instanceof Error) {
        console.error("Validation error:", error.message);
      }
    }
  };

  // Accès réservé aux gestionnaires et administrateurs
  if (!canModerateReviews) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="bg-red-100 p-4 rounded-full">
          <Shield className="h-16 w-16 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Accès Réservé</h2>
        <p className="text-gray-600 text-center max-w-md">
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          gestionnaires et administrateurs peuvent modérer les avis.
        </p>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Lock className="h-4 w-4" />
          <span>Rôle requis: MANAGER ou ADMIN</span>
        </div>
      </div>
    );
  }

  const filteredReviews =
    reviews?.filter((review) => {
      const matchesSearch =
        review.comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${review.userFirstName} ${review.userLastName}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      const matchesRating =
        filterRating === "all" || review.rating === parseInt(filterRating);
      return matchesSearch && matchesRating;
    }) || [];

  const averageRating = reviews?.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <ManagerPageShell
      title="Mes Avis"
      description="Modérez et suivez les avis de vos produits"
      accent="blue"
      actions={
        <Button
          variant="outline"
          onClick={() => fetchManagerReviews()}
          disabled={isInitialLoading || reviewsLoading}
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isInitialLoading || reviewsLoading ? "animate-spin" : ""}`}
          />
          Actualiser
        </Button>
      }
    >
      {isInitialLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Avis
                </CardTitle>
                <MessageSquare className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {reviews?.length || 0}
                </div>
                <p className="text-sm text-gray-600">Avis reçus</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Note Moyenne
                </CardTitle>
                <Star className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {averageRating.toFixed(1)}
                </div>
                <div className="flex items-center space-x-1">
                  {getRatingStars(Math.round(averageRating))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  5 étoiles
                </CardTitle>
                <ThumbsUp className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">
                  {reviews?.filter((r) => r.rating === 5).length || 0}
                </div>
                <p className="text-sm text-gray-600">Avis positifs</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>Liste des Avis</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Rechercher..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-48"
                    />
                  </div>
                  <Select
                    value={selectedProduct || "all"}
                    onValueChange={(value) =>
                      setSelectedProduct(value === "all" ? null : value)
                    }
                  >
                    <SelectTrigger className="w-48">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Tous les produits" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les produits</SelectItem>
                      {managerProducts?.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterRating} onValueChange={setFilterRating}>
                    <SelectTrigger className="w-32">
                      <Star className="h-4 w-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="5">5 étoiles</SelectItem>
                      <SelectItem value="4">4 étoiles</SelectItem>
                      <SelectItem value="3">3 étoiles</SelectItem>
                      <SelectItem value="2">2 étoiles</SelectItem>
                      <SelectItem value="1">1 étoile</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {reviewsError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {reviewsError}
                </div>
              )}
              {reviewsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                </div>
              ) : filteredReviews.length > 0 ? (
                <div className="space-y-4">
                  {filteredReviews.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <span className="font-medium text-gray-900">
                              {review.userFirstName} {review.userLastName}
                            </span>
                            <div className="flex items-center space-x-1">
                              {getRatingStars(review.rating)}
                            </div>
                            {review.isVisible ? (
                              <Badge variant="success" size="sm">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Visible
                              </Badge>
                            ) : (
                              <Badge variant="warning" size="sm">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Masqué
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {review.comment}
                          </p>
                          <p className="text-xs text-gray-500">
                            ID Produit: {review.productId}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleModerate(review.id, true)}
                            disabled={reviewsLoading}
                          >
                            <ThumbsUp className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleModerate(review.id, false)}
                            disabled={reviewsLoading}
                          >
                            <ThumbsDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Aucun avis trouvé</p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </ManagerPageShell>
  );
}
