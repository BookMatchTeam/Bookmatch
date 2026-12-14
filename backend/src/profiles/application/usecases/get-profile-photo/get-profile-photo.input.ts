export interface GetProfilePhotoInput {
  /** Como chegaram na rota: ainda não se sabe se são UUIDs (RN-17). */
  readonly userId: string;
  readonly photoId: string;
}
