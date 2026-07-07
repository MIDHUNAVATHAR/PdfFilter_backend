export interface IPdfService {
  uploadPdf(file: Express.Multer.File): Promise<{
    pdfId: string;
    name: string;
    totalPages: number;
  }>;

  getPageImage(pdfId: string, pageNumber: number): string;

  extractPdf(
    pdfId: string,
    pages: number[],
  ): Promise<{
    downloadUrl: string;
  }>;

  getExtractedPdfPath(pdfId: string): string;
}
