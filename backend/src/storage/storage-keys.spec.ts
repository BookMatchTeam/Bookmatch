import { storageKeys } from './storage-keys.js';

const userId = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10';
const bookId = '0193a3b2-8888-7a1d-9f00-2b6c1d8e4f10';
const photoId = '0193a3b2-9999-7a1d-9f00-2b6c1d8e4f10';

describe('storageKeys', () => {
  it('guarda a foto de perfil na pasta do usuário', () => {
    expect(storageKeys.profilePhoto(userId, photoId)).toBe(
      `users/${userId}/profile-photo/${photoId}.webp`,
    );
  });

  it('guarda a foto de livro na pasta do livro', () => {
    expect(storageKeys.bookPhoto(bookId, photoId)).toBe(
      `books/${bookId}/photos/${photoId}.webp`,
    );
  });

  it('dá a pasta de um usuário e a de um livro, para listar ou apagar tudo', () => {
    expect(storageKeys.userFolder(userId)).toBe(`users/${userId}/`);
    expect(storageKeys.bookFolder(bookId)).toBe(`books/${bookId}/`);
  });

  it.each(['', '../outro', 'a/b', 'com espaço', 'ação'])(
    'recusa identificador que sairia da pasta ou criaria pastas novas: %j',
    (id) => {
      expect(() => storageKeys.profilePhoto(id, photoId)).toThrow(
        'Identificador inválido para chave de armazenamento',
      );
      expect(() => storageKeys.bookPhoto(bookId, id)).toThrow(
        'Identificador inválido para chave de armazenamento',
      );
      expect(() => storageKeys.userFolder(id)).toThrow(
        'Identificador inválido para chave de armazenamento',
      );
    },
  );
});
