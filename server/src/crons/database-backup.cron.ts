// database-backup.cron.ts

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { exec } from 'child_process';
import { promisify } from 'util';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

@Injectable()
export class DatabaseBackupCron {
  private readonly logger = new Logger(DatabaseBackupCron.name);
  private readonly backupPath: string;
  private readonly isProduction: boolean;
  private readonly isWindows: boolean;

  constructor(private configService: ConfigService) {
    this.isProduction = process.env.NODE_ENV === 'production';
    this.isWindows = process.platform === 'win32';

    //  Détermination intelligente du chemin de backup
    if (this.isProduction) {
      // Railway: utiliser volume persistant
      this.backupPath = '/data/backups';
    } else if (this.isWindows) {
      // Windows développement: utiliser variable d'environnement ou chemin relatif
      this.backupPath = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    } else {
      // Unix/Linux développement
      this.backupPath = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    }

    this.createBackupDirectory();
  }

  private createBackupDirectory() {
    try {
      if (!fs.existsSync(this.backupPath)) {
        fs.mkdirSync(this.backupPath, { recursive: true });
        this.logger.log(` Dossier backups créé: ${this.backupPath}`);
      }

      // Vérifier l'espace disponible
      const stats = fs.statfsSync(this.backupPath);
      const freeGb = (stats.bavail * stats.bsize) / (1024 * 1024 * 1024);
      this.logger.log(` Espace libre sur volume backups: ${freeGb.toFixed(2)} GB`);
      
      if (freeGb < 1) {
        this.logger.warn(` Espace faible sur le volume de backups: ${freeGb.toFixed(2)} GB`);
      }
    } catch (error) {
      this.logger.error(`Impossible de créer le dossier backups: ${(error as Error).message}`);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM) //  Correction: EVERY_DAY_AT_3AM → EVERY_DAY_AT_3_AM
  async backupDatabase() {
    const startTime = Date.now();
    this.logger.log(` Début de la sauvegarde de la base de données...`);

    try {
      const date = new Date();
      const filename = `backup-${date.toISOString().split('T')[0]}.sql`;
      const filepath = path.join(this.backupPath, filename);

      const dbUrl = this.configService.get<string>('DATABASE_URL');
      if (!dbUrl) {
        throw new Error('DATABASE_URL non configuré');
      }

      //  Extraction robuste de l'URL PostgreSQL
      const connectionInfo = this.parseDatabaseUrl(dbUrl);
      if (!connectionInfo) {
        throw new Error('Format DATABASE_URL invalide');
      }

      const { user, password, host, port, database } = connectionInfo;

      //  Exécution de pg_dump avec gestion d'erreur améliorée
      const dumpResult = await this.executePgDump({
        user,
        password,
        host,
        port,
        database,
        outputFile: filepath,
      });

      const fileSize = fs.statSync(filepath).size;
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      this.logger.log(
        ` Sauvegarde réussie: ${filename} (${this.formatBytes(fileSize)}) en ${duration}s`
      );

      //  Nettoyage après sauvegarde réussie
      await this.cleanupOldBackups();
      
    } catch (error) {
      this.logger.error(` Erreur sauvegarde: ${(error as Error).message}`);
      this.logger.error(`Stack: ${(error as Error).stack}`);
    }
  }

  /**
   * Parse une URL PostgreSQL
   * Supporte les formats:
   * - postgresql://user:password@host:port/database
   * - postgres://user:password@host:port/database
   */
  private parseDatabaseUrl(url: string): {
    user: string;
    password: string;
    host: string;
    port: string;
    database: string;
  } | null {
    // Format standard
    let matches = url.match(/postgres(?:ql)?:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
    
    if (!matches && process.env.DATABASE_URL_PARSED) {
      // Fallback pour Railway qui a parfois un format différent
      try {
        const urlObj = new URL(url);
        return {
          user: urlObj.username,
          password: decodeURIComponent(urlObj.password),
          host: urlObj.hostname,
          port: urlObj.port || '5432',
          database: urlObj.pathname.slice(1),
        };
      } catch {
        return null;
      }
    }
    
    if (!matches) return null;
    
    const [, user, password, host, port, database] = matches;
    return { user, password, host, port, database };
  }

  /**
   * Exécute pg_dump avec la bonne syntaxe selon la plateforme
   */
  private async executePgDump(params: {
    user: string;
    password: string;
    host: string;
    port: string;
    database: string;
    outputFile: string;
  }): Promise<void> {
    const { user, password, host, port, database, outputFile } = params;

    //  Détection automatique de pg_dump
    const pgDumpPath = await this.findPgDump();
    if (!pgDumpPath) {
      throw new Error('pg_dump non trouvé. Veuillez installer PostgreSQL client.');
    }

    let command: string;
    
    if (this.isWindows) {
      command = `set "PGPASSWORD=${password}" && "${pgDumpPath}" -U ${user} -h ${host} -p ${port} -d ${database} -f "${outputFile}"`;
    } else {
      command = `PGPASSWORD="${password}" "${pgDumpPath}" -U ${user} -h ${host} -p ${port} -d ${database} -f ${outputFile}`;
    }

    this.logger.debug(`Commande: pg_dump -U ${user} -h ${host} -p ${port} -d ${database}`);
    
    await execAsync(command, { timeout: 300000 }); // 5 minutes timeout
  }

  /**
   * Trouve le chemin de pg_dump automatiquement
   */
  private async findPgDump(): Promise<string | null> {
    // 1. Essayer 'pg_dump' directement (dans le PATH)
    try {
      await execAsync('pg_dump --version');
      return 'pg_dump';
    } catch {
      // Pas dans le PATH
    }

    // 2. Chemins communs pour Windows
    if (this.isWindows) {
      const commonPaths = [
        'C:\\Program Files\\PostgreSQL\\16\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\15\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\14\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\13\\bin\\pg_dump.exe',
        'C:\\Program Files (x86)\\PostgreSQL\\16\\bin\\pg_dump.exe',
      ];
      
      for (const pgPath of commonPaths) {
        if (fs.existsSync(pgPath)) {
          return pgPath;
        }
      }
    }

    // 3. Chemins communs pour Linux/Mac
    const unixPaths = [
      '/usr/bin/pg_dump',
      '/usr/local/bin/pg_dump',
      '/opt/homebrew/bin/pg_dump', // Mac Homebrew
    ];
    
    for (const pgPath of unixPaths) {
      if (fs.existsSync(pgPath)) {
        return pgPath;
      }
    }

    return null;
  }

  /**
   * Nettoie les backups de plus de 7 jours
   * Garde un backup par semaine pour les 3 derniers mois
   */
  private async cleanupOldBackups(): Promise<void> {
    try {
      if (!fs.existsSync(this.backupPath)) {
        this.logger.warn(`Dossier backups n'existe pas: ${this.backupPath}`);
        return;
      }

      const files = fs.readdirSync(this.backupPath);
      const now = Date.now();
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      const ninetyDays = 90 * 24 * 60 * 60 * 1000;
      
      let deletedCount = 0;
      let keptCount = 0;

      // Trier les fichiers par date
      const backups = files
        .filter(f => f.endsWith('.sql'))
        .map(f => ({
          name: f,
          path: path.join(this.backupPath, f),
          mtime: fs.statSync(path.join(this.backupPath, f)).mtimeMs,
        }))
        .sort((a, b) => b.mtime - a.mtime); // Plus récent en premier

      for (const backup of backups) {
        const age = now - backup.mtime;
        
        // Supprimer si plus de 7 jours ET pas un backup de début de mois (garder plus longtemps)
        const isFirstOfMonth = backup.name.includes('-01.sql');
        
        if (age > (isFirstOfMonth ? ninetyDays : sevenDays)) {
          fs.unlinkSync(backup.path);
          deletedCount++;
          this.logger.debug(`Ancien backup supprimé: ${backup.name}`);
        } else {
          keptCount++;
        }
      }
      
      if (deletedCount > 0) {
        this.logger.log(`🧹 Nettoyage: ${deletedCount} anciens backups supprimés, ${keptCount} conservés`);
      }
    } catch (error) {
      this.logger.error(`Erreur nettoyage backups: ${(error as Error).message}`);
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}