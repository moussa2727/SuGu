// config/config.module.ts
import { Module, Global } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import appConfig, {
  redisConfig,
  bullConfig,
  emailConfig,
  jwtConfig,
  storageConfig,
  databaseConfig,
  securityConfig,
  logsConfig,
  backupConfig,
  notificationsConfig,
  analyticsConfig,
} from './app.config';
import { AppConfigService } from './app.config.service';

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      load: [
        appConfig,
        redisConfig,
        bullConfig,
        emailConfig,
        jwtConfig,
        storageConfig,
        databaseConfig,
        securityConfig,
        logsConfig,
        backupConfig,
        notificationsConfig,
        analyticsConfig,
      ],
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath: ['.env', '.env.local', '.env.production'],
    }),
  ],
  providers: [AppConfigService],
  exports: [AppConfigService, NestConfigModule],
})
export class AppConfigModule {}
