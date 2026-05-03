/**
 * Types pour la gestion des queues (file d'attente)
 * Correspondance stricte avec les interfaces backend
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
// Job Status
// ============================================================================

export enum JobStatus {
  WAITING = 'waiting',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELAYED = 'delayed',
  PAUSED = 'paused',
  STUCK = 'stuck',
}

// ============================================================================
// Job Priority
// ============================================================================

export enum JobPriority {
  LOW = 1,
  NORMAL = 5,
  HIGH = 10,
  CRITICAL = 15,
}

// ============================================================================
// Job Types
// ============================================================================

export enum JobType {
  EMAIL_SEND = 'EMAIL_SEND',
  NOTIFICATION_SEND = 'NOTIFICATION_SEND',
  ANALYTICS_UPDATE = 'ANALYTICS_UPDATE',
  REVIEW_MODERATE = 'REVIEW_MODERATE',
  BACKUP_CREATE = 'BACKUP_CREATE',
  REPORT_GENERATE = 'REPORT_GENERATE',
  STOCK_ALERT = 'STOCK_ALERT',
  ORDER_PROCESS = 'ORDER_PROCESS',
}

// ============================================================================
// Job Entity & Response
// ============================================================================

export interface QueueJob {
  id: string;
  name: string;
  queue: QueueName;
  type: JobType;
  data: Record<string, unknown>;
  opts: {
    attempts: number;
    delay: number;
    priority: JobPriority;
    removeOnComplete: number;
    removeOnFail: number;
  };
  progress: number;
  status: JobStatus;
  processedOn?: string;
  finishedOn?: string;
  failedReason?: string;
  stacktrace?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QueueJobResponse {
  id: string;
  name: string;
  queue: QueueName;
  type: JobType;
  data: Record<string, unknown>;
  opts: {
    attempts: number;
    delay: number;
    priority: JobPriority;
    removeOnComplete: number;
    removeOnFail: number;
  };
  progress: number;
  status: JobStatus;
  processedOn?: string;
  finishedOn?: string;
  failedReason?: string;
  stacktrace?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QueueJobListResponse {
  data: QueueJobResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Queue Statistics
// ============================================================================

export interface QueueStats {
  name: QueueName;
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

export interface QueueStatsResponse {
  queues: QueueStats[];
  totalJobs: number;
  totalProcessed: number;
  overallProcessingRate: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
  timestamp: string;
}

// ============================================================================
// Create/Update Job Data
// ============================================================================

export interface CreateJobData {
  name: string;
  queue: QueueName;
  type: JobType;
  data: Record<string, unknown>;
  opts?: {
    delay?: number;
    priority?: JobPriority;
    attempts?: number;
    removeOnComplete?: number;
    removeOnFail?: number;
  };
}

export interface UpdateJobData {
  name?: string;
  data?: Record<string, unknown>;
  priority?: JobPriority;
  delay?: number;
}

// ============================================================================
// Job Query & Filters
// ============================================================================

export interface JobQuery {
  queue?: QueueName;
  status?: JobStatus;
  type?: JobType;
  priority?: JobPriority;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'processedOn' | 'finishedOn';
  sortOrder?: 'asc' | 'desc';
  createdAfter?: string;
  createdBefore?: string;
  search?: string;
}

// ============================================================================
// Queue Management
// ============================================================================

export interface QueueManagement {
  queue: QueueName;
  action: 'pause' | 'resume' | 'clean' | 'drain';
  options?: {
    keepActive?: boolean;
    count?: number;
    grace?: number;
  };
}

export interface BulkJobAction {
  jobIds: string[];
  action: 'retry' | 'cancel' | 'delete' | 'promote';
}

// ============================================================================
// Dead Letter Queue
// ============================================================================

export interface DLQJob extends QueueJob {
  originalQueue: QueueName;
  failureCount: number;
  firstFailedAt: string;
  lastFailedAt: string;
  errorDetails: {
    code: string;
    message: string;
    stack?: string;
  };
}

export interface DLQJobResponse extends DLQJob {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface DLQJobListResponse {
  data: DLQJobResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================================================
// Queue Health Check
// ============================================================================

export interface QueueHealthCheck {
  queue: QueueName;
  isHealthy: boolean;
  issues: Array<{
    type: 'stuck_jobs' | 'high_failure_rate' | 'memory_usage' | 'connection';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    count?: number;
    threshold?: number;
  }>;
  metrics: {
    stuckJobsCount: number;
    failureRate: number;
    averageWaitTime: number;
    memoryUsage: number;
  };
  lastCheckAt: string;
}

export interface QueueHealthResponse {
  overallHealth: 'healthy' | 'warning' | 'critical';
  queues: QueueHealthCheck[];
  systemMetrics: {
    totalJobs: number;
    totalProcessed: number;
    averageProcessingTime: number;
    uptime: number;
  };
  recommendations: string[];
  checkedAt: string;
}
