export interface GetBookPhotoInput {
  /** Como chegaram na rota: ainda não se sabe se são UUIDs (RN-18). */
  readonly bookId: string;
  readonly photoId: string;
}
