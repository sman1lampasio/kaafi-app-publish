import { useState } from 'react';
import { ACCENT_STYLES, getIconComponent } from '../lib/icons';
import type { AccentColor } from '../types';

interface AppIconTileProps {
  icon: string;
  accentColor: AccentColor;
  imageUrl?: string;
  title: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9 rounded-lg', glyph: 'h-4 w-4', img: 'h-5 w-5' },
  md: { box: 'h-11 w-11 rounded-lg', glyph: 'h-5 w-5', img: 'h-6 w-6' },
  lg: { box: 'h-12 w-12 rounded-xl', glyph: 'h-6 w-6', img: 'h-7 w-7' },
};

export function AppIconTile({
  icon,
  accentColor,
  imageUrl,
  title,
  size = 'md',
}: AppIconTileProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = getIconComponent(icon);
  const accent = ACCENT_STYLES[accentColor] ?? ACCENT_STYLES.blue;
  const dims = SIZE_MAP[size];

  const showImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgFailed);

  return (
    <div
      className={`flex shrink-0 items-center justify-center border ${dims.box} ${
        showImage
          ? 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
          : accent.tile
      }`}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={`Ikon ${title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`${dims.img} object-contain rounded-sm`}
        />
      ) : (
        <Icon className={dims.glyph} strokeWidth={1.85} />
      )}
    </div>
  );
}
