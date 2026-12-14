export interface GetBookPhotoGateway {
  /** A foto existe, é deste livro e o livro não foi removido (RN-18, RN-21). */
  photoExists(bookId: string, photoId: string): Promise<boolean>;
}
