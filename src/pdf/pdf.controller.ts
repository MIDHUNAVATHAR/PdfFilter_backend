/// <reference types="multer" />

import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Res,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { PdfService } from './pdf.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RESPONSE_STATUS } from '../constants';
import { ExtractPdfDto } from './dtos/extract-pdf.dto';

@Controller('pdf')
export class PdfController {
  constructor(private readonly pdfService: PdfService) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.OK)
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    const result = await this.pdfService.uploadPdf(file);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: 'PDF uploaded and processed successfully',
      data: result,
    };
  }

  @Get('page/:pdfId/:pageNumber')
  getPageImage(
    @Param('pdfId') pdfId: string,
    @Param('pageNumber', ParseIntPipe) pageNumber: number,
    @Res() res: Response,
  ) {
    const imagePath = this.pdfService.getPageImage(pdfId, pageNumber);
    return res.sendFile(imagePath);
  }

  @Post('extract')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async extractPdf(@Body() body: ExtractPdfDto) {
    const result = await this.pdfService.extractPdf(body.pdfId, body.pages);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: 'PDF pages extracted successfully',
      data: result,
    };
  }

  @Get('download/:pdfId')
  downloadPdf(@Param('pdfId') pdfId: string, @Res() res: Response) {
    const filePath = this.pdfService.getExtractedPdfPath(pdfId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="extracted-${pdfId}.pdf"`,
    );
    return res.sendFile(filePath);
  }
}
