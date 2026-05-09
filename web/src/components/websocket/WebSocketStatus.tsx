'use client';

import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useWsStatus } from '@/websocket';
interface WebSocketStatusProps {
  showDetailed?: boolean;
  namespace?: 'auth' | 'contacts' | 'orders' | 'products' | 'users' | 'cart';
}

export const WebSocketStatus: React.FC<WebSocketStatusProps> = ({ 
  showDetailed = false,
  namespace = 'auth'
}) => {
  // Utiliser le hook existant pour n'importe quel namespace
  const wsStatus = useWsStatus(namespace);
  
  const isConnected = wsStatus.status === 'connected';
  const isConnecting = wsStatus.status === 'connecting' || wsStatus.status === 'reconnecting';
  const error = wsStatus.error;

  const getStatusColor = () => {
    if (isConnected) return 'bg-green-500';
    if (isConnecting) return 'bg-yellow-500';
    if (error) return 'bg-red-500';
    return 'bg-gray-500';
  };

  const getStatusText = () => {
    if (isConnected) return 'Connecté';
    if (isConnecting) return 'Connexion...';
    if (error) return 'Erreur';
    return 'Déconnecté';
  };

  const getStatusIcon = () => {
    if (isConnected) return <Wifi className='h-3 w-3' />;
    if (isConnecting) return <Loader2 className='h-3 w-3 animate-spin' />;
    return <WifiOff className='h-3 w-3' />;
  };

  return (
    <div className='flex items-center gap-2'>
      <Badge
        variant='outline'
        className={`${getStatusColor()} text-white border-none hover:text-black  flex items-center gap-1`}
      >
        {getStatusIcon()}
        <span className='text-xs'>{getStatusText()}</span>
      </Badge>

      {showDetailed && error && (
        <span className='text-xs text-red-500 max-w-32 truncate' title={error}>
          {error}
        </span>
      )}
      
      {showDetailed && namespace === 'contacts' && isConnected && (
        <span className='text-xs text-green-500 ml-2'>
          Temps réel actif
        </span>
      )}
    </div>
  );
};