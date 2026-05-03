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
import { AdministratorsLoader } from '@/src/components/shared/admin/admin-loader';
import { ConfirmModal } from '@/src/components/shared/confirm-modal';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useCategories } from '@/src/hooks/useCategories';
import { useAuthStore } from '@/src/stores/authStore';
import { Category } from '@/src/types/categories.types';

export default function CategoriesPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  const {
    categories,
    categoryTree,
    isLoading,
    fetchCategories,
    fetchCategoryTree,
    deleteCategory,
    clearError,
  } = useCategories();

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'active' | 'inactive'
  >('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'tree'>('list');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_LIMIT = 50;

  // Fetch categories on mount and when filters change
  useEffect(() => {
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterStatus !== 'all') query.isActive = filterStatus === 'active';
    fetchCategories(query);
    fetchCategoryTree();
  }, [
    currentPage,
    searchTerm,
    filterStatus,
    fetchCategories,
    fetchCategoryTree,
  ]);

  // Get category stats
  const getCategoryStats = () => {
    const totalCategories = categories.length;
    const activeCategories = categories.filter(c => c.isActive).length;
    const inactiveCategories = totalCategories - activeCategories;
    const rootCategories = categories.filter(c => !c.parentId).length;
    const childCategories = totalCategories - rootCategories;

    return {
      totalCategories,
      activeCategories,
      inactiveCategories,
      rootCategories,
      childCategories,
    };
  };

  const {
    totalCategories,
    activeCategories,
    inactiveCategories,
    rootCategories,
    childCategories,
  } = getCategoryStats();

  // Handle refresh
  const handleRefresh = () => {
    clearError();
    const query: any = { page: currentPage, limit: PAGE_LIMIT };
    if (searchTerm) query.search = searchTerm;
    if (filterStatus !== 'all') query.isActive = filterStatus === 'active';
    fetchCategories(query);
    fetchCategoryTree();
  };

  // Handle delete
  const handleDeleteClick = (categoryId: string) => {
    setCategoryToDelete(categoryId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (categoryToDelete) {
      const result = await deleteCategory(categoryToDelete);
      if (result.error) {
        console.error('Delete error:', result.error);
      } else {
        setSelectedCategory(null);
      }
    }
    setShowDeleteConfirm(false);
    setCategoryToDelete(null);
  };

  // Toggle category expansion in tree view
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

  // Render tree node recursively
  const renderTreeNode = (node: any, level: number = 0) => {
    const isExpanded = expandedCategories.has(node.id);
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} style={{ marginLeft: level * 20 }}>
        <div
          onClick={() => setSelectedCategory(node)}
          className={`p-3 border-b cursor-pointer transition-colors ${
            selectedCategory?.id === node.id
              ? 'bg-blue-50 border-blue-200'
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
            <div className='w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center overflow-hidden'>
              {node.imageUrl ? (
                <img
                  src={node.imageUrl}
                  alt={node.name}
                  className='w-full h-full object-cover'
                />
              ) : (
                <FolderTree className='h-4 w-4 text-blue-600' />
              )}
            </div>
            <div className='flex-1 min-w-0'>
              <p className='font-medium text-gray-900 truncate'>{node.name}</p>
              <p className='text-sm text-gray-500 truncate'>{node.slug}</p>
            </div>
            {node.isActive ? (
              <CheckCircle className='h-4 w-4 text-green-500' />
            ) : (
              <XCircle className='h-4 w-4 text-red-500' />
            )}
          </div>
        </div>
        {isExpanded && hasChildren && (
          <div>
            {node.children.map((child: any) =>
              renderTreeNode(child, level + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Show loader while fetching
  if (isLoading && categories.length === 0) {
    return <AdministratorsLoader />;
  }

  // Accès réservé aux administrateurs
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
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Catégories
            </CardTitle>
            <FolderTree className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {totalCategories}
            </div>
            <p className='text-sm text-gray-600'>Toutes les catégories</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Actives
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {activeCategories}
            </div>
            <p className='text-sm text-gray-600'>Catégories actives</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Racines
            </CardTitle>
            <FolderTree className='h-4 w-4 text-blue-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {rootCategories}
            </div>
            <p className='text-sm text-gray-600'>Catégories parentes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Enfants
            </CardTitle>
            <ChevronRight className='h-4 w-4 text-purple-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {childCategories}
            </div>
            <p className='text-sm text-gray-600'>Sous-catégories</p>
          </CardContent>
        </Card>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Categories List */}
        <Card className='lg:col-span-1'>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <CardTitle>Toutes les Catégories</CardTitle>
              <Badge variant={activeCategories > 0 ? 'success' : 'secondary'}>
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
            <div className='max-h-96 overflow-y-auto'>
              {categories.length === 0 ? (
                <div className='p-8 text-center text-gray-500'>
                  <FolderTree className='h-12 w-12 mx-auto mb-4 text-gray-300' />
                  <p>Aucune catégorie trouvée</p>
                </div>
              ) : viewMode === 'tree' ? (
                <div>{categoryTree.map(node => renderTreeNode(node))}</div>
              ) : (
                categories.map((category: Category) => (
                  <div
                    key={category.id}
                    onClick={() => setSelectedCategory(category)}
                    className={`p-4 border-b cursor-pointer transition-colors ${
                      selectedCategory?.id === category.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className='flex items-center space-x-3 mb-3'>
                      <div className='w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center overflow-hidden'>
                        {category.imageUrl ? (
                          <img
                            src={category.imageUrl}
                            alt={category.name}
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <FolderTree className='h-5 w-5 text-blue-600' />
                        )}
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='font-medium text-gray-900 truncate'>
                          {category.name}
                        </p>
                        <p className='text-sm text-gray-500 truncate'>
                          {category.slug}
                        </p>
                      </div>
                      {category.isActive ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <XCircle className='h-4 w-4 text-red-500' />
                      )}
                    </div>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center space-x-2'>
                        <Badge
                          variant={category.isActive ? 'success' : 'warning'}
                          size='sm'
                        >
                          {category.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        {category.parentId && (
                          <Badge variant='secondary' size='sm'>
                            Sous-catégorie
                          </Badge>
                        )}
                      </div>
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
                    <div className='w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center overflow-hidden'>
                      {selectedCategory.imageUrl ? (
                        <img
                          src={selectedCategory.imageUrl}
                          alt={selectedCategory.name}
                          className='w-full h-full object-cover'
                        />
                      ) : (
                        <FolderTree className='h-8 w-8 text-blue-600' />
                      )}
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
                {/* Status */}
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Statut de la Catégorie
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-2'>
                          {selectedCategory.isActive ? (
                            <CheckCircle className='h-4 w-4 text-green-500' />
                          ) : (
                            <XCircle className='h-4 w-4 text-red-500' />
                          )}
                          <Badge
                            variant={
                              selectedCategory.isActive ? 'success' : 'warning'
                            }
                          >
                            {selectedCategory.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm'>
                        Ordre d'affichage
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex items-center space-x-4'>
                        <div>
                          <p className='text-2xl font-bold text-gray-900'>
                            {selectedCategory.sortOrder}
                          </p>
                          <p className='text-sm text-gray-600'>Position</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Category Details */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>
                      Détails de la Catégorie
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div className='flex items-center space-x-2'>
                        <Settings className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>Slug</p>
                          <p className='font-medium'>{selectedCategory.slug}</p>
                        </div>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <FolderTree className='h-4 w-4 text-gray-400' />
                        <div>
                          <p className='text-sm text-gray-600'>
                            Catégorie parente
                          </p>
                          <p className='font-medium'>
                            {selectedCategory.parentId
                              ? categories.find(
                                  c => c.id === selectedCategory.parentId
                                )?.name || 'Non trouvée'
                              : 'Racine'}
                          </p>
                        </div>
                      </div>
                      {selectedCategory.description && (
                        <div className='flex items-start space-x-2 md:col-span-2'>
                          <Settings className='h-4 w-4 text-gray-400 mt-1' />
                          <div>
                            <p className='text-sm text-gray-600'>Description</p>
                            <p className='font-medium'>
                              {selectedCategory.description}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Dates */}
                <Card>
                  <CardHeader className='pb-3'>
                    <CardTitle className='text-sm'>Dates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Date de création
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedCategory.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className='text-sm text-gray-600'>
                          Dernière mise à jour
                        </p>
                        <p className='font-medium'>
                          {formatDate(selectedCategory.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className='flex items-center space-x-3'>
                  <Button variant='outline'>
                    <Edit className='h-4 w-4 mr-2' />
                    Modifier
                  </Button>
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
