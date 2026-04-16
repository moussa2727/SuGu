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
  Users,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  Edit,
  Shield,
  Mail,
  Phone,
  Calendar,
  MoreVertical,
  AlertCircle,
  UserCheck,
  UserX,
  Settings,
} from "lucide-react";

interface Manager {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  department: string;
  joinDate: string;
  lastActive: string;
  avatar: string;
  permissions: string[];
  managedUsers: number;
  managedTeams: number;
  performance: number;
  createdAt: string;
  updatedAt: string;
}

export default function ManagersPage() {
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const managers = [
    {
      id: 1,
      name: "Alice Johnson",
      email: "alice@example.com",
      phone: "+33 6 12 34 56 78",
      role: "super_admin",
      status: "active",
      department: "Management",
      joinDate: "2024-01-15",
      lastActive: "2024-01-17",
      avatar: "AJ",
      permissions: ["read", "write", "delete", "admin"],
      managedUsers: 45,
      managedTeams: 3,
      performance: 95,
    },
    {
      id: 2,
      name: "Bob Smith",
      email: "bob@example.com",
      phone: "+33 6 23 45 67 89",
      role: "manager",
      status: "active",
      department: "Sales",
      joinDate: "2024-01-10",
      lastActive: "2024-01-16",
      avatar: "BS",
      permissions: ["read", "write", "manage"],
      managedUsers: 12,
      managedTeams: 2,
      performance: 88,
    },
    {
      id: 3,
      name: "Carol White",
      email: "carol@example.com",
      phone: "+33 6 34 56 78 90",
      role: "team_lead",
      status: "active",
      department: "Support",
      joinDate: "2024-01-08",
      lastActive: "2024-01-17",
      avatar: "CW",
      permissions: ["read", "write", "team_manage"],
      managedUsers: 8,
      managedTeams: 1,
      performance: 92,
    },
    {
      id: 4,
      name: "David Brown",
      email: "david@example.com",
      phone: "+33 6 45 67 89 01",
      role: "manager",
      status: "inactive",
      department: "Marketing",
      joinDate: "2024-01-05",
      lastActive: "2024-01-12",
      avatar: "DB",
      permissions: ["read", "write", "manage"],
      managedUsers: 15,
      managedTeams: 2,
      performance: 76,
    },
    {
      id: 5,
      name: "Emma Davis",
      email: "emma@example.com",
      phone: "+33 6 56 78 90 12",
      role: "senior_manager",
      status: "active",
      department: "IT",
      joinDate: "2024-01-01",
      lastActive: "2024-01-17",
      avatar: "ED",
      permissions: ["read", "write", "delete", "admin", "system"],
      managedUsers: 28,
      managedTeams: 4,
      performance: 98,
    },
  ];

  const filteredManagers = managers.filter((manager) => {
    const matchesSearch =
      manager.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manager.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = filterRole === "all" || manager.role === filterRole;
    const matchesStatus =
      filterStatus === "all" || manager.status === filterStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <UserCheck className="h-4 w-4 text-green-500" />;
      case "inactive":
        return <UserX className="h-4 w-4 text-red-500" />;
      case "suspended":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Users className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700";
      case "inactive":
        return "bg-red-100 text-red-700";
      case "suspended":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "super_admin":
        return "bg-purple-100 text-purple-700";
      case "senior_manager":
        return "bg-blue-100 text-blue-700";
      case "manager":
        return "bg-green-100 text-green-700";
      case "team_lead":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600";
    if (performance >= 80) return "text-yellow-600";
    return "text-red-600";
  };

  const getManagerStats = () => {
    const totalManagers = managers.length;
    const activeManagers = managers.filter((m) => m.status === "active").length;
    const totalManagedUsers = managers.reduce(
      (sum, manager) => sum + manager.managedUsers,
      0,
    );
    const avgPerformance = (
      managers.reduce((sum, manager) => sum + manager.performance, 0) /
      managers.length
    ).toFixed(1);

    return { totalManagers, activeManagers, totalManagedUsers, avgPerformance };
  };

  const { totalManagers, activeManagers, totalManagedUsers, avgPerformance } =
    getManagerStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Managers</h1>
          <p className="text-gray-600">
            Manage team managers and their permissions
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Manager
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Managers
            </CardTitle>
            <Users className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalManagers}
            </div>
            <p className="text-sm text-gray-600">All managers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active
            </CardTitle>
            <UserCheck className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {activeManagers}
            </div>
            <p className="text-sm text-gray-600">Currently active</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Managed Users
            </CardTitle>
            <Shield className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {totalManagedUsers}
            </div>
            <p className="text-sm text-gray-600">Total users</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Avg Performance
            </CardTitle>
            <Settings className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {avgPerformance}%
            </div>
            <p className="text-sm text-gray-600">Performance score</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Managers List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Managers</CardTitle>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {activeManagers} active
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search and Filter */}
            <div className="p-4 border-b space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search managers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger>
                    <Shield className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="senior_manager">
                      Senior Manager
                    </SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="team_lead">Team Lead</SelectItem>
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
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Managers List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredManagers.map((manager) => (
                <div
                  key={manager.id}
                  onClick={() => setSelectedManager(manager as Manager)}
                  className={`p-4 border-b cursor-pointer transition-colors ${
                    selectedManager?.id === manager.id
                      ? "bg-blue-50 border-blue-200"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-medium">
                        {manager.avatar}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {manager.name}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {manager.email}
                      </p>
                    </div>
                    {getStatusIcon(manager.status)}
                  </div>
                  <div className="mb-2">
                    <p className="text-sm text-gray-600 truncate">
                      {manager.department}
                    </p>
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(manager.role)}`}
                      >
                        {manager.role.replace("_", " ")}
                      </span>
                      <span className="text-xs text-gray-500">
                        {manager.managedUsers} users
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-sm font-medium ${getPerformanceColor(manager.performance)}`}
                      >
                        {manager.performance}%
                      </span>
                      <span className="text-xs text-gray-500">
                        {manager.lastActive}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Manager Detail */}
        <Card className="lg:col-span-2">
          {selectedManager ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-xl font-bold">
                        {selectedManager.avatar}
                      </span>
                    </div>
                    <div>
                      <CardTitle>{selectedManager.name}</CardTitle>
                      <CardDescription>{selectedManager.email}</CardDescription>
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
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status and Role */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Account Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(selectedManager.status)}
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedManager.status)}`}
                        >
                          {selectedManager.status}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Role</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center space-x-2">
                        <Shield className="h-4 w-4 text-gray-400" />
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(selectedManager.role)}`}
                        >
                          {selectedManager.role.replace("_", " ")}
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
                        <Mail className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Email</p>
                          <p className="font-medium">{selectedManager.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Phone</p>
                          <p className="font-medium">{selectedManager.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Shield className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Department</p>
                          <p className="font-medium">
                            {selectedManager.department}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-600">Join Date</p>
                          <p className="font-medium">
                            {selectedManager.joinDate}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Management Stats */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">
                      Management Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Managed Users</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {selectedManager.managedUsers}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Managed Teams</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {selectedManager.managedTeams}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Performance</p>
                        <p
                          className={`text-2xl font-bold ${getPerformanceColor(selectedManager.performance)}`}
                        >
                          {selectedManager.performance}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Permissions */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Permissions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {selectedManager.permissions.map((permission: string) => (
                        <span
                          key={permission}
                          className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium"
                        >
                          {permission}
                        </span>
                      ))}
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
                        <p className="text-sm text-gray-600">Last Active</p>
                        <p className="font-medium">
                          {selectedManager.updatedAt}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Account Age</p>
                        <p className="font-medium">
                          {Math.ceil(
                            (new Date().getTime() -
                              new Date(selectedManager.createdAt).getTime()) /
                              (1000 * 60 * 60 * 24),
                          )}{" "}
                          days
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex items-center space-x-3">
                  {selectedManager.status === "active" ? (
                    <Button variant="outline">
                      <UserX className="h-4 w-4 mr-2" />
                      Deactivate
                    </Button>
                  ) : (
                    <Button>
                      <UserCheck className="h-4 w-4 mr-2" />
                      Activate
                    </Button>
                  )}
                  <Button variant="outline">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Permissions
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
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a manager to view details</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
