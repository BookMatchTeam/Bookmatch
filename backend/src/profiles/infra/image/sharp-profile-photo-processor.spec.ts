import sharp from 'sharp';
import { InvalidProfilePhotoException } from '../../application/exceptions/invalid-profile-photo.exception.js';
import { SharpProfilePhotoProcessor } from './sharp-profile-photo-processor.js';

function image(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  });
}

const processor = new SharpProfilePhotoProcessor();

/**
 * Os formatos, o quadro de imagens animadas e os limites de leitura são
 * testados em `src/image/webp-image.spec.ts`.
 */
describe('SharpProfilePhotoProcessor', () => {
  it('gira, recorta num quadrado de 512 px, converte para WebP e remove os metadados (CA-02)', async () => {
    const jpeg = await image(1200, 800)
      .withMetadata({ orientation: 6 })
      .withExif({
        IFD0: { Make: 'Celular', Model: 'Modelo X' },
        IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '23/1 33/1 0/1' },
      })
      .jpeg()
      .toBuffer();

    const photo = await processor.process(jpeg);
    const output = await sharp(photo.content).metadata();

    expect(output.format).toBe('webp');
    expect([output.width, output.height]).toEqual([512, 512]);
    expect(output.exif).toBeUndefined();
    expect(output.orientation).toBeUndefined();
  });

  it('não amplia uma foto menor que 512 px (CA-03)', async () => {
    const jpeg = await image(300, 200).jpeg().toBuffer();

    const photo = await processor.process(jpeg);
    const output = await sharp(photo.content).metadata();

    expect([output.width, output.height]).toEqual([200, 200]);
  });

  it('recusa um arquivo que não é imagem (CA-04)', async () => {
    const text = new TextEncoder().encode('não sou uma foto');

    await expect(processor.process(text)).rejects.toThrow(
      InvalidProfilePhotoException,
    );
  });
});
