import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NoSuchKey,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { Logger, type LoggerService, type OnModuleInit } from '@nestjs/common';

/**
 * Serviço técnico de armazenamento de arquivos num bucket compatível com S3
 * (Garage, ADR-006). Não conhece regras de negócio: cada domínio decide as
 * chaves e o conteúdo dos objetos.
 */
export class ObjectStorageService implements OnModuleInit {
  constructor(
    private readonly client: S3Client,
    private readonly bucket: string,
    private readonly logger: LoggerService = new Logger(
      ObjectStorageService.name,
    ),
  ) {}

  /** Confere o acesso ao bucket na subida. Uma falha só é registrada no log. */
  async onModuleInit(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.logger.log({
        event: 'storage_startup_check_succeeded',
        bucket: this.bucket,
      });
    } catch (error) {
      this.logger.error({
        event: 'storage_startup_check_failed',
        bucket: this.bucket,
        errorName: error instanceof Error ? error.name : 'unknown',
      });
    }
  }

  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  /** Devolve o conteúdo do objeto, ou `null` se ele não existe. */
  async get(key: string): Promise<Uint8Array | null> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );

      return (await response.Body?.transformToByteArray()) ?? null;
    } catch (error) {
      if (error instanceof NoSuchKey) {
        return null;
      }

      throw error;
    }
  }

  /** Apaga o objeto. Apagar um objeto que não existe não é erro no S3. */
  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}
