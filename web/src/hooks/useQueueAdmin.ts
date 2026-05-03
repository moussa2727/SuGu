/**
 * Hook pour la gestion des queues (ADMIN UNIQUEMENT)
 * Respecte strictement les endpoints backend admin/queues
 */
import { useState, useEffect } from 'react';
import { authService } from '@/src/services/auth.service';
import { queueService } from '@/src/services/queue.service';
import {
  QueueStatsResponse,
  QueueStatistics,
  QueueName,
  QueueManagementResponse,
  AdminQueueState,
} from '@/src/types/queue-admin.types';

export function useQueueAdmin() {
  const [state, setState] = useState<AdminQueueState>({
    stats: null,
    selectedQueue: null,
    isLoading: false,
    error: null,
    lastUpdated: null,
  });

  // Vérifier si l'utilisateur est ADMIN
  const tokenPayload = authService.decodeToken();
  const isAdmin = tokenPayload?.role === 'ADMIN';

  // Charger les statistiques de toutes les queues
  const loadQueueStats = async () => {
    if (!isAdmin) {
      setState(prev => ({
        ...prev,
        error: 'Accès réservé aux administrateurs',
        isLoading: false,
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await queueService.getQueueStats();

      if (response.success && response.data) {
        const queues = response.data;
        setState(prev => ({
          ...prev,
          stats: {
            queues,
            totalJobs: queues.reduce(
              (sum, q) => sum + q.waiting + q.active + q.completed + q.failed,
              0
            ),
            totalProcessed: queues.reduce(
              (sum, q) => sum + q.totalProcessed,
              0
            ),
            overallProcessingRate:
              queues.reduce((sum, q) => sum + q.processingRate, 0) /
              queues.length,
            systemHealth: 'healthy' as const,
            timestamp: new Date().toISOString(),
          },
          isLoading: false,
          lastUpdated: new Date().toISOString(),
        }));
      } else {
        setState(prev => ({
          ...prev,
          error:
            response.error?.message ||
            'Erreur lors du chargement des statistiques',
          isLoading: false,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur de connexion au serveur',
        isLoading: false,
      }));
    }
  };

  // Charger les statistiques d'une queue spécifique
  const loadQueueStatsByName = async (queueName: QueueName) => {
    if (!isAdmin) {
      setState(prev => ({
        ...prev,
        error: 'Accès réservé aux administrateurs',
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await queueService.getQueueStatsByName(queueName);

      if (response.success && response.data) {
        setState(prev => ({
          ...prev,
          selectedQueue: queueName,
          isLoading: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          error:
            response.error?.message || 'Erreur lors du chargement de la queue',
          isLoading: false,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur de connexion au serveur',
        isLoading: false,
      }));
    }
  };

  // Mettre en pause une queue
  const pauseQueue = async (queueName: QueueName) => {
    if (!isAdmin) {
      setState(prev => ({
        ...prev,
        error: 'Accès réservé aux administrateurs',
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await queueService.pauseQueue(queueName);

      if (response.success) {
        // Recharger les statistiques
        await loadQueueStats();
      } else {
        setState(prev => ({
          ...prev,
          error: response.error?.message || 'Erreur lors de la mise en pause',
          isLoading: false,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur de connexion au serveur',
        isLoading: false,
      }));
    }
  };

  // Reprendre une queue
  const resumeQueue = async (queueName: QueueName) => {
    if (!isAdmin) {
      setState(prev => ({
        ...prev,
        error: 'Accès réservé aux administrateurs',
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await queueService.resumeQueue(queueName);

      if (response.success) {
        // Recharger les statistiques
        await loadQueueStats();
      } else {
        setState(prev => ({
          ...prev,
          error: response.error?.message || 'Erreur lors de la reprise',
          isLoading: false,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur de connexion au serveur',
        isLoading: false,
      }));
    }
  };

  // Nettoyer une queue
  const cleanQueue = async (queueName: QueueName) => {
    if (!isAdmin) {
      setState(prev => ({
        ...prev,
        error: 'Accès réservé aux administrateurs',
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await queueService.cleanQueue(queueName);

      if (response.success) {
        // Recharger les statistiques
        await loadQueueStats();
      } else {
        setState(prev => ({
          ...prev,
          error: response.error?.message || 'Erreur lors du nettoyage',
          isLoading: false,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur de connexion au serveur',
        isLoading: false,
      }));
    }
  };

  // Effacer l'erreur
  const clearError = () => {
    setState(prev => ({ ...prev, error: null }));
  };

  // Auto-rafraîchissement toutes les 30 secondes
  useEffect(() => {
    if (isAdmin) {
      loadQueueStats();

      const interval = setInterval(loadQueueStats, 30000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]);

  return {
    ...state,
    isAdmin,
    loadQueueStats,
    loadQueueStatsByName,
    pauseQueue,
    resumeQueue,
    cleanQueue,
    clearError,
  };
}
