import { Module } from '@nestjs/common';

import type { Clock } from '../shared/application/clock.js';
import { PrismaProfileGateway } from './infra/persistence/prisma/prisma-profile.gateway.js';
import type { GetProfileGateway } from './application/usecases/get-profile/get-profile.gateway.js';
import { GetProfileUseCase } from './application/usecases/get-profile/get-profile.use-case.js';
import { GetProfileController } from './infra/http/get-profile.controller.js';
import type { UpdateProfileGateway } from './application/usecases/update-profile/update-profile.gateway.js';
import { UpdateProfileUseCase } from './application/usecases/update-profile/update-profile.use-case.js';
import { UpdateProfileController } from './infra/http/update-profile.controller.js';
import type { ListGenresGateway } from './application/usecases/list-genres/list-genres.gateway.js';
import { ListGenresUseCase } from './application/usecases/list-genres/list-genres.use-case.js';
import { ListGenresController } from './infra/http/list-genres.controller.js';
import type { MarkProfilePromptSeenGateway } from './application/usecases/mark-profile-prompt-seen/mark-profile-prompt-seen.gateway.js';
import { MarkProfilePromptSeenUseCase } from './application/usecases/mark-profile-prompt-seen/mark-profile-prompt-seen.use-case.js';
import { MarkProfilePromptSeenController } from './infra/http/mark-profile-prompt-seen.controller.js';
import { AuthModule } from '../auth/auth.module.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { ObjectStorageService } from '../storage/object-storage.service.js';
import { StorageModule } from '../storage/storage.module.js';
import type { ChangeProfilePhotoGateway } from './application/usecases/change-profile-photo/change-profile-photo.gateway.js';
import { ChangeProfilePhotoUseCase } from './application/usecases/change-profile-photo/change-profile-photo.use-case.js';
import type { ProfilePhotoProcessor } from './application/usecases/change-profile-photo/profile-photo-processor.gateway.js';
import type { ProfilePhotoStorage } from './application/usecases/change-profile-photo/profile-photo-storage.gateway.js';
import type { GetProfilePhotoGateway } from './application/usecases/get-profile-photo/get-profile-photo.gateway.js';
import { GetProfilePhotoUseCase } from './application/usecases/get-profile-photo/get-profile-photo.use-case.js';
import type { ProfilePhotoReader } from './application/usecases/get-profile-photo/profile-photo-reader.gateway.js';
import { ChangeProfilePhotoController } from './infra/http/change-profile-photo.controller.js';
import { GetProfilePhotoController } from './infra/http/get-profile-photo.controller.js';
import { SharpProfilePhotoProcessor } from './infra/image/sharp-profile-photo-processor.js';
import { PrismaProfilePhotoGateway } from './infra/persistence/prisma/prisma-profile-photo.gateway.js';
import {
  GET_PROFILE_GATEWAY,
  UPDATE_PROFILE_GATEWAY,
  LIST_GENRES_GATEWAY,
  MARK_PROFILE_PROMPT_SEEN_GATEWAY,
  CHANGE_PROFILE_PHOTO_GATEWAY,
  GET_PROFILE_PHOTO_GATEWAY,
  PROFILE_PHOTO_PROCESSOR,
  PROFILE_PHOTO_STORAGE,
} from './infra/profiles.tokens.js';
import { GarageProfilePhotoStorage } from './infra/storage/garage-profile-photo-storage.js';

/** Foto, Sobre mim, gêneros e convite de perfil (ADR-011). */
@Module({
  imports: [AuthModule, StorageModule],
  controllers: [
    ChangeProfilePhotoController,
    GetProfilePhotoController,
    GetProfileController,
    UpdateProfileController,
    ListGenresController,
    MarkProfilePromptSeenController,
  ],
  providers: [
    { provide: GET_PROFILE_GATEWAY, useClass: PrismaProfileGateway },
    {
      provide: GetProfileUseCase,
      useFactory: (gateway: GetProfileGateway) =>
        new GetProfileUseCase(gateway),
      inject: [GET_PROFILE_GATEWAY],
    },
    { provide: UPDATE_PROFILE_GATEWAY, useClass: PrismaProfileGateway },
    {
      provide: UpdateProfileUseCase,
      useFactory: (gateway: UpdateProfileGateway) =>
        new UpdateProfileUseCase(gateway),
      inject: [UPDATE_PROFILE_GATEWAY],
    },
    { provide: LIST_GENRES_GATEWAY, useClass: PrismaProfileGateway },
    {
      provide: ListGenresUseCase,
      useFactory: (gateway: ListGenresGateway) =>
        new ListGenresUseCase(gateway),
      inject: [LIST_GENRES_GATEWAY],
    },
    {
      provide: MARK_PROFILE_PROMPT_SEEN_GATEWAY,
      useClass: PrismaProfileGateway,
    },
    {
      provide: MarkProfilePromptSeenUseCase,
      useFactory: (gateway: MarkProfilePromptSeenGateway, clock: Clock) =>
        new MarkProfilePromptSeenUseCase(gateway, clock),
      inject: [MARK_PROFILE_PROMPT_SEEN_GATEWAY, CLOCK],
    },

    {
      provide: CHANGE_PROFILE_PHOTO_GATEWAY,
      useClass: PrismaProfilePhotoGateway,
    },
    { provide: GET_PROFILE_PHOTO_GATEWAY, useClass: PrismaProfilePhotoGateway },
    { provide: PROFILE_PHOTO_PROCESSOR, useClass: SharpProfilePhotoProcessor },
    {
      provide: PROFILE_PHOTO_STORAGE,
      useFactory: (objects: ObjectStorageService) =>
        new GarageProfilePhotoStorage(objects),
      inject: [ObjectStorageService],
    },
    {
      provide: ChangeProfilePhotoUseCase,
      useFactory: (
        gateway: ChangeProfilePhotoGateway,
        photoProcessor: ProfilePhotoProcessor,
        photoStorage: ProfilePhotoStorage,
        idGenerator: IdGenerator,
      ) =>
        new ChangeProfilePhotoUseCase({
          gateway,
          photoProcessor,
          photoStorage,
          idGenerator,
        }),
      inject: [
        CHANGE_PROFILE_PHOTO_GATEWAY,
        PROFILE_PHOTO_PROCESSOR,
        PROFILE_PHOTO_STORAGE,
        ID_GENERATOR,
      ],
    },
    {
      provide: GetProfilePhotoUseCase,
      useFactory: (
        gateway: GetProfilePhotoGateway,
        photoReader: ProfilePhotoReader,
      ) => new GetProfilePhotoUseCase({ gateway, photoReader }),
      inject: [GET_PROFILE_PHOTO_GATEWAY, PROFILE_PHOTO_STORAGE],
    },
  ],
})
export class ProfilesModule {}
