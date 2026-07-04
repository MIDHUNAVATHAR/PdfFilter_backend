import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class ExtractPdfDto {
  @IsString()
  @IsNotEmpty()
  pdfId!: string;

  @IsArray()
  @IsNumber({}, { each: true })
  pages!: number[];
}
