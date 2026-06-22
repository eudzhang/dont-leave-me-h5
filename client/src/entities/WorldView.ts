import Phaser from 'phaser';
import type { GameSnapshot, LevelData, PlayerId, PlayerState } from '../types';
import { SkinManager } from '../skins/SkinManager';
import type { PlayerAnimation } from '../skins/types';

type PlayerNode = Phaser.GameObjects.Sprite | Phaser.GameObjects.Rectangle;

export class WorldView {
  private nodes: Phaser.GameObjects.GameObject[] = [];
  private players = new Map<PlayerId, PlayerNode>();
  private doors = new Map<string, Phaser.GameObjects.Rectangle>();
  private buttons = new Map<string, Phaser.GameObjects.Rectangle>();
  private keys = new Map<string, Phaser.GameObjects.Arc>();

  constructor(
    private scene: Phaser.Scene,
    private skin: SkinManager,
  ) {}

  build(level: LevelData) {
    this.destroy();
    this.scene.cameras.main.setBackgroundColor(this.skin.color('background'));
    this.buildBackground();
    level.platforms.forEach((rect) => this.buildPlatform(rect));
    level.spikes.forEach((rect) => {
      const graphics = this.scene.add.graphics().fillStyle(this.skin.color('spike'));
      const count = Math.max(1, Math.floor(rect.w / 20));
      for (let index = 0; index < count; index++) {
        const x = rect.x + (index * rect.w) / count;
        graphics.fillTriangle(
          x,
          rect.y + rect.h,
          x + rect.w / count / 2,
          rect.y,
          x + rect.w / count,
          rect.y + rect.h,
        );
      }
      this.add(graphics);
    });
    this.add(
      this.scene.add
        .rectangle(
          level.exit.x + level.exit.w / 2,
          level.exit.y + level.exit.h / 2,
          level.exit.w,
          level.exit.h,
          this.skin.color('exit'),
          0.14,
        )
        .setStrokeStyle(5, this.skin.color('exit')),
    );
    level.doors.forEach((door) => {
      const node = this.skin.rect(this.scene, door.x, door.y, door.w, door.h, 'door');
      this.doors.set(door.id, node);
      this.add(node);
    });
    level.buttons.forEach((button) => {
      const node = this.skin.rect(this.scene, button.x, button.y, button.w, button.h, 'button');
      this.buttons.set(button.id, node);
      this.add(node);
    });
    level.keys.forEach((key) => {
      const node = this.scene.add.circle(
        key.x + key.w / 2,
        key.y + key.h / 2,
        key.w / 2,
        this.skin.color('key'),
      );
      this.keys.set(key.id, node);
      this.add(node);
    });
    for (const player of ['p1', 'p2'] as const) this.buildPlayer(player);
  }

  update(snapshot: GameSnapshot) {
    snapshot.players.forEach((player) => this.updatePlayer(player));
    snapshot.doors.forEach((door) => this.doors.get(door.id)?.setVisible(!door.open));
    snapshot.buttons.forEach((button) =>
      this.buttons
        .get(button.id)
        ?.setFillStyle(this.skin.color(button.pressed ? 'buttonPressed' : 'button')),
    );
    snapshot.keys.forEach((key) => this.keys.get(key.id)?.setVisible(!key.collected));
  }

  private buildBackground() {
    const key = this.skin.skin.assetKeys.background;
    if (key && this.scene.textures.exists(key)) {
      this.add(this.scene.add.image(480, 270, key).setDisplaySize(960, 540).setDepth(-10));
      this.add(this.scene.add.rectangle(480, 270, 960, 540, 0xffffff, 0.04).setDepth(-9));
    }
  }

  private buildPlatform(rect: { x: number; y: number; w: number; h: number }) {
    const key = this.skin.skin.assetKeys.platform;
    if (key && this.scene.textures.exists(key)) {
      const scale = Math.max(0.16, Math.min(0.34, rect.h / 150));
      this.add(
        this.scene.add
          .tileSprite(rect.x, rect.y, rect.w, rect.h, key)
          .setOrigin(0)
          .setTileScale(scale, scale),
      );
      return;
    }
    this.add(this.skin.rect(this.scene, rect.x, rect.y, rect.w, rect.h, 'platform'));
  }

  private buildPlayer(id: PlayerId) {
    const idleFrames = this.skin.skin.playerAnimations?.[id].idle;
    if (this.skin.skin.mode === 'sprites' && idleFrames?.length && this.scene.textures.exists(idleFrames[0])) {
      this.ensureAnimations(id);
      const sprite = this.scene.add
        .sprite(0, 0, idleFrames[0])
        .setOrigin(0.5, 1)
        .setScale(this.skin.skin.playerScale?.[id] ?? 0.14)
        .setDepth(10);
      sprite.play(this.animationKey(id, 'idle'));
      this.players.set(id, sprite);
      this.add(sprite);
      return;
    }
    const color = id === 'p1' ? 'player1' : 'player2';
    const rectangle = this.scene.add.rectangle(0, 0, 32, 44, this.skin.color(color));
    rectangle.setStrokeStyle(3, 0xffffff, 0.65).setDepth(10);
    this.players.set(id, rectangle);
    this.add(rectangle);
  }

  private ensureAnimations(id: PlayerId) {
    const animations = this.skin.skin.playerAnimations?.[id];
    if (!animations) return;
    for (const state of ['idle', 'run', 'jump'] as const) {
      const key = this.animationKey(id, state);
      if (this.scene.anims.exists(key)) continue;
      this.scene.anims.create({
        key,
        frames: animations[state].map((textureKey) => ({ key: textureKey })),
        frameRate: state === 'idle' ? 5 : 10,
        repeat: state === 'jump' ? 0 : -1,
      });
    }
  }

  private updatePlayer(player: PlayerState) {
    const node = this.players.get(player.id);
    if (!node) return;
    node.setAlpha(player.connected ? 1 : 0.35);
    if (node instanceof Phaser.GameObjects.Sprite) {
      node.setPosition(player.x + player.w / 2, player.y + player.h + 3);
      if (Math.abs(player.vx) > 4) node.setFlipX(player.vx < 0);
      const state: PlayerAnimation = !player.onGround || Math.abs(player.vy) > 30
        ? 'jump'
        : Math.abs(player.vx) > 4
          ? 'run'
          : 'idle';
      node.play(this.animationKey(player.id, state), true);
    } else {
      node.setPosition(player.x + player.w / 2, player.y + player.h / 2);
    }
  }

  private animationKey(id: PlayerId, state: PlayerAnimation) {
    return `${this.skin.skin.name}-${id}-${state}`;
  }

  private add<T extends Phaser.GameObjects.GameObject>(node: T) {
    this.nodes.push(node);
    return node;
  }

  destroy() {
    this.nodes.forEach((node) => node.destroy());
    this.nodes = [];
    this.players.clear();
    this.doors.clear();
    this.buttons.clear();
    this.keys.clear();
  }
}
