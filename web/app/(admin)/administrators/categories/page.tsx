'use client';

import { useState, useEffect } from 'react';
import {
  FolderTree,
  Search,
  Filter,
  Eye,
  Download,
  Plus,
  CheckCircle,
  XCircle,
  Settings,
  Edit,
  Trash2,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  Shield,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCategory } from '@/hooks/useCategory';
import { useAuth } from '@/hooks/useAuth';
import type { Category } from '@/types/category';

// Composant simple pour le loader
function CategoriesLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  );
}

// Composant simple pour le modal de confirmation
function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isOpen) return null;

  const variantClasses = {
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-amber-600 hover:bg-amber-700',
    info: 'bg-blue-600 hover:bg-blue-700',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-2 text-sm text-gray-600">{message}</p>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${variantClasses[variant]} transition-colors`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const {
    categories,
    categoryTree,
    isLoading: categoriesLoading,
    fetchCategories,
    fetchCategoryTree,
    deleteCategory,
    clearError,
  } = useCategory();

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'tree'>('list');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Chargement des catégories
  useEffect(() => {
    if (isAdmin) {
      fetchCategories();
      fetchCategoryTree();
    }
  }, [isAdmin, fetchCategories, fetchCategoryTree]);

  // Filtrage des catégories
  const filteredCategories = categories.filter(cat => {
    const matchesSearch = searchTerm === '' || 
      cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cat.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' ||
      (filterStatus === 'active' && cat.isActive) ||
      (filterStatus === 'inactive' && !cat.isActive);
    return matchesSearch && matchesStatus;
  });

  // Statistiques
  const totalCategories = categories.length;
  const activeCategories = categories.filter(c => c.isActive).length;
  const inactiveCategories = totalCategories - activeCategories;
  const rootCategories = categories.filter(c => !c.parentId).length;

  // Rafraîchissement
  const handleRefresh = () => {
    clearError();
    fetchCategories();
    fetchCategoryTree();
  };

  // Suppression
  const handleDeleteClick = (categoryId: string) => {
    setCategoryToDelete(categoryId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (categoryToDelete) {
      const success = await deleteCategory(categoryToDelete);
      if (success) {
        setSelectedCategory(null);
      }
    }
    setShowDeleteConfirm(false);
    setCategoryToDelete(null);
  };

  // Expansion de l'arbre
  const toggleExpand = (categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  // Rendu récursif de l'arbre
  const renderTreeNode = (node: Category, level: number = 0) => {
    const isExpanded = expandedCategories.has(node.id);
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} style={{ marginLeft: level * 20 }}>
        <div
          onClick={() => setSelectedCategory(node)}
          className={`p-3 border-b cursor-pointer transition-colors ${
            selectedCategory?.id === node.id
              ? 'bg-indigo-50 border-indigo-200'
              : 'hover:bg-gray-50'
          }`}
        >
          <div className='flex items-center space-x-2'>
            {hasChildren && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                className='p-1 hover:bg-gray-200 rounded'
              >
                {isExpanded ? (
                  <ChevronDown className='h-4 w-4' />
                ) : (
                  <ChevronRight className='h-4 w-4' />
                )}
              </button>
            )}
            <div className='w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center'>
              <FolderTree className='h-4 w-4 text-indigo-600' />
            </div>
            <div className='flex-1 min-w-0'>
              <p className='font-medium text-gray-900 truncate'>{node.name}</p>
              <p className='text-xs text-gray-500 truncate'>{node.slug}</p>
            </div>
            {node.isActive ? (
              <CheckCircle className='h-4 w-4 text-green-500' />
            ) : (
              <XCircle className='h-4 w-4 text-red-500' />
            )}
          </div>
        </div>
        {isExpanded && hasChildren && node.children && (
          <div>
            {node.children.map((child: Category) => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const formatDate = (dateString: string | Date) => {
    const d = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const isLoading = authLoading || (categoriesLoading && categories.length === 0);

  if (isLoading) {
    return <CategoriesLoader />;
  }

  if (!isAdmin) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[60vh] space-y-4'>
        <div className='bg-red-100 p-4 rounded-full'>
          <Shield className='h-16 w-16 text-red-600' />
        </div>
        <h2 className='text-2xl font-bold text-gray-900'>Accès Réservé</h2>
        <p className='text-gray-600 text-center max-w-md'>
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          administrateurs peuvent gérer les catégories.
        </p>
        <div className='flex items-center space-x-2 text-sm text-gray-500'>
          <Lock className='h-4 w-4' />
          <span>Rôle requis: ADMIN</span>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Catégories</h1>
          <p className='text-gray-600'>Gérez les catégories de produits</p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
          <Button variant='outline'>
            <Download className='h-4 w-4 mr-2' />
            Exporter
          </Button>
          <Button>
            <Plus className='h-4 w-4 mr-2' />
            Nouvelle Catégorie
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-6'>
        <StatCard
          title="Total Catégories"
          value={totalCategories}
          subtitle="Toutes les catégories"
          icon={FolderTree}
          color="indigo"
        />
        <StatCard
          title="Actives"
          value={activeCategories}
          subtitle="Catégories actives"
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Inactives"
          value={inactiveCategories}
          subtitle="Catégories inactives"
          icon={XCircle}
          color="red"
        />
        <StatCard
          title="Racines"
          value={rootCategories}
          subtitle="Catégories parentes"
          icon={FolderTree}
          color="purple"
        />
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Categories List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Toutes les Catégories</CardTitle>
              <Badge variant={activeCategories > 0 ? 'default' : 'secondary'}>
                {activeCategories} actives
              </Badge>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {/* Search and Filter */}
            <div className='p-4 border-b space-y-3'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher une catégorie...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>
              <div className='grid grid-cols-2 gap-2'>
                <Select
                  value={filterStatus}
                  onValueChange={(value: 'all' | 'active' | 'inactive') =>
                    setFilterStatus(value)
                  }
                >
                  <SelectTrigger>
                    <Filter className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Statut' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>Tous les statuts</SelectItem>
                    <SelectItem value='active'>Actives</SelectItem>
                    <SelectItem value='inactive'>Inactives</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={viewMode}
                  onValueChange={(value: 'list' | 'tree') => setViewMode(value)}
                >
                  <SelectTrigger>
                    <FolderTree className='h-4 w-4 mr-2' />
                    <SelectValue placeholder='Vue' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='list'>Liste</SelectItem>
                    <SelectItem value='tree'>Arbre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Categories List */}
            <div className='max-h-[500px] overflow-y-auto'>
              {filteredCategories.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <FolderTree className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucune catégorie trouvée</p>
                </div>
              ) : viewMode === 'tree' && categoryTree.length > 0 ? (
                <div>{categoryTree.map((node: Category) => renderTreeNode(node))}</div>
              ) : (
                filteredCategories.map((category: Category) => (
                  <div
                    key={category.id}
                    onClick={() => setSelectedCategory(category)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedCategory?.id === category.id
                        ? 'bg-indigo-50 border-indigo-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3'>
                      <div className='w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center'>
                        <FolderTree className='h-5 w-5 text-indigo-600' />
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900 truncate'>
                          {category.name}
                        </p>
                        <p className='text-xs text-gray-500 truncate'>
                          {category.slug}
                        </p>
                      </div>
                      {category.isActive ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <XCircle className='h-4 w-4 text-red-500' />
                      )}
                    </div>
                    <div className='flex items-center justify-between mt-2'>
                      <Badge variant={category.isActive ? 'default' : 'secondary'} size='sm'>
                        {category.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      {category.parentId && (
                        <span className='text-xs text-gray-400'>Sous-catégorie</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Category Detail */}
        <Card className='lg:col-span-2'>
          {selectedCategory ? (
            <>
              <CardHeader>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center space-x-4'>
                    <div className='w-16 h-16 bg-indigo-100 rounded-xl flex items-center justify-center'>
                      <FolderTree className='h-8 w-8 text-indigo-600' />
                    </div>
                    <div>
                      <CardTitle>{selectedCategory.name}</CardTitle>
                      <CardDescription>{selectedCategory.slug}</CardDescription>
                    </div>
                  </div>
                  <div className='flex items-center space-x-2'>
                    <Button variant='outline' size='sm'>
                      <Eye className='h-4 w-4' />
                    </Button>
                    <Button variant='outline' size='sm'>
                      <Edit className='h-4 w-4' />
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => handleDeleteClick(selectedCategory.id)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Status Cards */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div className='p-4 bg-gray-50 rounded-xl'>
                    <p className='text-sm text-gray-500 mb-2'>Statut</p>
                    <div className='flex items-center space-x-2'>
                      {selectedCategory.isActive ? (
                        <CheckCircle className='h-5 w-5 text-green-500' />
                      ) : (
                        <XCircle className='h-5 w-5 text-red-500' />
                      )}
                      <Badge variant={selectedCategory.isActive ? 'default' : 'secondary'}>
                        {selectedCategory.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>
                  <div className='p-4 bg-gray-50 rounded-xl'>
                    <p className='text-sm text-gray-500 mb-2'>Ordre d'affichage</p>
                    <p className='text-2xl font-bold text-gray-900'>
                      {selectedCategory.sortOrder}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className='p-4 bg-gray-50 rounded-xl space-y-3'>
                  <h3 className='font-medium text-gray-900'>Détails</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <p className='text-sm text-gray-500'>Slug</p>
                      <p className='font-medium text-gray-900'>{selectedCategory.slug}</p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Catégorie parente</p>
                      <p className='font-medium text-gray-900'>
                        {selectedCategory.parentId
                          ? categories.find(c => c.id === selectedCategory.parentId)?.name || 'Non trouvée'
                          : 'Racine'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className='p-4 bg-gray-50 rounded-xl'>
                  <h3 className='font-medium text-gray-900 mb-3'>Dates</h3>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <p className='text-sm text-gray-500'>Date de création</p>
                      <p className='font-medium text-gray-900'>
                        {formatDate(selectedCategory.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className='text-sm text-gray-500'>Dernière mise à jour</p>
                      <p className='font-medium text-gray-900'>
                        {formatDate(selectedCategory.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className='flex items-center justify-center h-96'>
              <div className='text-center text-gray-500'>
                <FolderTree className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                <p>Sélectionnez une catégorie pour voir les détails</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title='Supprimer la catégorie'
        message='Êtes-vous sûr de vouloir supprimer cette catégorie ? Cette action est irréversible et affectera tous les produits associés.'
        confirmLabel='Oui, supprimer'
        cancelLabel='Non, annuler'
        variant='danger'
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setCategoryToDelete(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({ title, value, subtitle, icon: Icon, color }: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'text-indigo-600 bg-indigo-100',
    green: 'text-green-600 bg-green-100',
    red: 'text-red-600 bg-red-100',
    purple: 'text-purple-600 bg-purple-100',
  };

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium text-gray-600'>
          {title}
        </CardTitle>
        <div className={`rounded-lg ${colorClasses[color]} p-2`}>
          <Icon className={`h-4 w-4 text-${color}-600`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold text-gray-900'>{value}</div>
        <p className='text-sm text-gray-600'>{subtitle}</p>
      </CardContent>
    </Card>
  );
}