import type { PlayerAnimation, Skin } from '../types';
import type { PlayerId } from '../../types';

const animations = (player: PlayerId) => {
  const result = {} as Record<PlayerAnimation, string[]>;
  for (const animation of ['idle', 'run', 'jump'] as const) {
    result[animation] = Array.from(
      { length: 6 },
      (_, index) => `cute-${player}-${animation}-${index + 1}`,
    );
  }
  return result;
};

const playerAnimations = {
  p1: animations('p1'),
  p2: animations('p2'),
};

const assets: Record<string, string> = {
  'cute-background': '/assets/cute/world/background.png',
  'cute-platform': '/assets/cute/world/platform.png',
};

for (const player of ['p1', 'p2'] as const) {
  for (const animation of ['idle', 'run', 'jump'] as const) {
    playerAnimations[player][animation].forEach((key, index) => {
      assets[key] = `/assets/cute/${player}/${animation}/${index + 1}.png`;
    });
  }
}

export const cuteSkin: Skin = {
  name: 'cute',
  mode: 'sprites',
  colors: {
    background: 0x87d9ff,
    player1: 0x4da3ff,
    player2: 0xff9f43,
    platform: 0x8d744e,
    button: 0xffd93d,
    buttonPressed: 0x8ce99a,
    door: 0xf7f1dc,
    spike: 0xff4d6d,
    key: 0xffd93d,
    exit: 0x55ef8b,
  },
  assetKeys: {
    background: 'cute-background',
    platform: 'cute-platform',
  },
  assets,
  playerAnimations,
  playerScale: { p1: 0.145, p2: 0.14 },
  fallbackToGraphics: true,
};
