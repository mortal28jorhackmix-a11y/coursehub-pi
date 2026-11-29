import {Body,Controller,Delete,Get,Param,ParseIntPipe,Patch,Post,Query,UseGuards,} from '@nestjs/common';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CoursesService } from './courses.service.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type.js';
import { UserRole } from '../users/user-role.enum.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

@Controller({ path: 'courses', version: '1' })
export class CoursesController {
    constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourse: UpdateCourseUseCase,
  ) {}

  @Get()
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Curso creado correctamente' })
  @ApiUnauthorizedResponse({ description: 'Token Bearer ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene permiso para crear cursos' })
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.coursesService.create(createCourseDto, actor);
  }

  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Curso actualizado correctamente' })
  @ApiUnauthorizedResponse({ description: 'Token Bearer ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene permiso para actualizar cursos' })
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.updateCourse.execute(id, dto, actor);
  }

  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Curso eliminado correctamente' })
  @ApiUnauthorizedResponse({ description: 'Token Bearer ausente o inválido' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene permiso para eliminar cursos' })
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
