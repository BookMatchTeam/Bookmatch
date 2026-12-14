import sharp from 'sharp';
import { InvalidPhotoException } from '../../application/exceptions/invalid-photo.exception.js';
import { SharpPhotoProcessor } from './sharp-photo-processor.js';

function image(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  });
}

const processor = new SharpPhotoProcessor();

/**
 * Os formatos, o quadro de imagens animadas e os limites de leitura são
 * testados em `src/image/webp-image.spec.ts`.
 */
describe('SharpPhotoProcessor', () => {
  it('gira pelo EXIF, reduz para 1600 px, converte para WebP e remove os metadados (CA-16)', async () => {
    const jpeg = await image(4000, 3000)
      .withMetadata({ orientation: 6 })
      .withExif({
        IFD0: { Make: 'Celular', Model: 'Modelo X' },
        IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '23/1 33/1 0/1' },
      })
      .withXmp(
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>',
      )
      .jpeg()
      .toBuffer();
    const input = await sharp(jpeg).metadata();
    expect(input.exif).toBeDefined();
    expect(input.xmp).toBeDefined();

    const photo = await processor.process(jpeg);
    const output = await sharp(photo.content).metadata();

    expect(output.format).toBe('webp');
    expect([photo.width, photo.height]).toEqual([1200, 1600]);
    expect([output.width, output.height]).toEqual([1200, 1600]);
    expect(output.exif).toBeUndefined();
    expect(output.xmp).toBeUndefined();
    expect(output.icc).toBeUndefined();
    expect(output.orientation).toBeUndefined();
  });

  it('não amplia uma foto menor que 1600 px (CA-17)', async () => {
    const jpeg = await image(800, 600).jpeg().toBuffer();

    const photo = await processor.process(jpeg);

    expect([photo.width, photo.height]).toEqual([800, 600]);
  });

  it('identifica o formato pelo conteúdo, e não pelo nome (CA-13)', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj << >> endobj\n');

    await expect(processor.process(pdf)).rejects.toThrow(InvalidPhotoException);
  });
});
