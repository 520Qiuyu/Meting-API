import type { CSSProperties } from 'react';
import { avatarColors } from '../../lib/misc';

export function Avatar({ name }: { name: string }) {
  const [a, b] = avatarColors(name);
  const style = { '--avatar-a': a, '--avatar-b': b } as CSSProperties;
  return (
    <span className="avatar" style={style}>
      {String(name || '?').slice(0, 1).toUpperCase()}
    </span>
  );
}
