import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('Course')
export class CourseModel {
  @Field(() => ID)
  id!: number;

  @Field()
  title!: string;

  @Field()
  level!: string;
}
