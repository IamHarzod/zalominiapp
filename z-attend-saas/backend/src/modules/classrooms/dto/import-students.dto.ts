import { IsArray, ValidateNested, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class ImportStudentItemDto {
  @IsNotEmpty()
  @IsString()
  studentCode: string;

  @IsNotEmpty()
  @IsString()
  fullName: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;
}

export class ImportStudentsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportStudentItemDto)
  students: ImportStudentItemDto[];
}
