import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { ID_GENERATOR } from '../shared/infra/shared.module.js';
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
  CHANGE_PROFILE_PHOTO_GATEWAY,
  GET_PROFILE_PHOTO_GATEWAY,
  PROFILE_PHOTO_PROCESSOR,
  PROFILE_PHOTO_STORAGE,
} from './infra/profiles.tokens.js';
import { GarageProfilePhotoStorage } from './infra/storage/garage-profile-photo-storage.js';

/** Perfil do usuário: por enquanto, a foto de perfil (ADR-011). */
@Module({
  imports: [AuthModule, StorageModule],
  controllers: [ChangeProfilePhotoController, GetProfilePhotoController],
  providers: [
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
