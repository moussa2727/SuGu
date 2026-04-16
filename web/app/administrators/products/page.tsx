"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../src/components/ui/card";
import { Button } from "../../../src/components/ui/button";
import { Input } from "../../../src/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/ui/select";
import {
  Package,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  Edit,
  Trash2,
  Star,
  TrendingUp,
  DollarSign,
  Box,
  Tag,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  status: string;
  stock: number;
  sku: string;
  rating: number;
  reviews: number;
  sales: number;
  image: string;
  features: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export default function ProductsPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const products = [
    {
      id: 1,
      name: "Premium Plan",
      description: "Advanced features for growing businesses",
      price: 99.99,
      category: "subscription",
      status: "active",
      stock: 999,
      sku: "PREM-001",
      rating: 4.8,
      reviews: 234,
      sales: 1456,
      image: "/api/placeholder/200/200",
      features: [
        "Advanced analytics",
        "Priority support",
        "Custom integrations",
      ],
      tags: ["premium", "business", "analytics"],
      createdAt: "2024-01-01",
      updatedAt: "2024-01-15",
    },
    {
      id: 2,
      name: "Basic Plan",
      description: "Perfect for individuals and small teams",
      price: 29.99,
      category: "subscription",
      status: "active",
      stock: 999,
      sku: "BASIC-001",
      rating: 4.5,
      reviews: 156,
      sales: 3245,
      image: "/api/placeholder/200/200",
      features: ["Core features", "Email support", "Basic analytics"],
      tags: ["basic", "starter", "individual"],
      createdAt: "2024-01-01",
      updatedAt: "2024-01-10",
    },
    {
      id: 3,
      name: "Enterprise Plan",
      description: "Complete solution for large organizations",
      price: 499.99,
      category: "subscription",
      status: "active",
      stock: 999,
      sku: "ENT-001",
      rating: 4.9,
      reviews: 89,
      sales: 234,
      image: "/api/placeholder/200/200",
      features: ["All features", "Dedicated support", "Custom development"],
      tags: ["enterprise", "large-scale", "custom"],
      createdAt: "2024-01-01",
      updatedAt: "2024-01-20",
    },
    {
      id: 4,
      name: "Support Package",
      description: "Extended support and maintenance",
      price: 49.99,
      category: "addon",
      status: "active",
      stock: 999,
      sku: "SUP-001",
      rating: 4.6,
      reviews: 45,
      sales: 567,
      image: "/api/placeholder/200/200",
      features: ["24/7 support", "Priority tickets", "Phone support"],
      tags: ["support", "addon", "maintenance"],
      createdAt: "2024-01-05",
      updatedAt: "2024-01-18",
    },
    {
      id: 5,
      name: "Legacy Plan",
      description: "Old pricing plan (deprecated)",
      price: 19.99,
      category: "subscription",
      status: "inactive",
      stock: 0,
      sku: "LEGACY-001",
      rating: 3.8,
      reviews: 67,
      sales: 890,
      image: "/api/placeholder/200/200",
      features: ["Basic features only", "Limited support"],
      tags: ["legacy", "deprecated", "old"],
      createdAt: "2023-06-01",
      updatedAt: "2024-01-01",
    },
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.tags.some((tag) =>
        tag.toLowerCase().includes(searchTerm.toLowerCase()),
      );

    const matchesCategory =
      filterCategory === "all" || product.category === filterCategory;
    const matchesStatus =
      filterStatus === "all" || product.status === filterStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "inactive":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Package className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700";
      case "inactive":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "subscription":
        return "bg-blue-100 text-blue-700";
      case "addon":
        return "bg-purple-100 text-purple-700";
      case "physical":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < Math.floor(rating)
            ? "text-yellow-400 fill-current"
            : "text-gray-300"
        }`}
      />
    ));
  };

  const getProductStats = () => {
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.status === "active").length;
    const totalRevenue = products.reduce(
      (sum, product) => sum + product.price * product.sales,
      0,
    );
    const totalSales = products.reduce(
      (sum, product) => sum + product.sales,
      0,
    );

    return { totalProducts, activeProducts, totalRevenue, totalSales };
  };

  const { totalProducts, activeProducts, totalRevenue, totalSales } =
    getProductStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600">
            Manage your product catalog and inventory
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Products
            </CardTitle>
            <Package className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalProducts}
            </div>
            <p className="text-sm text-gray-600">In catalog</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {activeProducts}
            </div>
            <p className="text-sm text-gray-600">Available</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              ${totalRevenue.toFixed(0)}
            </div>
            <p className="text-sm text-gray-600">All time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Sales
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{totalSales}</div>
            <p className="text-sm text-gray-600">Units sold</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Products</CardTitle>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {activeProducts} active
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={filterCategory}
                  onValueChange={setFilterCategory}
                >
                  <SelectTrigger>
                    <Tag className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="subscription">Subscription</SelectItem>
                    <SelectItem value="addon">Add-on</SelectItem>
                    <SelectItem value="physical">Physical</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Products List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className={`p-4 border-b cursor-pointer transition-colors ${
                    selectedProduct?.id === product.id
                      ? "bg-blue-50 border-blue-200"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Package className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {product.sku}
                      </p>
                    </div>
                    {getStatusIcon(product.status)}
                  </div>
                  <div className="mb-2">
                    <p className="text-sm text-gray-600 truncate">
                      {product.description}
                    </p>
                    <p className="font-medium text-gray-900">
                      ${product.price}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(product.category)}`}
                      >
                        {product.category}
                      </span>
                      <span className="text-xs text-gray-500">
                        {product.sales} sold
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Product Detail */}
        <Card className="lg:col-span-2">
          {selectedProduct ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Package className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <CardTitle>{selectedProduct.name}</CardTitle>
                      <CardDescription>
                        SKU: {selectedProduct.sku}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status and Category */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Product Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(selectedProduct.status)}
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedProduct.status)}`}
                        >
                          {selectedProduct.status}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        <Tag className="h-4 w-4 text-gray-400" />
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(selectedProduct.category)}`}
                        >
                          {selectedProduct.category}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Product Information */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">
                      Product Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Description</p>
                        <p className="font-medium">
                          {selectedProduct.description}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Price</p>
                        <p className="font-medium text-lg">
                          ${selectedProduct.price}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Stock</p>
                        <p className="font-medium">{selectedProduct.stock}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Sales</p>
                        <p className="font-medium">{selectedProduct.sales}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Features */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {selectedProduct.features.map((feature, index) => (
                        <div
                          key={index}
                          className="flex items-center space-x-2"
                        >
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Tags */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Tags</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {selectedProduct.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Reviews */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Customer Reviews</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        {renderStars(selectedProduct.rating)}
                        <span className="ml-2 font-medium">
                          {selectedProduct.rating}
                        </span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {selectedProduct.reviews} reviews
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex items-center space-x-3">
                  {selectedProduct.status === "active" ? (
                    <Button variant="outline">
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Deactivate
                    </Button>
                  ) : (
                    <Button>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Activate
                    </Button>
                  )}
                  <Button variant="outline">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Product
                  </Button>
                  <Button variant="outline">
                    <Box className="h-4 w-4 mr-2" />
                    Manage Inventory
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a product to view details</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
