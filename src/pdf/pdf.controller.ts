import type { Express } from 'express';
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
  Inject,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RESPONSE_STATUS } from '../constants';
import { ExtractPdfDto } from './dtos/pdf.dto';
import { RESPONSE_MESSAGE } from '../constants';
import type { IPdfService } from './pdf.service.interface';

@Controller('pdf')
export class PdfController {
  constructor(
    @Inject('PdfService')
    private readonly _pdfService: IPdfService,
  ) {}

  /***
   * upload pdf and process and store in server memory
   */
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.OK)
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    const result = await this._pdfService.uploadPdf(file);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.PDF_UPLOAD_SUCCESS,
      data: result,
    };
  }

  /***
   * give each pages of pdf based on pagenumber
   */
  @Get('page/:pdfId/:pageNumber')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  getPageImage(
    @Param('pdfId') pdfId: string,
    @Param('pageNumber', ParseIntPipe) pageNumber: number,
    @Res() res: Response,
  ) {
    const imagePath = this._pdfService.getPageImage(pdfId, pageNumber);
    return res.sendFile(imagePath);
  }

  /***
   * extract pdf with pagenumbers
   */
  @Post('extract')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async extractPdf(@Body() body: ExtractPdfDto) {
    const result = await this._pdfService.extractPdf(body.pdfId, body.pages);
    return {
      status: RESPONSE_STATUS.SUCCESS,
      message: RESPONSE_MESSAGE.PDF_EXTRACT_SUCCESS,
      data: result,
    };
  }

  /***
   * download the extracted pdf
   */
  @Get('download/:pdfId')
  downloadPdf(@Param('pdfId') pdfId: string, @Res() res: Response) {
    const filePath = this._pdfService.getExtractedPdfPath(pdfId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="extracted-${pdfId}.pdf"`,
    );
    return res.sendFile(filePath);
  }
}
