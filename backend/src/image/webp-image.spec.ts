import sharp from 'sharp';
import { convertToWebp, UnreadableImageError } from './webp-image.js';

function image(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  });
}

async function jpegWithMetadata(width: number, height: number) {
  return image(width, height)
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
}

describe('convertToWebp', () => {
  it('gira pelo EXIF, reduz sem cortar, converte para WebP e remove os metadados', async () => {
    const jpeg = await jpegWithMetadata(4000, 3000);
    const input = await sharp(jpeg).metadata();
    expect(input.exif).toBeDefined();
    expect(input.xmp).toBeDefined();

    const photo = await convertToWebp(jpeg, { maxSide: 1600 });
    const output = await sharp(photo.content).metadata();

    expect(output.format).toBe('webp');
    expect([photo.width, photo.height]).toEqual([1200, 1600]);
    expect([output.width, output.height]).toEqual([1200, 1600]);
    expect(output.exif).toBeUndefined();
    expect(output.xmp).toBeUndefined();
    expect(output.icc).toBeUndefined();
    expect(output.orientation).toBeUndefined();
  });

  it('não amplia uma imagem menor que o lado máximo', async () => {
    const jpeg = await image(800, 600).jpeg().toBuffer();

    const photo = await convertToWebp(jpeg, { maxSide: 1600 });

    expect([photo.width, photo.height]).toEqual([800, 600]);
  });

  it('recorta o centro num quadrado e reduz, girando pelo EXIF antes', async () => {
    // 1200 × 800 com orientação 6 fica em pé: 800 × 1200.
    const left = await image(1200, 400).jpeg().toBuffer();
    const jpeg = await sharp(left)
      .extend({ bottom: 400, background: '#ffffff' })
      .withMetadata({ orientation: 6 })
      .withExif({ IFD3: { GPSLatitudeRef: 'S' } })
      .jpeg()
      .toBuffer();

    const photo = await convertToWebp(jpeg, { maxSide: 512, square: true });
    const output = await sharp(photo.content).metadata();

    expect([photo.width, photo.height]).toEqual([512, 512]);
    expect([output.width, output.height]).toEqual([512, 512]);
    expect(output.exif).toBeUndefined();
    expect(output.orientation).toBeUndefined();
  });

  it('recorta no quadrado do menor lado, sem ampliar', async () => {
    const jpeg = await image(300, 200).jpeg().toBuffer();

    const photo = await convertToWebp(jpeg, { maxSide: 512, square: true });

    expect([photo.width, photo.height]).toEqual([200, 200]);
  });

  it('aceita PNG e WebP e grava em WebP', async () => {
    const png = await image(300, 200).png().toBuffer();
    const webp = await image(200, 300).webp().toBuffer();

    for (const content of [png, webp]) {
      const photo = await convertToWebp(content, { maxSide: 1600 });
      expect((await sharp(photo.content).metadata()).format).toBe('webp');
    }
  });

  it('fica com o primeiro quadro de uma imagem animada', async () => {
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

    const photo = await convertToWebp(animated, { maxSide: 1600 });
    const output = await sharp(photo.content).metadata();

    expect(output.pages ?? 1).toBe(1);
    expect([photo.width, photo.height]).toEqual([100, 100]);
  });

  it('identifica o formato pelo conteúdo, e não pelo nome', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj << >> endobj\n');

    await expect(convertToWebp(pdf, { maxSide: 1600 })).rejects.toThrow(
      UnreadableImageError,
    );
  });

  it.each(['gif', 'tiff'] as const)('recusa %s', async (format) => {
    const content = await image(50, 50).toFormat(format).toBuffer();

    await expect(convertToWebp(content, { maxSide: 1600 })).rejects.toThrow(
      UnreadableImageError,
    );
  });

  it('recusa um JPEG truncado', async () => {
    const jpeg = await image(800, 600).jpeg().toBuffer();

    await expect(
      convertToWebp(jpeg.subarray(0, Math.floor(jpeg.length / 2)), {
        maxSide: 1600,
      }),
    ).rejects.toThrow(UnreadableImageError);
  });

  it('recusa uma imagem com mais de 40 megapixels', async () => {
    const png = await image(8000, 6000).png({ compressionLevel: 1 }).toBuffer();

    await expect(convertToWebp(png, { maxSide: 1600 })).rejects.toThrow(
      UnreadableImageError,
    );
  });
});
