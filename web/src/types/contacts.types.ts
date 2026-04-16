/**
 * Types pour les contacts
 */

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  message: string;
  isRead: boolean;
  adminResponse: string | null;
  respondedAt: string | null;
  respondedBy: string | null;
  createdAt: string;
  updatedAt: string;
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

export interface MarkAsReadData {
  isRead: boolean;
}

export interface ContactStatistics {
  total: number;
  unread: number;
  read: number;
  replied: number;
  pending: number;
}

export interface ContactQuery {
  page?: number;
  limit?: number;
  isRead?: boolean;
  email?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  showDeleted?: boolean;
  isReplied?: boolean;
}

export interface ContactResponse {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  message: string;
  isRead: boolean;
  adminResponse: string | null;
  respondedAt: string | null;
  respondedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactListResponse {
  data: ContactResponse[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
}

export interface MarkAllReadResponse {
  count: number;
}
