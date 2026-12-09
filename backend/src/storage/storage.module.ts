import { S3Client } from '@aws-sdk/client-s3';
import { Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { ObjectStorageService } from './object-storage.service.js';

export function createS3Client(config: AppConfig['storage']): S3Client {
  return new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // O Garage só atende endereços por caminho (http://garage:3900/<bucket>).
    forcePathStyle: true,
    maxAttempts: 3,
    // Sem limite, um Garage travado seguraria a requisição indefinidamente.
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 15_000 },
  });
}

@Module({
  providers: [
    {
      provide: ObjectStorageService,
      useFactory: (config: AppConfig) =>
        new ObjectStorageService(
          createS3Client(config.storage),
          config.storage.bucket,
        ),
      inject: [APP_CONFIG],
    },
  ],
  exports: [ObjectStorageService],
})
export class StorageModule {}
