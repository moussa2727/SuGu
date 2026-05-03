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
import { useContacts } from '@/src/hooks/useContacts';

export default function AdminMessagesPage() {
  const {
    contacts,
    unreadCount,
    isLoading,
    isAdmin,
    fetchContacts,
    getContact,
    respondToContact,
    markAsRead,
    markAllAsRead,
    deleteContact,
    getStatistics,
    setSelectedContact: setSelectedContactStore,
  } = useContacts();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    null
  );
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [statistics, setStatistics] = useState<any>(null);
  const [page, setPage] = useState(1);
  const limit = 20;

  useEffect(() => {
    if (isAdmin) {
      fetchContacts({ page, limit });
      loadStatistics();
    }
  }, [isAdmin, page, limit]);

  const loadStatistics = async () => {
    const result = await getStatistics();
    if (result.data) {
      setStatistics(result.data);
    }
  };

  const getStatusColor = (isRead: boolean) => {
    return isRead ? 'secondary' : 'success';
  };

  const getStatusLabel = (isRead: boolean) => {
    return isRead ? 'Lu' : 'Non lu';
  };

  const filteredContacts =
    contacts?.filter(contact => {
      const matchesSearch =
        contact.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.message.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'read' && contact.isRead) ||
        (filterStatus === 'unread' && !contact.isRead);
      return matchesSearch && matchesStatus;
    }) || [];

  const handleReply = async () => {
    if (!selectedContactId || !replyText.trim()) return;
    await respondToContact(selectedContactId, { response: replyText });
    setShowReplyModal(false);
    setReplyText('');
    setSelectedContactId(null);
    fetchContacts({ page, limit });
  };

  const handleMarkAsRead = async (contactId: string) => {
    await markAsRead(contactId, true);
    fetchContacts({ page, limit });
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    fetchContacts({ page, limit });
  };

  const handleDelete = async (contactId: string) => {
    await deleteContact(contactId);
    setShowDeleteModal(false);
    setSelectedContactId(null);
    fetchContacts({ page, limit });
  };

  const handleView = async (contactId: string) => {
    const result = await getContact(contactId);
    if (result.data) {
      setSelectedContactStore(result.data);
      setShowViewModal(true);
    }
  };

  const openReplyModal = (contactId: string) => {
    setSelectedContactId(contactId);
    setShowReplyModal(true);
  };

  const openDeleteModal = (contactId: string) => {
    setSelectedContactId(contactId);
    setShowDeleteModal(true);
  };

  const getContactById = (contactId: string) => {
    return contacts?.find(c => c.id === contactId);
  };

  if (isLoading && !contacts) {
    return <AdministratorsLoader />;
  }

  if (!isAdmin) {
    return (
      <div className='flex items-center justify-center h-96'>
        <div className='text-center text-gray-500'>
          <AlertCircle className='h-12 w-12 mx-auto mb-4 text-gray-300' />
          <p>Accès réservé aux administrateurs</p>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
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
          <Button
            variant='outline'
            onClick={() => fetchContacts({ page, limit })}
          >
            <RefreshCw className='h-4 w-4 mr-2' />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Total Messages
            </CardTitle>
            <MessageSquare className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {contacts?.length || 0}
            </div>
            <p className='text-sm text-gray-600'>Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Non lus
            </CardTitle>
            <AlertCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {unreadCount}
            </div>
            <p className='text-sm text-gray-600'>À traiter</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
            <CardTitle className='text-sm font-medium text-gray-600'>
              Taux de réponse
            </CardTitle>
            <CheckCircle className='h-4 w-4 text-gray-400' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-gray-900'>
              {contacts?.length > 0
                ? Math.round(
                    (((contacts?.length || 0) - unreadCount) /
                      (contacts?.length || 1)) *
                      100
                  )
                : 0}
              %
            </div>
            <p className='text-sm text-gray-600'>Répondu</p>
          </CardContent>
        </Card>
      </div>

      {/* Messages List */}
      <Card>
        <CardHeader>
          <div className='flex items-center justify-between'>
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
                  <SelectValue />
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
                  className={`p-4 border rounded-lg hover:bg-gray-50 transition-colors ${
                    !contact.isRead ? 'bg-blue-50 border-blue-200' : ''
                  }`}
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <span className='font-medium text-gray-900'>
                          {contact.fullName}
                        </span>
                        <span className='text-sm text-gray-500'>
                          {contact.email}
                        </span>
                        <Badge
                          variant={getStatusColor(contact.isRead)}
                          size='sm'
                        >
                          {getStatusLabel(contact.isRead)}
                        </Badge>
                      </div>
                      <p className='text-sm text-gray-600 mb-2 line-clamp-2'>
                        {contact.message}
                      </p>
                      <div className='flex items-center space-x-4 text-sm text-gray-500'>
                        <span className='flex items-center'>
                          <Clock className='h-3 w-3 mr-1' />
                          {new Date(contact.createdAt).toLocaleDateString(
                            'fr-FR'
                          )}
                        </span>
                        {contact.respondedAt && (
                          <span className='flex items-center text-green-600'>
                            <CheckCircle className='h-3 w-3 mr-1' />
                            Répondu le{' '}
                            {new Date(contact.respondedAt).toLocaleDateString(
                              'fr-FR'
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className='flex items-center space-x-2 ml-4'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleView(contact.id)}
                      >
                        <Eye className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleMarkAsRead(contact.id)}
                      >
                        <Check className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => openReplyModal(contact.id)}
                      >
                        <Reply className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='destructive'
                        size='sm'
                        onClick={() => openDeleteModal(contact.id)}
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
      {showReplyModal && selectedContactId && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Répondre au message</CardTitle>
              <CardDescription>
                Message original: {getContactById(selectedContactId)?.message}
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Votre réponse</label>
                <textarea
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  className='w-full min-h-32 p-3 border rounded-lg resize-none'
                  placeholder='Écrivez votre réponse...'
                />
              </div>
              <div className='flex justify-end space-x-2'>
                <Button
                  variant='outline'
                  onClick={() => setShowReplyModal(false)}
                >
                  Annuler
                </Button>
                <Button onClick={handleReply}>
                  <Send className='h-4 w-4 mr-2' />
                  Envoyer
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && (
        <div className='fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50'>
          <Card className='w-full max-w-md mx-4'>
            <CardHeader>
              <CardTitle>Détails du message</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              {contacts?.find(c => c.id === selectedContactId) && (
                <>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Nom complet</p>
                    <p className='font-medium'>
                      {contacts.find(c => c.id === selectedContactId)?.fullName}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Email</p>
                    <p className='font-medium'>
                      {contacts.find(c => c.id === selectedContactId)?.email}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Message</p>
                    <p className='font-medium'>
                      {contacts.find(c => c.id === selectedContactId)?.message}
                    </p>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Statut</p>
                    <Badge
                      variant={getStatusColor(
                        contacts.find(c => c.id === selectedContactId)
                          ?.isRead || false
                      )}
                    >
                      {getStatusLabel(
                        contacts.find(c => c.id === selectedContactId)
                          ?.isRead || false
                      )}
                    </Badge>
                  </div>
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-600'>Date</p>
                    <p className='font-medium'>
                      {new Date(
                        contacts.find(c => c.id === selectedContactId)
                          ?.createdAt || ''
                      ).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {contacts.find(c => c.id === selectedContactId)
                    ?.adminResponse && (
                    <div className='space-y-2'>
                      <p className='text-sm text-gray-600'>Réponse admin</p>
                      <p className='font-medium'>
                        {
                          contacts.find(c => c.id === selectedContactId)
                            ?.adminResponse
                        }
                      </p>
                    </div>
                  )}
                </>
              )}
              <div className='flex justify-end'>
                <Button onClick={() => setShowViewModal(false)}>Fermer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title='Supprimer le message'
        message={`Êtes-vous sûr de vouloir supprimer le message de ${getContactById(selectedContactId || '')?.fullName} ?`}
        confirmLabel='Supprimer'
        cancelLabel='Annuler'
        variant='danger'
        onConfirm={() => handleDelete(selectedContactId || '')}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedContactId(null);
        }}
      />
    </div>
  );
}
