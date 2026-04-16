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
  Building,
  Search,
  Eye,
  Download,
  Plus,
  Edit,
  Globe,
  Mail,
  Phone,
  MapPin,
  Users,
  CheckCircle,
  AlertCircle,
  Settings,
  DollarSign,
} from "lucide-react";

interface Company {
  id: number;
  name: string;
  description: string;
  industry: string;
  size: string;
  status: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  employees: number;
  founded: string;
  revenue: number;
  logo: string;
  contactPerson: string;
  contactTitle: string;
  subscription: string;
  joinDate: string;
  lastActive: string;
}

export default function CompaniesPage() {
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterIndustry, setFilterIndustry] = useState("all");
  const [filterSize, setFilterSize] = useState("all");

  const companies = [
    {
      id: 1,
      name: "TechCorp Solutions",
      description: "Leading technology solutions provider",
      industry: "Technology",
      size: "large",
      status: "active",
      website: "https://techcorp.com",
      email: "contact@techcorp.com",
      phone: "+33 1 23 45 67 89",
      address: "123 Avenue des Champs-Élysées, Paris, France",
      employees: 500,
      founded: "2015",
      revenue: 50000000,
      logo: "/api/placeholder/100/100",
      contactPerson: "Alice Johnson",
      contactTitle: "CEO",
      subscription: "Enterprise",
      joinDate: "2024-01-01",
      lastActive: "2024-01-17",
    },
    {
      id: 2,
      name: "Digital Marketing Pro",
      description: "Digital marketing and advertising agency",
      industry: "Marketing",
      size: "medium",
      status: "active",
      website: "https://digitalmarketing.com",
      email: "info@digitalmarketing.com",
      phone: "+33 1 98 76 54 32",
      address: "456 Rue de Rivoli, Paris, France",
      employees: 50,
      founded: "2018",
      revenue: 5000000,
      logo: "/api/placeholder/100/100",
      contactPerson: "Bob Smith",
      contactTitle: "Marketing Director",
      subscription: "Premium",
      joinDate: "2024-01-05",
      lastActive: "2024-01-16",
    },
    {
      id: 3,
      name: "Healthcare Plus",
      description: "Medical equipment and supplies provider",
      industry: "Healthcare",
      size: "large",
      status: "active",
      website: "https://healthcareplus.com",
      email: "support@healthcareplus.com",
      phone: "+33 1 45 67 89 01",
      address: "789 Boulevard Saint-Germain, Paris, France",
      employees: 200,
      founded: "2010",
      revenue: 25000000,
      logo: "/api/placeholder/100/100",
      contactPerson: "Carol White",
      contactTitle: "Operations Manager",
      subscription: "Enterprise",
      joinDate: "2024-01-10",
      lastActive: "2024-01-15",
    },
    {
      id: 4,
      name: "Startup Innovations",
      description: "Early-stage technology startup",
      industry: "Technology",
      size: "small",
      status: "pending",
      website: "https://startupinnovations.com",
      email: "hello@startupinnovations.com",
      phone: "+33 1 23 45 67 90",
      address: "321 Rue Montorgueil, Paris, France",
      employees: 10,
      founded: "2023",
      revenue: 500000,
      logo: "/api/placeholder/100/100",
      contactPerson: "David Brown",
      contactTitle: "Founder",
      subscription: "Basic",
      joinDate: "2024-01-12",
      lastActive: "2024-01-14",
    },
    {
      id: 5,
      name: "Finance Solutions Ltd",
      description: "Financial consulting and services",
      industry: "Finance",
      size: "medium",
      status: "inactive",
      website: "https://financesolutions.com",
      email: "info@financesolutions.com",
      phone: "+33 1 67 89 01 23",
      address: "654 Avenue Foch, Paris, France",
      employees: 75,
      founded: "2016",
      revenue: 8000000,
      logo: "/api/placeholder/100/100",
      contactPerson: "Emma Davis",
      contactTitle: "CFO",
      subscription: "Premium",
      joinDate: "2023-12-01",
      lastActive: "2024-01-10",
    },
  ];

  const filteredCompanies = companies.filter((company) => {
    const matchesSearch =
      company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.industry.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.contactPerson.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesIndustry =
      filterIndustry === "all" || company.industry === filterIndustry;
    const matchesSize = filterSize === "all" || company.size === filterSize;

    return matchesSearch && matchesIndustry && matchesSize;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case "inactive":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Building className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "inactive":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getSizeColor = (size: string) => {
    switch (size) {
      case "small":
        return "bg-blue-100 text-blue-700";
      case "medium":
        return "bg-purple-100 text-purple-700";
      case "large":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getIndustryColor = (industry: string) => {
    switch (industry) {
      case "Technology":
        return "bg-blue-100 text-blue-700";
      case "Marketing":
        return "bg-pink-100 text-pink-700";
      case "Healthcare":
        return "bg-green-100 text-green-700";
      case "Finance":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getCompanyStats = () => {
    const totalCompanies = companies.length;
    const activeCompanies = companies.filter(
      (c) => c.status === "active",
    ).length;
    const totalRevenue = companies.reduce(
      (sum, company) => sum + company.revenue,
      0,
    );
    const totalEmployees = companies.reduce(
      (sum, company) => sum + company.employees,
      0,
    );

    return { totalCompanies, activeCompanies, totalRevenue, totalEmployees };
  };

  const { totalCompanies, activeCompanies, totalRevenue, totalEmployees } =
    getCompanyStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
          <p className="text-gray-600">
            Manage your corporate clients and partners
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Company
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Companies
            </CardTitle>
            <Building className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalCompanies}
            </div>
            <p className="text-sm text-gray-600">In portfolio</p>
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
              {activeCompanies}
            </div>
            <p className="text-sm text-gray-600">Currently active</p>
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
              ${(totalRevenue / 1000000).toFixed(1)}M
            </div>
            <p className="text-sm text-gray-600">Combined</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Employees
            </CardTitle>
            <Users className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalEmployees}
            </div>
            <p className="text-sm text-gray-600">Across all companies</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Companies List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Companies</CardTitle>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {activeCompanies} active
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search companies..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={filterIndustry}
                  onValueChange={setFilterIndustry}
                >
                  <SelectTrigger>
                    <Building className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Industry" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Industries</SelectItem>
                    <SelectItem value="Technology">Technology</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Healthcare">Healthcare</SelectItem>
                    <SelectItem value="Finance">Finance</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterSize} onValueChange={setFilterSize}>
                  <SelectTrigger>
                    <Users className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sizes</SelectItem>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Companies List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredCompanies.map((company) => (
                <div
                  key={company.id}
                  onClick={() => setSelectedCompany(company)}
                  className={`p-4 border-b cursor-pointer transition-colors ${
                    selectedCompany?.id === company.id
                      ? "bg-blue-50 border-blue-200"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Building className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {company.name}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {company.industry}
                      </p>
                    </div>
                    {getStatusIcon(company.status)}
                  </div>
                  <div className="mb-2">
                    <p className="text-sm text-gray-600 truncate">
                      {company.description}
                    </p>
                    <p className="font-medium text-gray-900">
                      {company.employees} employees
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getSizeColor(company.size)}`}
                      >
                        {company.size}
                      </span>
                      <span className="text-xs text-gray-500">
                        ${(company.revenue / 1000000).toFixed(1)}M
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Company Detail */}
        <Card className="lg:col-span-2">
          {selectedCompany ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Building className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <CardTitle>{selectedCompany.name}</CardTitle>
                      <CardDescription>
                        {selectedCompany.industry}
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
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status and Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Company Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(selectedCompany.status)}
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedCompany.status)}`}
                        >
                          {selectedCompany.status}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Company Size</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getSizeColor(selectedCompany.size)}`}
                        >
                          {selectedCompany.size}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Contact Information */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">
                      Contact Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Website</p>
                          <a
                            href={selectedCompany.website}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            {selectedCompany.website}
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Email</p>
                          <p className="font-medium">{selectedCompany.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Phone</p>
                          <p className="font-medium">{selectedCompany.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Address</p>
                          <p className="font-medium">
                            {selectedCompany.address}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Company Details */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Company Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Description</p>
                        <p className="font-medium">
                          {selectedCompany.description}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Industry</p>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getIndustryColor(selectedCompany.industry)}`}
                        >
                          {selectedCompany.industry}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Employees</p>
                        <p className="font-medium">
                          {selectedCompany.employees}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Founded</p>
                        <p className="font-medium">{selectedCompany.founded}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Revenue</p>
                        <p className="font-medium">
                          ${(selectedCompany.revenue / 1000000).toFixed(1)}M
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Subscription</p>
                        <p className="font-medium">
                          {selectedCompany.subscription}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Contact Person */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Primary Contact</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Name</p>
                        <p className="font-medium">
                          {selectedCompany.contactPerson}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Title</p>
                        <p className="font-medium">
                          {selectedCompany.contactTitle}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Activity */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Join Date</p>
                        <p className="font-medium">
                          {selectedCompany.joinDate}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Last Active</p>
                        <p className="font-medium">
                          {selectedCompany.lastActive}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex items-center space-x-3">
                  {selectedCompany.status === "active" ? (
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
                    Edit Company
                  </Button>
                  <Button variant="outline">
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <Building className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a company to view details</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
