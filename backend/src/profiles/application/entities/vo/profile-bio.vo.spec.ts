import { describe, expect, it } from 'vitest';

import { ProfileBio } from './profile-bio.vo.js';

describe('ProfileBio', () => {
  it('normaliza espaços, preserva linhas e aceita 300 caracteres', () => {
    expect(ProfileBio.create('  primeira\nsegunda  ').value).toBe(
      'primeira\nsegunda',
    );
    expect(ProfileBio.create('  ' + 'a'.repeat(300) + '  ').value).toHaveLength(
      300,
    );
  });

  it('transforma texto vazio e null em null', () => {
    expect(ProfileBio.create('   ').value).toBeNull();
    expect(ProfileBio.create(null).value).toBeNull();
  });

  it('recusa mais de 300 caracteres', () => {
    expect(() => ProfileBio.create('a'.repeat(301))).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });

  it('aceita 300 emojis após remover espaços das pontas', () => {
    const bio = '📚'.repeat(300);
    expect(ProfileBio.create(`  ${bio}  `).value).toBe(bio);
  });

  it('recusa 301 caracteres Unicode', () => {
    expect(() => ProfileBio.create('📚'.repeat(301))).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });
});
