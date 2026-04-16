import { Module } from '@nestjs/common';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { PdfGeneratorModule } from './pdf/pdf-generator.module';
import { LoggerModule } from './logger/logger.module';
import { SessionModule } from './middlewares/session.module';

@Module({
  imports: [CloudinaryModule, PdfGeneratorModule, LoggerModule, SessionModule],
  exports: [CloudinaryModule, PdfGeneratorModule, LoggerModule, SessionModule],
})
export class CommonModule {}
