import { Query, Resolver } from '@nestjs/graphql';
import { CoursesService } from '../courses.service.js';
import { CourseModel } from './course.model.js';

@Resolver(() => CourseModel)
export class CoursesResolver {
  constructor(private readonly coursesService: CoursesService) {}

  @Query(() => [CourseModel], {
    name: 'courses',
    description: 'Lista hasta 10 cursos para una consulta de solo lectura.',
  })
  async findCourses(): Promise<CourseModel[]> {
    const { items } = await this.coursesService.findAll({
      page: 1,
      limit: 10,
      sortBy: 'id',
      order: 'ASC',
    });

    return items;
  }
}
