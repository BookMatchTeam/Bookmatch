import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NoSuchKey,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import type { LoggerService } from '@nestjs/common';
import type { AppConfig } from '../config/app-config.js';
import { ObjectStorageService } from './object-storage.service.js';
import { createS3Client } from './storage.module.js';

function createLogger() {
  return {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  } satisfies LoggerService;
}

function setup(send: (command: unknown) => Promise<unknown>) {
  const client = { send: vi.fn(send) };
  const logger = createLogger();
  const service = new ObjectStorageService(
    client as unknown as S3Client,
    'bookmatch',
    logger,
  );

  return { client, logger, service };
}

describe('ObjectStorageService', () => {
  it('guarda o objeto no bucket com o tipo de conteúdo', async () => {
    const { client, service } = setup(async () => ({}));

    await service.put('pasta/a.webp', new Uint8Array([1, 2]), 'image/webp');

    const command = client.send.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'bookmatch',
      Key: 'pasta/a.webp',
      Body: new Uint8Array([1, 2]),
      ContentType: 'image/webp',
    });
  });

  it('lê o conteúdo do objeto', async () => {
    const { client, service } = setup(async () => ({
      Body: { transformToByteArray: async () => new Uint8Array([7, 8]) },
    }));

    await expect(service.get('pasta/a.webp')).resolves.toEqual(
      new Uint8Array([7, 8]),
    );
    expect(client.send.mock.calls[0][0]).toBeInstanceOf(GetObjectCommand);
  });

  it('devolve null quando o objeto não existe', async () => {
    const { service } = setup(async () => {
      throw new NoSuchKey({ message: 'NoSuchKey', $metadata: {} });
    });

    await expect(service.get('ausente')).resolves.toBeNull();
  });

  it('repassa outras falhas de leitura', async () => {
    const { service } = setup(async () => {
      throw new Error('conexão recusada');
    });

    await expect(service.get('pasta/a.webp')).rejects.toThrow(
      'conexão recusada',
    );
  });

  it('apaga o objeto', async () => {
    const { client, service } = setup(async () => ({}));

    await service.delete('pasta/a.webp');

    const command = client.send.mock.calls[0][0] as DeleteObjectCommand;
    expect(command).toBeInstanceOf(DeleteObjectCommand);
    expect(command.input).toEqual({ Bucket: 'bookmatch', Key: 'pasta/a.webp' });
  });

  it('confere o bucket na subida e registra o sucesso', async () => {
    const { client, logger, service } = setup(async () => ({}));

    await service.onModuleInit();

    expect(client.send.mock.calls[0][0]).toBeInstanceOf(HeadBucketCommand);
    expect(logger.log).toHaveBeenCalledWith({
      event: 'storage_startup_check_succeeded',
      bucket: 'bookmatch',
    });
  });

  it('registra a falha da conferência na subida sem derrubar a API', async () => {
    const { logger, service } = setup(async () => {
      throw Object.assign(new Error('fora do ar'), { name: 'TimeoutError' });
    });

    await expect(service.onModuleInit()).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith({
      event: 'storage_startup_check_failed',
      bucket: 'bookmatch',
      errorName: 'TimeoutError',
    });
  });
});

describe('createS3Client', () => {
  it('usa o endpoint, a região e endereços por caminho, como o Garage exige', async () => {
    const config: AppConfig['storage'] = {
      endpoint: 'http://garage:3900',
      region: 'garage',
      bucket: 'bookmatch',
      accessKeyId: `GK${'0'.repeat(24)}`,
      secretAccessKey: 'f'.repeat(64),
    };

    const client = createS3Client(config);

    expect(client.config.forcePathStyle).toBe(true);
    expect(await client.config.region()).toBe('garage');
    expect(await client.config.credentials()).toMatchObject({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    });
    const endpoint = await client.config.endpoint?.();
    expect(endpoint?.hostname).toBe('garage');
    expect(endpoint?.port).toBe(3900);
  });
});
