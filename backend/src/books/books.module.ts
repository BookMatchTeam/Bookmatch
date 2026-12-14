import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import type { Clock } from '../shared/application/clock.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { ObjectStorageService } from '../storage/object-storage.service.js';
import { StorageModule } from '../storage/storage.module.js';
import type { BookPhotoStorage } from './application/usecases/create-book/book-photo-storage.gateway.js';
import type { CreateBookGateway } from './application/usecases/create-book/create-book.gateway.js';
import { CreateBookUseCase } from './application/usecases/create-book/create-book.use-case.js';
import type { PhotoProcessor } from './application/usecases/create-book/photo-processor.gateway.js';
import type { BookPhotoReader } from './application/usecases/get-book-photo/book-photo-reader.gateway.js';
import type { GetBookPhotoGateway } from './application/usecases/get-book-photo/get-book-photo.gateway.js';
import { GetBookPhotoUseCase } from './application/usecases/get-book-photo/get-book-photo.use-case.js';
import type { ListBookFeedGateway } from './application/usecases/list-book-feed/list-book-feed.gateway.js';
import { ListBookFeedUseCase } from './application/usecases/list-book-feed/list-book-feed.use-case.js';
import type { ListMyBooksGateway } from './application/usecases/list-my-books/list-my-books.gateway.js';
import { ListMyBooksUseCase } from './application/usecases/list-my-books/list-my-books.use-case.js';
import {
  BOOK_PHOTO_STORAGE,
  CREATE_BOOK_GATEWAY,
  GET_BOOK_PHOTO_GATEWAY,
  LIST_BOOK_FEED_GATEWAY,
  LIST_MY_BOOKS_GATEWAY,
  PHOTO_PROCESSOR,
} from './infra/books.tokens.js';
import { CreateBookController } from './infra/http/create-book.controller.js';
import { GetBookPhotoController } from './infra/http/get-book-photo.controller.js';
import { ListBookFeedController } from './infra/http/list-book-feed.controller.js';
import { ListMyBooksController } from './infra/http/list-my-books.controller.js';
import { SharpPhotoProcessor } from './infra/image/sharp-photo-processor.js';
import { PrismaCreateBookGateway } from './infra/persistence/prisma/prisma-create-book.gateway.js';
import { PrismaGetBookPhotoGateway } from './infra/persistence/prisma/prisma-get-book-photo.gateway.js';
import { PrismaListBookFeedGateway } from './infra/persistence/prisma/prisma-list-book-feed.gateway.js';
import { PrismaListMyBooksGateway } from './infra/persistence/prisma/prisma-list-my-books.gateway.js';
import { GarageBookPhotoStorage } from './infra/storage/garage-book-photo-storage.js';

/** Livros da estante e o feed da cidade (ADR-010). */
@Module({
  imports: [AuthModule, StorageModule],
  controllers: [
    CreateBookController,
    ListMyBooksController,
    ListBookFeedController,
    GetBookPhotoController,
  ],
  providers: [
    { provide: CREATE_BOOK_GATEWAY, useClass: PrismaCreateBookGateway },
    { provide: LIST_MY_BOOKS_GATEWAY, useClass: PrismaListMyBooksGateway },
    { provide: GET_BOOK_PHOTO_GATEWAY, useClass: PrismaGetBookPhotoGateway },
    { provide: LIST_BOOK_FEED_GATEWAY, useClass: PrismaListBookFeedGateway },
    { provide: PHOTO_PROCESSOR, useClass: SharpPhotoProcessor },
    {
      provide: BOOK_PHOTO_STORAGE,
      useFactory: (objects: ObjectStorageService) =>
        new GarageBookPhotoStorage(objects),
      inject: [ObjectStorageService],
    },
    {
      provide: CreateBookUseCase,
      useFactory: (
        gateway: CreateBookGateway,
        photoProcessor: PhotoProcessor,
        photoStorage: BookPhotoStorage,
        idGenerator: IdGenerator,
        clock: Clock,
      ) =>
        new CreateBookUseCase({
          gateway,
          photoProcessor,
          photoStorage,
          idGenerator,
          clock,
        }),
      inject: [
        CREATE_BOOK_GATEWAY,
        PHOTO_PROCESSOR,
        BOOK_PHOTO_STORAGE,
        ID_GENERATOR,
        CLOCK,
      ],
    },
    {
      provide: ListMyBooksUseCase,
      useFactory: (gateway: ListMyBooksGateway) =>
        new ListMyBooksUseCase({ gateway }),
      inject: [LIST_MY_BOOKS_GATEWAY],
    },
    {
      provide: ListBookFeedUseCase,
      useFactory: (gateway: ListBookFeedGateway) =>
        new ListBookFeedUseCase({ gateway }),
      inject: [LIST_BOOK_FEED_GATEWAY],
    },
    {
      provide: GetBookPhotoUseCase,
      useFactory: (
        gateway: GetBookPhotoGateway,
        photoReader: BookPhotoReader,
      ) => new GetBookPhotoUseCase({ gateway, photoReader }),
      inject: [GET_BOOK_PHOTO_GATEWAY, BOOK_PHOTO_STORAGE],
    },
  ],
})
export class BooksModule {}
