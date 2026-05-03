import { Global, Module } from '@nestjs/common';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { LoggerModule } from './logger/logger.module';
import { AppEventsService } from './events/app-events.service';

@Global()
@Module({
  imports: [CloudinaryModule, LoggerModule],
  providers: [AppEventsService],
  exports: [CloudinaryModule, LoggerModule, AppEventsService],
})
export class CommonModule {}
