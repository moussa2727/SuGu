"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart,
  Search,
  Filter,
  Download,
  Package,
  Truck,
  CreditCard,
  DollarSign,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  User,
  Phone,
} from "lucide-react";
import ConfirmModal from "@/src/components/shared/confirm-modal";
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
import { useAuth } from "@/src/hooks/useAuth";
import { useOrder } from "@/src/hooks/useOrder";
import {
  Order,
  OrderStatus,
  PaymentStatus,
  OrderQueryParams,
} from "@/src/types/order";

export default function OrdersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const {
    orders,
    total,
    fetchOrders,
    updateOrderStatus,
    updatePaymentStatus,
    deleteOrder,
    clearError,
  } = useOrder();

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOrderStatus, setFilterOrderStatus] = useState<string>("all");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<string>("all");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [orderToToggle, setOrderToToggle] = useState<Order | null>(null);
  const [statusAction, setStatusAction] = useState<"order" | "payment">(
    "order",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 10;

  // Charger les commandes
  const loadOrders = useCallback(() => {
    const params: OrderQueryParams = {
      page: currentPage,
      limit: PAGE_LIMIT,
    };
    if (filterOrderStatus !== "all")
      params.status = filterOrderStatus as OrderStatus;
    if (filterPaymentStatus !== "all")
      params.paymentStatus = filterPaymentStatus as PaymentStatus;
    fetchOrders(params);
  }, [currentPage, filterOrderStatus, filterPaymentStatus, fetchOrders]);

  useEffect(() => {
    if (isAdmin) {
      loadOrders();
    }
  }, [isAdmin, loadOrders]);

  // Statistiques
  const getOrderStats = () => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );
    const pendingOrders = orders.filter(
      (o) => o.orderStatus === "PENDING",
    ).length;
    const confirmedOrders = orders.filter(
      (o) => o.orderStatus === "CONFIRMED",
    ).length;
    const shippedOrders = orders.filter(
      (o) => o.orderStatus === "SHIPPED",
    ).length;
    const deliveredOrders = orders.filter(
      (o) => o.orderStatus === "DELIVERED",
    ).length;
    const cancelledOrders = orders.filter(
      (o) => o.orderStatus === "CANCELLED",
    ).length;
    const paidOrders = orders.filter((o) => o.paymentStatus === "PAID").length;
    const pendingPayments = orders.filter(
      (o) => o.paymentStatus === "PENDING",
    ).length;

    return {
      totalOrders,
      totalRevenue,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      paidOrders,
      pendingPayments,
    };
  };

  const stats = getOrderStats();
  const totalPages = Math.ceil(total / PAGE_LIMIT);

  const handleRefresh = () => {
    clearError();
    loadOrders();
  };

  const handleDeleteClick = (orderId: string) => {
    setOrderToDelete(orderId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (orderToDelete && isAdmin) {
      await deleteOrder(orderToDelete);
      setSelectedOrder(null);
      loadOrders();
    }
    setShowDeleteConfirm(false);
    setOrderToDelete(null);
  };

  const handleStatusClick = (order: Order, action: "order" | "payment") => {
    setOrderToToggle(order);
    setStatusAction(action);
    setShowStatusConfirm(true);
  };

  const handleConfirmStatus = async () => {
    if (orderToToggle && isAdmin) {
      if (statusAction === "order") {
        const newStatus =
          orderToToggle.orderStatus === OrderStatus.PENDING
            ? OrderStatus.CONFIRMED
            : OrderStatus.PENDING;
        await updateOrderStatus(orderToToggle.id, { orderStatus: newStatus });
      } else {
        const newPaymentStatus =
          orderToToggle.paymentStatus === PaymentStatus.PENDING
            ? PaymentStatus.PAID
            : PaymentStatus.PENDING;
        await updatePaymentStatus(orderToToggle.id, {
          paymentStatus: newPaymentStatus,
        });
      }
      loadOrders();
      if (selectedOrder?.id === orderToToggle.id) {
        setSelectedOrder(null);
      }
    }
    setShowStatusConfirm(false);
    setOrderToToggle(null);
  };

  const getOrderStatusLabel = (status: OrderStatus): string => {
    const labels: Record<OrderStatus, string> = {
      PENDING: "En attente",
      CONFIRMED: "Confirmée",
      SHIPPED: "Expédiée",
      DELIVERED: "Livrée",
      CANCELLED: "Annulée",
    };
    return labels[status] || status;
  };

  const getPaymentStatusLabel = (status: PaymentStatus): string => {
    const labels: Record<PaymentStatus, string> = {
      PENDING: "En attente",
      PAID: "Payé",
      FAILED: "Échoué",
      REFUNDED: "Remboursé",
    };
    return labels[status] || status;
  };

  const getOrderStatusColor = (
    status: OrderStatus,
  ): "warning" | "default" | "secondary" | "destructive" => {
    const colors: Record<
      OrderStatus,
      "warning" | "default" | "secondary" | "destructive"
    > = {
      PENDING: "warning",
      CONFIRMED: "default",
      SHIPPED: "default",
      DELIVERED: "default",
      CANCELLED: "destructive",
    };
    return colors[status] || "secondary";
  };

  const getPaymentStatusColor = (
    status: PaymentStatus,
  ): "warning" | "default" | "secondary" | "destructive" => {
    const colors: Record<
      PaymentStatus,
      "warning" | "default" | "secondary" | "destructive"
    > = {
      PENDING: "warning",
      PAID: "default",
      FAILED: "destructive",
      REFUNDED: "secondary",
    };
    return colors[status] || "secondary";
  };

  const getOrderStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "CONFIRMED":
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case "SHIPPED":
        return <Truck className="h-4 w-4 text-purple-500" />;
      case "DELIVERED":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "CANCELLED":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(price);
  };

  const formatDate = (dateString: string | Date) => {
    const d =
      typeof dateString === "string" ? new Date(dateString) : dateString;
    return d.toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="bg-red-100 p-4 rounded-full">
          <AlertTriangle className="h-16 w-16 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Accès Réservé</h2>
        <p className="text-gray-600 text-center max-w-md">
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          administrateurs peuvent gérer les commandes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Commandes</h1>
          <p className="text-gray-600">
            Gérez toutes les commandes de la plateforme
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exporter
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle Commande
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <StatCard
          title="Total Commandes"
          value={stats.totalOrders}
          icon={ShoppingCart}
          color="indigo"
        />
        <StatCard
          title="Chiffre d'affaires"
          value={formatPrice(stats.totalRevenue)}
          icon={DollarSign}
          color="emerald"
        />
        <StatCard
          title="En attente"
          value={stats.pendingOrders}
          icon={Clock}
          color="yellow"
        />
        <StatCard
          title="Confirmées"
          value={stats.confirmedOrders}
          icon={CheckCircle}
          color="blue"
        />
        <StatCard
          title="Livrées"
          value={stats.deliveredOrders}
          icon={CheckCircle}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Orders List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Toutes les Commandes</CardTitle>
              <Badge variant={stats.paidOrders > 0 ? "default" : "secondary"}>
                {stats.paidOrders} payées
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher une commande..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={filterOrderStatus}
                  onValueChange={setFilterOrderStatus}
                >
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Statut commande" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="PENDING">En attente</SelectItem>
                    <SelectItem value="CONFIRMED">Confirmée</SelectItem>
                    <SelectItem value="SHIPPED">Expédiée</SelectItem>
                    <SelectItem value="DELIVERED">Livrée</SelectItem>
                    <SelectItem value="CANCELLED">Annulée</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={filterPaymentStatus}
                  onValueChange={setFilterPaymentStatus}
                >
                  <SelectTrigger>
                    <CreditCard className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Statut paiement" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="PENDING">En attente</SelectItem>
                    <SelectItem value="PAID">Payé</SelectItem>
                    <SelectItem value="FAILED">Échoué</SelectItem>
                    <SelectItem value="REFUNDED">Remboursé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Orders List */}
            <div className="max-h-125 overflow-y-auto">
              {orders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Aucune commande trouvée</p>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedOrder?.id === order.id
                        ? "bg-indigo-50 border-indigo-200"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {order.clientName}
                        </p>
                      </div>
                      {getOrderStatusIcon(order.orderStatus)}
                    </div>
                    <div className="mb-2">
                      <p className="text-sm text-gray-600">
                        {order.items.length} articles
                      </p>
                      <p className="font-medium text-gray-900">
                        {formatPrice(order.totalAmount)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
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
                      <span className="text-xs text-gray-500">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Page {currentPage} sur {totalPages}
                </p>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Detail */}
        <Card className="lg:col-span-2">
          {selectedOrder ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Commande {selectedOrder.orderNumber}</CardTitle>
                    <CardDescription>
                      Créée le {formatDate(selectedOrder.createdAt)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(selectedOrder.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-2">
                      Statut de la Commande
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {getOrderStatusIcon(selectedOrder.orderStatus)}
                        <Badge
                          variant={getOrderStatusColor(
                            selectedOrder.orderStatus,
                          )}
                        >
                          {getOrderStatusLabel(selectedOrder.orderStatus)}
                        </Badge>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleStatusClick(selectedOrder, "order")
                        }
                      >
                        {selectedOrder.orderStatus === "PENDING" ? (
                          <>Traiter</>
                        ) : (
                          <>Marquer en attente</>
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-2">
                      Statut de Paiement
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <CreditCard className="h-4 w-4 text-gray-400" />
                        <Badge
                          variant={getPaymentStatusColor(
                            selectedOrder.paymentStatus,
                          )}
                        >
                          {getPaymentStatusLabel(selectedOrder.paymentStatus)}
                        </Badge>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleStatusClick(selectedOrder, "payment")
                        }
                      >
                        {selectedOrder.paymentStatus === "PENDING" ? (
                          <>Marquer payé</>
                        ) : (
                          <>Marquer en attente</>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">
                    Informations Client
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-500">Nom</p>
                        <p className="font-medium">
                          {selectedOrder.clientName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CreditCard className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">
                          {selectedOrder.clientEmail}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-500">Téléphone</p>
                        <p className="font-medium">
                          {selectedOrder.clientPhone}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">
                    Articles ({selectedOrder.items.length})
                  </h3>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-white rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <Package className="h-5 w-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-900">
                              {item.productName}
                            </p>
                            <p className="text-sm text-gray-500">
                              Qté: {item.quantity}
                            </p>
                          </div>
                        </div>
                        <p className="font-medium text-gray-900">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Summary */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">
                    Résumé de la Commande
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sous-total</span>
                      <span>{formatPrice(selectedOrder.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Livraison</span>
                      <span>{formatPrice(selectedOrder.shippingCost)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Taxes</span>
                      <span>{formatPrice(selectedOrder.taxAmount)}</span>
                    </div>
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Remise</span>
                        <span className="text-red-600">
                          -{formatPrice(selectedOrder.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-gray-200 font-bold">
                      <span>Total</span>
                      <span>{formatPrice(selectedOrder.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h3 className="font-medium text-gray-900 mb-3">Dates</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Date de création</p>
                      <p className="font-medium">
                        {formatDate(selectedOrder.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">
                        Dernière mise à jour
                      </p>
                      <p className="font-medium">
                        {formatDate(selectedOrder.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Sélectionnez une commande pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Supprimer la commande"
        message="Êtes-vous sûr de vouloir supprimer cette commande ? Cette action est irréversible."
        confirmLabel="Oui, supprimer"
        cancelLabel="Non, annuler"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setOrderToDelete(null);
        }}
      />

      {/* Status Confirmation Modal */}
      <ConfirmModal
        isOpen={showStatusConfirm}
        title={
          statusAction === "order"
            ? orderToToggle?.orderStatus === "PENDING"
              ? "Traiter la commande"
              : "Marquer en attente"
            : orderToToggle?.paymentStatus === "PENDING"
              ? "Marquer payé"
              : "Marquer en attente"
        }
        message={
          statusAction === "order"
            ? orderToToggle?.orderStatus === "PENDING"
              ? "Êtes-vous sûr de vouloir traiter cette commande ?"
              : "Êtes-vous sûr de vouloir marquer cette commande comme en attente ?"
            : orderToToggle?.paymentStatus === "PENDING"
              ? "Êtes-vous sûr de vouloir marquer cette commande comme payée ?"
              : "Êtes-vous sûr de vouloir marquer le paiement comme en attente ?"
        }
        confirmLabel="Oui"
        cancelLabel="Non, annuler"
        variant="info"
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setShowStatusConfirm(false);
          setOrderToToggle(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: "text-indigo-600 bg-indigo-100",
    emerald: "text-emerald-600 bg-emerald-100",
    yellow: "text-yellow-600 bg-yellow-100",
    blue: "text-blue-600 bg-blue-100",
    green: "text-green-600 bg-green-100",
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">
          {title}
        </CardTitle>
        <div className={`rounded-lg ${colorClasses[color]} p-2`}>
          <Icon className={`h-4 w-4 text-${color}-600`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
      </CardContent>
    </Card>
  );
}
