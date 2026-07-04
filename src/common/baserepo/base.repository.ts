export abstract class BaseRepository<T, CreateDto, UpdateDto> {
  abstract create(data: CreateDto): Promise<T>;
  abstract update(data: UpdateDto): Promise<T>;
}
