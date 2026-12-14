import sharp from 'sharp';
import { InvalidPhotoException } from '../../application/exceptions/invalid-photo.exception.js';
import { SharpPhotoProcessor } from './sharp-photo-processor.js';

function image(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  });
}

const processor = new SharpPhotoProcessor();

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

  it('aceita PNG e WebP e grava em WebP (CA-15)', async () => {
    const png = await image(300, 200).png().toBuffer();
    const webp = await image(200, 300).webp().toBuffer();

    for (const content of [png, webp]) {
      const photo = await processor.process(content);
      expect((await sharp(photo.content).metadata()).format).toBe('webp');
    }
  });

  it('fica com o primeiro quadro de uma imagem animada (RN-09)', async () => {
    const frames = await Promise.all(
      ['#ff0000', '#0000ff'].map((color) =>
        sharp({
          create: { width: 100, height: 100, channels: 3, background: color },
        })
          .png()
          .toBuffer(),
      ),
    );
    const animated = await sharp(frames, { join: { animated: true } })
      .webp()
      .toBuffer();
    expect((await sharp(animated).metadata()).pages).toBe(2);

    const photo = await processor.process(animated);
    const output = await sharp(photo.content).metadata();

    expect(output.pages ?? 1).toBe(1);
    expect([photo.width, photo.height]).toEqual([100, 100]);
  });

  it('identifica o formato pelo conteúdo, e não pelo nome (CA-13)', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj << >> endobj\n');

    await expect(processor.process(pdf)).rejects.toThrow(InvalidPhotoException);
  });

  it.each(['gif', 'tiff'] as const)('recusa %s (RN-08)', async (format) => {
    const content = await image(50, 50).toFormat(format).toBuffer();

    await expect(processor.process(content)).rejects.toThrow(
      InvalidPhotoException,
    );
  });

  it('recusa um JPEG truncado (CA-14)', async () => {
    const jpeg = await image(800, 600).jpeg().toBuffer();

    await expect(
      processor.process(jpeg.subarray(0, Math.floor(jpeg.length / 2))),
    ).rejects.toThrow(InvalidPhotoException);
  });

  it('recusa uma imagem com mais de 40 megapixels (CA-14)', async () => {
    const png = await image(8000, 6000).png({ compressionLevel: 1 }).toBuffer();

    await expect(processor.process(png)).rejects.toThrow(InvalidPhotoException);
  });
});
