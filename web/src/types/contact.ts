// ============================================================================
// TYPES - CONTACTS
// ============================================================================
// types/contact.ts

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  message: string;
  isRead: boolean;
  adminResponse: string | null;
  respondedAt: Date | null;
  respondedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  userId: string | null;
}

export interface ContactListResponse {
  data: Contact[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
}

export interface ContactStatistics {
  total: number;
  unread: number;
  responded: number;
  pending: number;
  responseRate: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface CreateContactData {
  firstName?: string;
  lastName?: string;
  email: string;
  message: string;
}

export interface RespondContactData {
  response: string;
  markAsRead?: boolean;
}

export interface ContactQueryParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  email?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  showDeleted?: boolean;
  isReplied?: boolean;
}

export interface MarkAllAsReadResponse {
  count: number;
}


export interface UnreadCountResponse {
  count: number;
}
