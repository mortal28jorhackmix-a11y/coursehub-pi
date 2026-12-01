import { CoursesService } from '../courses.service.js';
import { Course } from '../entities/course.entity.js';
import { CoursesResolver } from './courses.resolver.js';

describe('CoursesResolver', () => {
  const findAll = vi.fn<CoursesService['findAll']>();
  const resolver = new CoursesResolver({ findAll } as unknown as CoursesService);

  beforeEach(() => {
    findAll.mockReset();
  });

  it('returns the first 10 courses through the existing read service', async () => {
    const course = { id: 1, title: 'NestJS', level: 'beginner' } as Course;
    findAll.mockResolvedValue({
      items: [course],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    await expect(resolver.findCourses()).resolves.toEqual([course]);
    expect(findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: 'id',
      order: 'ASC',
    });
  });
});
