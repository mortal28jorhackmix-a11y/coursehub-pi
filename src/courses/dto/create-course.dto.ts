import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({ description: 'Título del curso', example: 'Introducción a NestJS' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Nivel del curso',
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'beginner',
  })
  @IsIn(['beginner', 'intermediate', 'advanced'])
  level: string;
}
