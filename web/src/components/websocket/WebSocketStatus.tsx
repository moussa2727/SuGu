'use client';

import React, { useContext } from 'react';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { WebSocketContext } from '@/src/contexts/WebSocketContext';

export const WebSocketStatus: React.FC = () => {
  // Safe access to context - returns undefined if not available
  const context = useContext(WebSocketContext);

  // If context is not available, render nothing or a default state
  if (!context) {
    return (
      <Badge
        variant='outline'
        className='bg-gray-500 text-white border-none flex items-center gap-1'
      >
        <WifiOff className='h-3 w-3' />
        <span className='text-xs'>Hors ligne</span>
      </Badge>
    );
  }

  const { isConnected, isConnecting, error } = context;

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
    if (error) return <WifiOff className='h-3 w-3' />;
    return <WifiOff className='h-3 w-3' />;
  };

  return (
    <div className='flex items-center gap-2'>
      <Badge
        variant='outline'
        className={`${getStatusColor()} text-white border-none flex items-center gap-1 hover:bg-blue-500 hover:text-white`}
      >
        {getStatusIcon()}
        <span className='text-xs'>{getStatusText()}</span>
      </Badge>

      {error && (
        <span className='text-xs text-red-500 max-w-32 truncate' title={error}>
          {error}
        </span>
      )}
    </div>
  );
};
