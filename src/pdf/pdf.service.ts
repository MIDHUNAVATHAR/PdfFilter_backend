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
import { IPdfService } from './pdf.service.interface';
import { ERROR_MESSAGE } from '../constants';

const execPromise = promisify(exec);

@Injectable()
export class PdfService implements IPdfService {
  private readonly _logger = new Logger(PdfService.name);
  private readonly _tempDir = path.join(process.cwd(), 'temp_uploads');

  async uploadPdf(
    file: Express.Multer.File,
  ): Promise<{ pdfId: string; name: string; totalPages: number }> {
    if (!file) {
      throw new BadRequestException(ERROR_MESSAGE.NO_FILE_UPLOAD);
    }

    const pdfId = crypto.randomUUID();
    const pdfDir = path.join(this._tempDir, pdfId);
    fs.mkdirSync(pdfDir, { recursive: true });

    const originalPath = path.join(pdfDir, 'original.pdf');
    fs.writeFileSync(originalPath, file.buffer);

    try {
      const pdfDoc = await PDFDocument.load(file.buffer);
      const totalPages = pdfDoc.getPageCount();

      if (totalPages === 0) {
        throw new BadRequestException(ERROR_MESSAGE.INVALID_PDF);
      }

      // Convert PDF to images using pdftoppm
      const outputPrefix = path.join(pdfDir, 'page');
      const cmd = `pdftoppm -png -r 100 "${originalPath}" "${outputPrefix}"`;
      await execPromise(cmd);

      return { pdfId, name: file.originalname, totalPages };
    } catch {
      // Clean up directory if failed
      fs.rmSync(pdfDir, { recursive: true, force: true });

      throw new InternalServerErrorException(ERROR_MESSAGE.FAIL_PROCESS_PDF);
    }
  }

  getPageImage(pdfId: string, pageNumber: number): string {
    const pdfDir = path.join(this._tempDir, pdfId);
    if (!fs.existsSync(pdfDir)) {
      throw new NotFoundException(ERROR_MESSAGE.PDF_SESSION_EXPIRED);
    }

    const files = fs.readdirSync(pdfDir);
    const regex = new RegExp(`^page-0*${pageNumber}\\.png$`);
    const match = files.find((f) => regex.test(f));

    if (!match) {
      throw new NotFoundException(ERROR_MESSAGE.PDF_PAGE_NOT_FOUND);
    }

    return path.join(pdfDir, match);
  }

  async extractPdf(
    pdfId: string,
    pages: number[],
  ): Promise<{ downloadUrl: string }> {
    const pdfDir = path.join(this._tempDir, pdfId);
    if (!fs.existsSync(pdfDir)) {
      throw new NotFoundException(ERROR_MESSAGE.PDF_SESSION_EXPIRED);
    }

    const originalPath = path.join(pdfDir, 'original.pdf');
    if (!fs.existsSync(originalPath)) {
      throw new NotFoundException(ERROR_MESSAGE.PDF_ORIGINAL_NOT_FOUND);
    }

    if (!pages || pages.length === 0) {
      throw new BadRequestException(ERROR_MESSAGE.INVALID_PDF);
    }

    try {
      const originalBuffer = fs.readFileSync(originalPath);
      const originalDoc = await PDFDocument.load(originalBuffer);
      const totalPages = originalDoc.getPageCount();

      // Validate selected pages
      for (const pageNum of pages) {
        if (pageNum < 1 || pageNum > totalPages) {
          throw new BadRequestException(ERROR_MESSAGE.PDF_PAGE_NUM_INVALID);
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

      return { downloadUrl: `/pdf/download/${pdfId}` };
    } catch {
      throw new InternalServerErrorException(ERROR_MESSAGE.PDF_EXTRACT_FAIL);
    }
  }

  getExtractedPdfPath(pdfId: string): string {
    const pdfDir = path.join(this._tempDir, pdfId);
    const extractedPath = path.join(pdfDir, 'extracted.pdf');
    if (!fs.existsSync(extractedPath)) {
      throw new NotFoundException(ERROR_MESSAGE.EXTRACT_PDF_NOT_FOUND);
    }
    return extractedPath;
  }
}
