/// <reference types="multer" />

import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';
import { PDFDocument } from 'pdf-lib';

const execPromise = promisify(exec);

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly tempDir = path.join(process.cwd(), 'temp_uploads');

  constructor() {
    // Ensure temp directory exists
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }

    // Start periodic cleanup (every 15 minutes, delete folders older than 1 hour)
    setInterval(
      () => {
        this.cleanupTempFiles();
      },
      15 * 60 * 1000,
    );
  }

  private cleanupTempFiles(): void {
    try {
      if (!fs.existsSync(this.tempDir)) return;
      const dirs = fs.readdirSync(this.tempDir);
      const now = Date.now();
      const oneHour = 60 * 60 * 1000;

      for (const dir of dirs) {
        const dirPath = path.join(this.tempDir, dir);
        const stat = fs.statSync(dirPath);
        if (stat.isDirectory() && now - stat.mtimeMs > oneHour) {
          fs.rmSync(dirPath, { recursive: true, force: true });
          this.logger.log(`Cleaned up temporary directory: ${dir}`);
        }
      }
    } catch (error) {
      this.logger.error('Failed to clean up temp files:', error);
    }
  }

  async uploadPdf(
    file: Express.Multer.File,
  ): Promise<{ pdfId: string; name: string; totalPages: number }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const pdfId = crypto.randomUUID();
    const pdfDir = path.join(this.tempDir, pdfId);
    fs.mkdirSync(pdfDir, { recursive: true });

    const originalPath = path.join(pdfDir, 'original.pdf');
    fs.writeFileSync(originalPath, file.buffer);

    try {
      const pdfDoc = await PDFDocument.load(file.buffer);
      const totalPages = pdfDoc.getPageCount();

      if (totalPages === 0) {
        throw new BadRequestException('PDF has no pages');
      }

      // Convert PDF to images using pdftoppm
      const outputPrefix = path.join(pdfDir, 'page');
      const cmd = `pdftoppm -png -r 100 "${originalPath}" "${outputPrefix}"`;
      await execPromise(cmd);

      return {
        pdfId,
        name: file.originalname,
        totalPages,
      };
    } catch (error: unknown) {
      // Clean up directory if failed
      fs.rmSync(pdfDir, { recursive: true, force: true });
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to process uploaded PDF: ${message}`);
      throw new InternalServerErrorException('Failed to process PDF');
    }
  }

  getPageImage(pdfId: string, pageNumber: number): string {
    const pdfDir = path.join(this.tempDir, pdfId);
    if (!fs.existsSync(pdfDir)) {
      throw new NotFoundException('PDF session not found or expired');
    }

    const files = fs.readdirSync(pdfDir);
    const regex = new RegExp(`^page-0*${pageNumber}\\.png$`);
    const match = files.find((f) => regex.test(f));

    if (!match) {
      throw new NotFoundException(`Page ${pageNumber} image not found`);
    }

    return path.join(pdfDir, match);
  }

  async extractPdf(
    pdfId: string,
    pages: number[],
  ): Promise<{ downloadUrl: string }> {
    const pdfDir = path.join(this.tempDir, pdfId);
    if (!fs.existsSync(pdfDir)) {
      throw new NotFoundException('PDF session not found or expired');
    }

    const originalPath = path.join(pdfDir, 'original.pdf');
    if (!fs.existsSync(originalPath)) {
      throw new NotFoundException('Original PDF file not found');
    }

    if (!pages || pages.length === 0) {
      throw new BadRequestException('No pages selected for extraction');
    }

    try {
      const originalBuffer = fs.readFileSync(originalPath);
      const originalDoc = await PDFDocument.load(originalBuffer);
      const totalPages = originalDoc.getPageCount();

      // Validate selected pages
      for (const pageNum of pages) {
        if (pageNum < 1 || pageNum > totalPages) {
          throw new BadRequestException(
            `Invalid page number: ${pageNum}. Total pages: ${totalPages}`,
          );
        }
      }

      const newDoc = await PDFDocument.create();
      // Copy pages in the specified order (0-indexed in pdf-lib)
      const pageIndices = pages.map((p) => p - 1);
      const copiedPages = await newDoc.copyPages(originalDoc, pageIndices);

      for (const page of copiedPages) {
        newDoc.addPage(page);
      }

      const extractedBytes = await newDoc.save();
      const extractedPath = path.join(pdfDir, 'extracted.pdf');
      fs.writeFileSync(extractedPath, extractedBytes);

      return {
        downloadUrl: `/pdf/download/${pdfId}`,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to extract pages: ${message}`);
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to extract PDF pages');
    }
  }

  getExtractedPdfPath(pdfId: string): string {
    const pdfDir = path.join(this.tempDir, pdfId);
    const extractedPath = path.join(pdfDir, 'extracted.pdf');
    if (!fs.existsSync(extractedPath)) {
      throw new NotFoundException(
        'Extracted PDF not found. Please extract first.',
      );
    }
    return extractedPath;
  }
}
