// ============================================================================
// APP EVENTS MODULE
// ============================================================================
//
// Ce module fournit le service AppEventsService de manière globale (@Global).
// Il doit être importé une seule fois dans AppModule. Ne jamais importer
// ce module ailleurs ou re-provider AppEventsService dans un autre module.
//
// Les WebSocket gateways s'abonnent aux observables de ce service et
// forwardent les événements vers Socket.IO.
//
// ============================================================================

import { Global, Module } from '@nestjs/common';
import { AppEventsService } from './app-events.service';

@Global()
@Module({
  providers: [AppEventsService],
  exports: [AppEventsService],
})
export class AppEventsModule {}
