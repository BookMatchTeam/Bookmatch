import { InvalidBookDataException } from '../exceptions/invalid-book-data.exception.js';
import { Book } from './book.entity.js';
import { BookPhoto, type BookPhotoRole } from './book-photo.entity.js';
import { BookAuthor } from './vo/book-author.vo.js';
import { BookCondition } from './vo/book-condition.vo.js';
import { BookTitle } from './vo/book-title.vo.js';
import { Sharing } from './vo/sharing.vo.js';

const now = new Date('2026-12-14T15:30:00.000Z');

function photo(role: BookPhotoRole, id = `photo-${role}`): BookPhoto {
  return BookPhoto.create({
    id,
    role,
    width: 1200,
    height: 1600,
    sizeBytes: 184_320,
    now,
  });
}

function publish(photos: BookPhoto[]) {
  return Book.publish({
    id: 'book-1',
    ownerId: 'user-1',
    title: BookTitle.create('Macunaíma'),
    author: BookAuthor.create('Mário de Andrade'),
    condition: BookCondition.create('GOOD'),
    sharing: Sharing.create(['LOAN', 'TRADE'], 21),
    photos,
    now,
  });
}

describe('Book', () => {
  it('publica o livro disponível, do dono da sessão (RN-05)', () => {
    const book = publish([photo('COVER'), photo('PAGES')]);

    expect(book.id).toBe('book-1');
    expect(book.ownerId).toBe('user-1');
    expect(book.title.value).toBe('Macunaíma');
    expect(book.author.value).toBe('Mário de Andrade');
    expect(book.condition.value).toBe('GOOD');
    expect(book.sharing.types).toEqual(['LOAN', 'TRADE']);
    expect(book.sharing.loanDays).toBe(21);
    expect(book.status).toBe('AVAILABLE');
    expect(book.createdAt).toEqual(now);
  });

  it('ordena as fotos como COVER, PAGES, DETAIL (RN-15)', () => {
    const book = publish([photo('DETAIL'), photo('PAGES'), photo('COVER')]);

    expect(book.photos.map((item) => item.role)).toEqual([
      'COVER',
      'PAGES',
      'DETAIL',
    ]);
  });

  it.each([
    ['sem capa', ['PAGES']],
    ['sem páginas', ['COVER', 'DETAIL']],
    ['com papel repetido', ['COVER', 'PAGES', 'PAGES']],
  ] as const)('recusa publicar %s (RN-06)', (_, roles) => {
    expect(() =>
      publish(roles.map((role, index) => photo(role, `p-${index}`))),
    ).toThrow(InvalidBookDataException);
  });

  it('reconstrói um livro gravado com o status dele', () => {
    const book = Book.restore({
      id: 'book-1',
      ownerId: 'user-1',
      title: BookTitle.create('Macunaíma'),
      author: BookAuthor.create('Mário de Andrade'),
      condition: BookCondition.create('WORN'),
      sharing: Sharing.create(['DONATION'], null),
      status: 'PAUSED',
      photos: [photo('PAGES'), photo('COVER')],
      createdAt: now,
    });

    expect(book.status).toBe('PAUSED');
    expect(book.photos.map((item) => item.role)).toEqual(['COVER', 'PAGES']);
  });
});
