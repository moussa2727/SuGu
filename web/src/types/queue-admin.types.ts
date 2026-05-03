/**
 * Types pour la gestion des queues (ADMIN UNIQUEMENT)
 * Correspondance stricte avec les endpoints backend admin/queues
 */

// ============================================================================
// Queue Names
// ============================================================================

export enum QueueName {
  EMAIL = 'email',
  NOTIFICATIONS = 'notifications',
  ANALYTICS = 'analytics',
  REVIEWS = 'reviews',
  BACKUP = 'backup',
  REPORT = 'report',
  DLQ = 'dlq', // Dead Letter Queue
  CRITICAL = 'critical', // High priority real-time
}

// ============================================================================
// Queue Statistics (Backend exact)
// ============================================================================

export interface QueueStatistics {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: number;
  totalProcessed: number;
  processingRate: number;
  averageProcessingTime: number;
  lastProcessedAt?: string;
}

// ============================================================================
// Queue Management Responses
// ============================================================================

export interface QueueStatsResponse {
  queues: QueueStatistics[];
  totalJobs: number;
  totalProcessed: number;
  overallProcessingRate: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
  timestamp: string;
}

export interface QueueManagementResponse {
  message: string;
  cleaned?: number;
}

// ============================================================================
// Queue Management Data
// ============================================================================

export interface QueueManagementData {
  queueName: QueueName;
  action: 'pause' | 'resume' | 'clean';
}

// ============================================================================
// Admin Queue State
// ============================================================================

export interface AdminQueueState {
  stats: QueueStatsResponse | null;
  selectedQueue: QueueName | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}
