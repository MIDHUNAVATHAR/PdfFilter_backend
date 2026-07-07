import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as fs from 'fs';
import * as path from 'path';
import { TIME_MILLISECONDS } from '../constants';

@Injectable()
export class PdfCleanupService implements OnModuleInit {
  private readonly _logger = new Logger(PdfCleanupService.name);
  private readonly _tempDir = path.join(process.cwd(), 'temp_uploads');

  onModuleInit(): void {
    if (!fs.existsSync(this._tempDir)) {
      fs.mkdirSync(this._tempDir, { recursive: true });
      this._logger.log(`Created temp directory: ${this._tempDir}`);
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  cleanupTempFiles() {
    try {
      if (!fs.existsSync(this._tempDir)) return;

      const dirs = fs.readdirSync(this._tempDir);
      const now = Date.now();
      const oneHour = TIME_MILLISECONDS.ONE_HOUR;

      for (const dir of dirs) {
        const dirPath = path.join(this._tempDir, dir);
        const stat = fs.statSync(dirPath);

        if (stat.isDirectory() && now - stat.mtimeMs > oneHour) {
          fs.rmSync(dirPath, {
            recursive: true,
            force: true,
          });

          this._logger.log(`Deleted ${dir}`);
        }
      }
    } catch (error) {
      this._logger.error('Failed to cleanup temp files', error);
    }
  }
}
