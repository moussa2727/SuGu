import { Module, Global } from '@nestjs/common';
import { MailService } from './mail.service';
import { EmailConfig } from '../config/email.config';

@Global()
@Module({
  imports: [],
  providers: [MailService, EmailConfig],
  exports: [MailService, EmailConfig],
})
export class MailModule {}
