import React, { useMemo } from 'react';
import { ITEM_SPRITES } from '../game/constants';

const iconUrlCache: Record<string, string> = {};

function getSpriteDataUrl(spriteKey: string): string {
  if (iconUrlCache[spriteKey]) return iconUrlCache[spriteKey];
  const sp = ITEM_SPRITES[spriteKey];
  if (!sp) return '';
  const scale = 4;
  const c = document.createElement('canvas');
  c.width = 8 * scale;
  c.height = 8 * scale;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  for (let r = 0; r < sp.mat.length; r++) {
    for (let col = 0; col < sp.mat[r].length; col++) {
      const ch = sp.mat[r][col];
      if (ch !== '.' && sp.pal[ch]) {
        ctx.fillStyle = sp.pal[ch];
        ctx.fillRect(col * scale, r * scale, scale, scale);
      }
    }
  }
  const url = c.toDataURL();
  iconUrlCache[spriteKey] = url;
  return url;
}

interface PixelIconProps {
  spriteKey: string;
  alt: string;
  className?: string;
}

export const PixelIcon: React.FC<PixelIconProps> = ({ spriteKey, alt, className = 'w-6 h-6' }) => {
  const src = useMemo(() => getSpriteDataUrl(spriteKey), [spriteKey]);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`${className} inline-block shrink-0`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
