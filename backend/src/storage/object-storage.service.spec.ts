import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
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

  it('apaga todos os arquivos de uma pasta, página por página', async () => {
    const pages: Record<string, unknown> = {
      start: {
        Contents: [{ Key: 'users/u1/a.webp' }, { Key: 'users/u1/b.webp' }],
        IsTruncated: true,
        NextContinuationToken: 'p2',
      },
      p2: { Contents: [{ Key: 'users/u1/c.webp' }], IsTruncated: false },
    };
    const { client, service } = setup(async (command) =>
      command instanceof ListObjectsV2Command
        ? pages[command.input.ContinuationToken ?? 'start']
        : {},
    );

    await service.deleteFolder('users/u1/');

    const commands = client.send.mock.calls.map(
      ([command]) => command as object,
    );
    expect(commands.map((command) => command.constructor)).toEqual([
      ListObjectsV2Command,
      DeleteObjectsCommand,
      ListObjectsV2Command,
      DeleteObjectsCommand,
    ]);
    expect((commands[0] as ListObjectsV2Command).input).toEqual({
      Bucket: 'bookmatch',
      Prefix: 'users/u1/',
    });
    expect((commands[1] as DeleteObjectsCommand).input).toEqual({
      Bucket: 'bookmatch',
      Delete: {
        Objects: [{ Key: 'users/u1/a.webp' }, { Key: 'users/u1/b.webp' }],
        Quiet: true,
      },
    });
    expect((commands[3] as DeleteObjectsCommand).input.Delete?.Objects).toEqual(
      [{ Key: 'users/u1/c.webp' }],
    );
  });

  it('não faz nada numa pasta vazia', async () => {
    const { client, service } = setup(async () => ({ IsTruncated: false }));

    await service.deleteFolder('books/b1/');

    expect(client.send).toHaveBeenCalledTimes(1);
  });

  it('falha quando algum arquivo da pasta não é apagado', async () => {
    const { service } = setup(async (command) =>
      command instanceof ListObjectsV2Command
        ? { Contents: [{ Key: 'books/b1/a.webp' }] }
        : { Errors: [{ Key: 'books/b1/a.webp', Code: 'InternalError' }] },
    );

    await expect(service.deleteFolder('books/b1/')).rejects.toThrow(
      'books/b1/',
    );
  });

  it.each(['', 'users', '/'])(
    'recusa o prefixo %j, que não é uma pasta de dono',
    async (prefix) => {
      const { client, service } = setup(async () => ({}));

      await expect(service.deleteFolder(prefix)).rejects.toThrow();
      expect(client.send).not.toHaveBeenCalled();
    },
  );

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
