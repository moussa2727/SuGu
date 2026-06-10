"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { useOrder } from "@/src/hooks/useOrder";
import { OrderStatus, PaymentStatus } from "@/src/types/order";
import { ManagerPageShell } from "@/src/components/shared/managers/manager-page-shell";
import {
  updateOrderStatusSchema,
  type UpdateOrderStatusFormData,
} from "@/validators/order.validator";

export default function ManagerOrdersPage() {
  const { user, isAuthenticated } = useAuth();
  const isManager = user?.role === "MANAGER";
  const {
    orders,
    total,
    selectedOrder,
    isLoading,
    error,
    fetchOrders,
    fetchOrderById,
    updateOrderStatus,
    fetchCommissionSummary,
    commissionSummary,
    setSelectedOrder,
    clearError,
  } = useOrder();

  const { managerDashboard, fetchManagerDashboard } = useAnalytics();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  // Fetch orders and commission summary on mount
  useEffect(() => {
    if (isManager && isAuthenticated) {
      fetchOrders({ page: currentPage, limit });
      fetchCommissionSummary({ days: 30 });
      if (user?.id) {
        fetchManagerDashboard(user.id);
      }
    }
  }, [
    isManager,
    isAuthenticated,
    currentPage,
    limit,
    fetchOrders,
    fetchCommissionSummary,
    fetchManagerDashboard,
    user?.id,
  ]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(value);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getOrderStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "CONFIRMED":
        return <Package className="h-4 w-4 text-purple-500" />;
      case "SHIPPED":
        return <Truck className="h-4 w-4 text-green-500" />;
      case "DELIVERED":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "CANCELLED":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getOrderStatusColor = (
    status: OrderStatus,
  ): "warning" | "info" | "success" | "destructive" | "secondary" => {
    switch (status) {
      case "PENDING":
        return "warning";
      case "CONFIRMED":
        return "info";
      case "SHIPPED":
        return "success";
      case "DELIVERED":
        return "success";
      case "CANCELLED":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getPaymentStatusColor = (
    status: PaymentStatus,
  ): "warning" | "success" | "destructive" | "secondary" => {
    switch (status) {
      case "PENDING":
        return "warning";
      case "PAID":
        return "success";
      case "FAILED":
        return "destructive";
      case "REFUNDED":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getOrderStatusLabel = (status: OrderStatus) => {
    const labels: Record<OrderStatus, string> = {
      PENDING: "En attente",
      CONFIRMED: "Confirmée",
      SHIPPED: "Expédiée",
      DELIVERED: "Livrée",
      CANCELLED: "Annulée",
    };
    return labels[status] || status;
  };

  const getPaymentStatusLabel = (status: PaymentStatus) => {
    const labels: Record<PaymentStatus, string> = {
      PENDING: "En attente",
      PAID: "Payé",
      FAILED: "Échoué",
      REFUNDED: "Remboursé",
    };
    return labels[status] || status;
  };

  const handleViewOrder = async (orderId: string) => {
    await fetchOrderById(orderId);
  };

  const handleStatusChange = useCallback(
    async (orderId: string, newStatus: OrderStatus) => {
      clearError();

      // Validate with Zod schema
      const statusData: UpdateOrderStatusFormData = { orderStatus: newStatus };
      const result = updateOrderStatusSchema.safeParse(statusData);

      if (!result.success) {
        console.error("Validation error:", result.error);
        return;
      }

      await updateOrderStatus(orderId, result.data);

      // Track analytics for status change
      if (user?.id) {
        await fetchManagerDashboard(user.id);
        await fetchCommissionSummary({ days: 30 });
      }
    },
    [
      updateOrderStatus,
      clearError,
      fetchManagerDashboard,
      fetchCommissionSummary,
      user?.id,
    ],
  );

  const filteredOrders = orders.filter((order: any) => {
    const matchesSearch =
      order.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "all" || order.orderStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <ManagerPageShell
      title="Mes Commandes"
      description="Gérez les commandes de votre entreprise"
      accent="blue"
      actions={
        <Button
          variant="outline"
          onClick={() => {
            fetchOrders({ page: currentPage, limit });
            fetchCommissionSummary({ days: 30 });
            if (user?.id) fetchManagerDashboard(user.id);
          }}
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Actualiser
        </Button>
      }
    >
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <div className="flex items-center">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span>{error}</span>
            <button
              onClick={clearError}
              className="ml-auto text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Commandes
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{total || 0}</div>
            <p className="text-sm text-gray-600">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              En attente
            </CardTitle>
            <Clock className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {orders?.filter((o) => o.orderStatus === "PENDING").length || 0}
            </div>
            <p className="text-sm text-gray-600">À traiter</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              En cours
            </CardTitle>
            <Package className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {orders?.filter((o) => o.orderStatus === "CONFIRMED").length || 0}
            </div>
            <p className="text-sm text-gray-600">En traitement</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Livrées
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {orders?.filter((o) => o.orderStatus === "DELIVERED").length || 0}
            </div>
            <p className="text-sm text-gray-600">Complétées</p>
          </CardContent>
        </Card>
      </div>

      {/* Commission Summary Card */}
      {commissionSummary && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Résumé des Commissions (30 jours)
            </CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600">Revenu Total</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(commissionSummary.totalRevenue)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Articles Vendus</p>
                <p className="text-2xl font-bold text-gray-900">
                  {commissionSummary.itemCount}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Depuis le</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatDate(commissionSummary.since)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Orders List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des Commandes</CardTitle>
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="PENDING">En attente</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmées</SelectItem>
                  <SelectItem value="SHIPPED">Expédiées</SelectItem>
                  <SelectItem value="DELIVERED">Livrées</SelectItem>
                  <SelectItem value="CANCELLED">Annulées</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredOrders.length > 0 ? (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="font-medium text-gray-900">
                          {order.id}
                        </span>
                        {getOrderStatusIcon(order.orderStatus)}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        {order.clientName || "Client inconnu"}
                      </p>
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge
                          variant={getOrderStatusColor(order.orderStatus)}
                          size="sm"
                        >
                          {getOrderStatusLabel(order.orderStatus)}
                        </Badge>
                        <Badge
                          variant={getPaymentStatusColor(order.paymentStatus)}
                          size="sm"
                        >
                          {getPaymentStatusLabel(order.paymentStatus)}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>{order.items?.length || 0} articles</span>
                        <span>{formatPrice(order.totalAmount)}</span>
                        <span>{formatDate(order.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewOrder(order.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucune commande trouvée</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Détail de la Commande {selectedOrder.id}</CardTitle>
                <CardDescription>
                  {formatDate(selectedOrder.createdAt)}
                </CardDescription>
              </div>
              <Button variant="outline" onClick={() => setSelectedOrder(null)}>
                Fermer
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Client</p>
                <p className="font-medium">
                  {selectedOrder.clientName || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Statut commande</p>
                <Badge variant={getOrderStatusColor(selectedOrder.orderStatus)}>
                  {getOrderStatusLabel(selectedOrder.orderStatus)}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-gray-600">Statut paiement</p>
                <Badge
                  variant={getPaymentStatusColor(selectedOrder.paymentStatus)}
                >
                  {getPaymentStatusLabel(selectedOrder.paymentStatus)}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="font-bold text-lg">
                  {formatPrice(selectedOrder.totalAmount)}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.CONFIRMED)
                }
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Confirmer"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.SHIPPED)
                }
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Expédier"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  handleStatusChange(selectedOrder.id, OrderStatus.DELIVERED)
                }
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Livrer"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </ManagerPageShell>
  );
}
