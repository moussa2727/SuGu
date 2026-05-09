'use client';

import { useState, useEffect } from 'react';
import {
  MessageSquare,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Reply,
  Trash2,
  RefreshCw,
  Send,
  Eye,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { useContact } from '@/hooks/useContact';
import { useAuth } from '@/hooks/useAuth';
import type { Contact } from '@/types/contact';

// Composant Loader simple
function MessagesLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  );
}

// Modal de confirmation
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
    info: 'bg-indigo-600 hover:bg-indigo-700',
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

// Modal de réponse
function ReplyModal({
  isOpen,
  contact,
  onClose,
  onSend,
  isLoading,
}: {
  isOpen: boolean;
  contact: Contact | null;
  onClose: () => void;
  onSend: (response: string) => void;
  isLoading: boolean;
}) {
  const [replyText, setReplyText] = useState('');

  if (!isOpen || !contact) return null;

  const handleSend = () => {
    if (replyText.trim()) {
      onSend(replyText);
      setReplyText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <CardTitle>Répondre au message</CardTitle>
          <CardDescription>
            De: {contact.fullName} ({contact.email})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 mb-1">Message original:</p>
            <p className="text-sm text-gray-900">{contact.message}</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Votre réponse</label>
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="w-full min-h-32 p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Écrivez votre réponse..."
            />
          </div>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button onClick={handleSend} disabled={isLoading || !replyText.trim()}>
              <Send className="h-4 w-4 mr-2" />
              Envoyer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Modal de visualisation
function ViewModal({
  isOpen,
  contact,
  onClose,
}: {
  isOpen: boolean;
  contact: Contact | null;
  onClose: () => void;
}) {
  if (!isOpen || !contact) return null;

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <CardTitle>Détails du message</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Nom complet</p>
            <p className="font-medium">{contact.fullName}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium">{contact.email}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Message</p>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-900">{contact.message}</p>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Statut</p>
            <Badge variant={contact.isRead ? 'secondary' : 'default'}>
              {contact.isRead ? 'Lu' : 'Non lu'}
            </Badge>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Date d'envoi</p>
            <p className="font-medium">{formatDate(contact.createdAt)}</p>
          </div>
          {contact.adminResponse && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">Réponse administrateur</p>
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-green-800">{contact.adminResponse}</p>
              </div>
            </div>
          )}
          <div className="flex justify-end">
            <Button onClick={onClose}>Fermer</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminMessagesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const {
    contacts = [], // ✅ Valeur par défaut pour éviter undefined
    unreadCount = 0,
    statistics = null,
    isLoading: contactsLoading = false,
    error,
    fetchAllContacts,
    fetchContactById,
    respondToContact,
    markContactAsRead,
    markAllContactsAsRead,
    deleteContact,
    fetchContactStatistics,
    clearError,
  } = useContact();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    if (isAdmin) {
      fetchAllContacts({ page, limit });
      fetchContactStatistics();
    }
  }, [isAdmin, page, limit, fetchAllContacts, fetchContactStatistics]);

  // ✅ Vérification que contacts est un tableau avant filter
  const filteredContacts = Array.isArray(contacts) ? contacts.filter(contact => {
    if (!contact) return false;
    const matchesSearch =
      (contact.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.message || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'read' && contact.isRead) ||
      (filterStatus === 'unread' && !contact.isRead);
    return matchesSearch && matchesStatus;
  }) : [];

  const handleRefresh = () => {
    clearError();
    fetchAllContacts({ page, limit });
    fetchContactStatistics();
  };

  const handleReply = async (response: string) => {
    if (!selectedContact) return;
    setIsReplying(true);
    await respondToContact(selectedContact.id, { response });
    setIsReplying(false);
    setShowReplyModal(false);
    setSelectedContact(null);
    fetchAllContacts({ page, limit });
    fetchContactStatistics();
  };

  const handleMarkAsRead = async (contactId: string) => {
    await markContactAsRead(contactId, true);
    fetchAllContacts({ page, limit });
    fetchContactStatistics();
  };

  const handleMarkAllAsRead = async () => {
    await markAllContactsAsRead();
    fetchAllContacts({ page, limit });
    fetchContactStatistics();
  };

  const handleDelete = async (contactId: string) => {
    await deleteContact(contactId);
    setShowDeleteModal(false);
    setSelectedContact(null);
    fetchAllContacts({ page, limit });
    fetchContactStatistics();
  };

  const handleView = async (contact: Contact) => {
    const result = await fetchContactById(contact.id);
    if (result) {
      setSelectedContact(result);
      setShowViewModal(true);
      if (!contact.isRead) {
        await markContactAsRead(contact.id, true);
        fetchAllContacts({ page, limit });
        fetchContactStatistics();
      }
    }
  };

  const openReplyModal = (contact: Contact) => {
    setSelectedContact(contact);
    setShowReplyModal(true);
  };

  const openDeleteModal = (contact: Contact) => {
    setSelectedContact(contact);
    setShowDeleteModal(true);
  };

  const isLoading = authLoading || (contactsLoading && contacts.length === 0);

  if (isLoading) {
    return <MessagesLoader />;
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="bg-red-100 p-4 rounded-full">
          <AlertCircle className="h-16 w-16 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Accès Réservé</h2>
        <p className="text-gray-600 text-center max-w-md">
          Vous n'avez pas l'autorisation d'accéder à cette page. Seuls les
          administrateurs peuvent gérer les messages.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold text-gray-900'>Messages</h1>
          <p className='text-gray-600'>
            Gérez les messages et demandes de contact
          </p>
        </div>
        <div className='mt-4 sm:mt-0 flex items-center space-x-3'>
          <Button variant='outline' onClick={handleMarkAllAsRead}>
            <CheckCircle className='h-4 w-4 mr-2' />
            Tout marquer lu
          </Button>
          <Button variant='outline' onClick={handleRefresh}>
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <StatCard
          title="Total Messages"
          value={statistics?.total || 0}
          icon={MessageSquare}
          color="indigo"
        />
        <StatCard
          title="Non lus"
          value={statistics?.unread || 0}
          icon={AlertCircle}
          color="yellow"
        />
        <StatCard
          title="Taux de réponse"
          value={`${statistics?.responseRate || 0}%`}
          icon={CheckCircle}
          color="green"
        />
      </div>

      {/* Messages List */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between flex-wrap gap-4'>
            <CardTitle>Liste des Messages</CardTitle>
            <div className='flex items-center space-x-2'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                  placeholder='Rechercher...'
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className='pl-10 w-64'
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className='w-40'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>Tous</SelectItem>
                  <SelectItem value='unread'>Non lus</SelectItem>
                  <SelectItem value='read'>Lus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredContacts.length > 0 ? (
            <div className='space-y-4'>
              {filteredContacts.map(contact => (
                <div
                  key={contact.id}
                  className={`p-4 border rounded-lg transition-colors ${
                    !contact.isRead ? 'bg-indigo-50 border-indigo-200' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className='flex items-start justify-between flex-wrap gap-4'>
                    <div className='flex-1 min-w-0'>
                      <div className='flex items-center space-x-3 mb-2 flex-wrap gap-2'>
                        <span className='font-medium text-gray-900'>
                          {contact.fullName}
                        </span>
                        <span className='text-sm text-gray-500'>
                          {contact.email}
                        </span>
                        <Badge variant={contact.isRead ? 'secondary' : 'default'} size='sm'>
                          {contact.isRead ? 'Lu' : 'Non lu'}
                        </Badge>
                        {contact.respondedAt && (
                          <Badge variant='success' size='sm'>
                            <CheckCircle className='h-3 w-3 mr-1' />
                            Répondu
                          </Badge>
                        )}
                      </div>
                      <p className='text-sm text-gray-600 mb-2 line-clamp-2'>
                        {contact.message}
                      </p>
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span className='flex items-center'>
                          <Clock className='h-3 w-3 mr-1' />
                          {new Date(contact.createdAt).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </div>
                    <div className='flex items-center space-x-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleView(contact)}
                      >
                        <Eye className='h-4 w-4' />
                      </Button>
                      {!contact.isRead && (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => handleMarkAsRead(contact.id)}
                        >
                          <Check className='h-4 w-4' />
                        </Button>
                      )}
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => openReplyModal(contact)}
                      >
                        <Reply className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='destructive'
                        size='sm'
                        onClick={() => openDeleteModal(contact)}
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='text-center text-gray-500 py-8'>
              <MessageSquare className='h-12 w-12 mx-auto mb-4 text-gray-300' />
              <p>Aucun message trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reply Modal */}
      <ReplyModal
        isOpen={showReplyModal}
        contact={selectedContact}
        onClose={() => {
          setShowReplyModal(false);
          setSelectedContact(null);
        }}
        onSend={handleReply}
        isLoading={isReplying}
      />

      {/* View Modal */}
      <ViewModal
        isOpen={showViewModal}
        contact={selectedContact}
        onClose={() => {
          setShowViewModal(false);
          setSelectedContact(null);
        }}
      />

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title='Supprimer le message'
        message={`Êtes-vous sûr de vouloir supprimer le message de ${selectedContact?.fullName} ? Cette action est irréversible.`}
        confirmLabel='Supprimer'
        cancelLabel='Annuler'
        variant='danger'
        onConfirm={() => selectedContact && handleDelete(selectedContact.id)}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedContact(null);
        }}
      />
    </div>
  );
}

// Composant StatCard interne
function StatCard({ title, value, icon: Icon, color }: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'text-indigo-600 bg-indigo-100',
    yellow: 'text-yellow-600 bg-yellow-100',
    green: 'text-green-600 bg-green-100',
  };

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardTitle className='text-sm font-medium text-gray-600'>
          {title}
        </CardTitle>
        <div className={`rounded-lg ${colorClasses[color]} p-2`}>
          <Icon className={`h-4 w-4`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className='text-2xl font-bold text-gray-900'>{value}</div>
      </CardContent>
    </Card>
  );
}