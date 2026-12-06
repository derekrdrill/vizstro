import { describe, expect, it } from 'vitest';
import bistroFormatter from './bistroFormatter.js';

const CHEF = String.fromCodePoint(0x1f468, 0x200d, 0x1f373);
const TESS = String.fromCodePoint(0x1f469, 0x200d, 0x1f373);
const DIFFANY = String.fromCodePoint(0x1f471, 0x200d, 0x2640, 0xfe0f);

describe('bistroFormatter', () => {
  describe('bistro mode', () => {
    it('prefixes start/end messages with the character emoji and full name', () => {
      expect(
        bistroFormatter.start({ bistroMode: true, character: 'chef', message: 'Prepping' }),
      ).toBe(`${CHEF} Chef Vizcenzo: Prepping`);
      expect(
        bistroFormatter.end({ bistroMode: true, character: 'diffany', message: 'Served' }),
      ).toBe(`${DIFFANY} Diffany the Expo: Served`);
    });

    it('frames errors as an issue the character hit', () => {
      expect(
        bistroFormatter.error({ bistroMode: true, character: 'tess', message: 'No index' }),
      ).toBe(`${TESS} Sous Tess encountered an issue: No index`);
    });

    it('falls back to the default emoji without a character', () => {
      expect(bistroFormatter.success({ bistroMode: true, message: 'Done' })).toBe('✔ Done');
      expect(bistroFormatter.start({ bistroMode: true, message: 'Go' })).toBe('👨‍🍳 Go');
    });

    it('leaves middle/info messages bare unless an emoji is provided', () => {
      expect(bistroFormatter.middle({ bistroMode: true, message: 'Working' })).toBe('Working');
      expect(bistroFormatter.info({ bistroMode: true, emoji: '📦', message: 'Cached' })).toBe(
        '📦 Cached',
      );
    });
  });

  describe('standard mode', () => {
    it('drops characters and default emoji', () => {
      expect(bistroFormatter.start({ bistroMode: false, character: 'chef', message: 'Go' })).toBe(
        'Go',
      );
      expect(bistroFormatter.middle({ bistroMode: false, message: 'Working' })).toBe('Working');
    });

    it('keeps explicit status emoji', () => {
      expect(bistroFormatter.error({ bistroMode: false, character: 'tess', message: 'Bad' })).toBe(
        '❌ Bad',
      );
      expect(bistroFormatter.success({ bistroMode: false, message: 'Ok' })).toBe('✔ Ok');
    });
  });
});
