import Phaser from 'phaser';
import { outfitById } from '../content/outfits';
import { MOBS, PLAINS_WAVES, type MobType } from '../content/mobs';
import {
  BLOCKS_PER_CORRECT,
  CAVE_BLOCKS,
  CAVE_EMERALDS,
  CAVE_SPECIAL_COUNT,
  GINGER_CHARGE,
  XP_PER_BOSS,
  XP_PER_CORRECT,
  addXp,
} from '../content/progression';
import { logAttempt } from '../save/schema';
import { SKILL_PACKS } from '../skills';
import type { HintVisual, Problem, SkillPack } from '../skills/types';
import { selectedPackId } from '../state';
import { game, persist, swordDamage, tntCharge } from '../state';
import { HERO_SCALE, heroTextureKey } from '../ui/textures';
import { H, RENDER_SCALE, W, button, floatText, ground, panel, scenery, shadow, sky, text, vignette } from '../ui/widgets';

const GROUND_Y = 380;
const HERO_X = 220;
const FRONT_X = 560;
const MAX_INPUT = 4;
/** A missed fact comes back after this many other problems. */
const RETRY_AFTER = 2;

interface Mob {
  type: MobType;
  hp: number;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Rectangle;
  barBg: Phaser.GameObjects.Rectangle;
}

type Phase = 'walking' | 'asking' | 'busy' | 'hint' | 'done';

export class RunScene extends Phaser.Scene {
  private pack: SkillPack<any> = SKILL_PACKS[selectedPackId()];
  private phase: Phase = 'walking';
  private wave = 0;
  private mobs: Mob[] = [];
  private hero!: Phaser.GameObjects.Image;
  private heroShadow!: Phaser.GameObjects.Image;
  private sword!: Phaser.GameObjects.Image;
  private hearts = 0;
  private heartIcons: Phaser.GameObjects.Image[] = [];
  private tnt = 0;
  /** GINGER ATTACK has its own meter, charged only by critical (fast) hits. */
  private ginger = 0;
  private specialsUsed = 0;
  private streak = 0;
  private bestStreak = 0;
  private input_ = '';
  private problem: Problem | null = null;
  private lastKey?: string;
  private retry: { problem: Problem; due: number }[] = [];
  private asked = 0;
  private askedAt = 0;
  private loot = { emeralds: 0, blocks: 0, xp: 0, correct: 0, wrong: 0 };

  private sign!: Phaser.GameObjects.Container;
  private signText!: Phaser.GameObjects.Text;
  private speedBar!: Phaser.GameObjects.Rectangle;
  private speedTween: Phaser.Tweens.Tween | null = null;
  private answerText!: Phaser.GameObjects.Text;
  private tntCells: Phaser.GameObjects.Rectangle[] = [];
  private gingerCells: Phaser.GameObjects.Rectangle[] = [];
  private tntButton!: Phaser.GameObjects.Container;
  private gingerButton!: Phaser.GameObjects.Container;
  private waveText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private overlay: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Run');
  }

  create(data: { packId?: string } = {}): void {
    const s = game();
    this.pack = SKILL_PACKS[data.packId ?? selectedPackId()] ?? SKILL_PACKS[selectedPackId()];
    this.phase = 'walking';
    this.wave = 0;
    this.mobs = [];
    this.hearts = s.hero.maxHearts;
    this.heartIcons = [];
    this.tnt = 0;
    this.ginger = 0;
    this.specialsUsed = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.input_ = '';
    this.problem = null;
    this.lastKey = undefined;
    this.retry = [];
    this.asked = 0;
    this.loot = { emeralds: 0, blocks: 0, xp: 0, correct: 0, wrong: 0 };
    this.tntCells = [];
    this.gingerCells = [];
    this.overlay = null;

    sky(this, 0x7ec8f0, 0xd8f0ff);
    scenery(this, GROUND_Y, [50, 900]);
    ground(this, GROUND_Y);
    this.heroShadow = shadow(this, HERO_X, GROUND_Y, 1);

    this.hero = this.add.image(HERO_X, GROUND_Y, heroTextureKey(s.hero.outfit)).setOrigin(0.5, 1).setScale(HERO_SCALE).setDepth(10);
    this.sword = this.add.image(HERO_X + 13, GROUND_Y - 27, 'sword').setOrigin(0.15, 0.85).setScale(0.8).setDepth(11);
    const tint = outfitById(s.hero.outfit).swordTint;
    if (tint !== undefined) this.sword.setTint(tint);

    vignette(this);
    this.buildHud();
    this.buildAnswerArea();
    this.buildSign();

    this.sparks = this.add.particles(0, 0, 'px', {
      emitting: false,
      speed: { min: 150, max: 480 },
      angle: { min: 200, max: 340 },
      gravityY: 700,
      lifespan: 900,
      scale: { start: 1.4, end: 0.2 },
      tint: [0xff4500, 0xffa500, 0xffff66, 0x555555],
    }).setDepth(50);

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.startWave();
  }

  update(): void {
    this.sword.x = this.hero.x + 13;
    this.heroShadow.x = this.hero.x;
    for (const m of this.mobs) {
      m.shadow.setPosition(m.sprite.x, GROUND_Y - 2).setAlpha(m.sprite.alpha);
    }
  }

  // ---------- layout ----------

  private buildHud(): void {
    this.add.rectangle(W / 2, 24, W, 48, 0x000000, 0.5).setDepth(90);
    for (let i = 0; i < this.hearts; i++) {
      this.heartIcons.push(this.add.image(28 + i * 34, 24, 'heart').setScale(0.6).setDepth(91));
    }
    this.waveText = text(this, W / 2, 24, '', 20, '#ffe066').setDepth(91);
    this.streakText = text(this, W / 2, 62, '', 18, '#ffa500').setDepth(91);

    const charge = tntCharge();
    this.add.image(W - 30 - charge * 26, 24, 'tnt').setScale(0.55).setDepth(91);
    for (let i = 0; i < charge; i++) {
      this.tntCells.push(this.add.rectangle(W - 28 - (charge - 1 - i) * 26, 24, 20, 20, 0x333333).setStrokeStyle(2, 0x000000).setDepth(91));
    }
    // Ginger meter sits on its own strip under the top bar.
    this.add.rectangle(W - 4 - (GINGER_CHARGE + 1) * 13, 66, (GINGER_CHARGE + 1) * 26 + 8, 32, 0x000000, 0.5).setDepth(90);
    this.add.image(W - 30 - GINGER_CHARGE * 26, 66, 'ginger').setScale(0.3).setDepth(91);
    for (let i = 0; i < GINGER_CHARGE; i++) {
      this.gingerCells.push(this.add.rectangle(W - 28 - (GINGER_CHARGE - 1 - i) * 26, 66, 20, 20, 0x333333).setStrokeStyle(2, 0x000000).setDepth(91));
    }
    text(this, W - 16 - (GINGER_CHARGE + 1) * 26, 66, 'fast answers', 11, '#ffcc88').setOrigin(1, 0.5).setDepth(91);
    this.tntButton = button(this, W - 100, 116, 'TNT! (press T)', () => this.throwTnt(), { width: 180, height: 44, color: 0xd23a2a, size: 16 });
    this.tntButton.setDepth(91).setVisible(false);
    this.gingerButton = button(this, W - 100, 168, 'GINGER! (press G)', () => this.gingerAttack(), { width: 180, height: 44, color: 0xe67e22, size: 15 });
    this.gingerButton.setDepth(91).setVisible(false);
    this.tweens.add({ targets: [this.tntButton, this.gingerButton], scale: 1.08, yoyo: true, repeat: -1, duration: 350 });
  }

  private buildAnswerArea(): void {
    panel(this, 330, 470, 400, 90).setDepth(80);
    text(this, 330, 440, 'Type the answer, press Enter', 14, '#cccccc').setDepth(81);
    this.add.rectangle(330, 482, 200, 50, 0x000000).setStrokeStyle(3, 0x7cfc00).setDepth(81);
    this.answerText = text(this, 330, 482, '', 34).setDepth(82);

    // Clickable number pad for mouse players.
    const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '⌫', '✓'];
    keys.forEach((k, i) => {
      const x = 640 + (i % 6) * 52;
      const y = 448 + Math.floor(i / 6) * 50;
      const color = k === '✓' ? 0x2e9e3e : k === '⌫' ? 0x8a6436 : 0x3d5a80;
      button(this, x, y, k, () => this.press(k === '⌫' ? 'Backspace' : k === '✓' ? 'Enter' : k), { width: 46, height: 40, color, size: 20 }).setDepth(81);
    });
  }

  private buildSign(): void {
    const board = this.add.rectangle(0, 0, 220, 70, 0xb5884f).setStrokeStyle(4, 0x4a2e1a);
    const post = this.add.rectangle(0, 50, 10, 30, 0x6b4a2a);
    this.signText = text(this, 0, -6, '', 34, '#ffffff');
    const barBg = this.add.rectangle(0, 24, 180, 8, 0x4a2e1a);
    this.speedBar = this.add.rectangle(-90, 24, 180, 8, 0x7cfc00).setOrigin(0, 0.5);
    this.sign = this.add.container(FRONT_X, GROUND_Y - 190, [post, board, this.signText, barBg, this.speedBar]).setDepth(40).setVisible(false);
  }

  // ---------- waves ----------

  private startWave(): void {
    const ids = PLAINS_WAVES[this.wave];
    const boss = this.wave === PLAINS_WAVES.length - 1;
    this.waveText.setText(boss ? 'BOSS!' : `Wave ${this.wave + 1} of ${PLAINS_WAVES.length - 1}`);
    floatText(this, W / 2, 160, boss ? 'A Giant Zombie appears!' : `Wave ${this.wave + 1}`, boss ? '#ff6060' : '#ffffff', 34);

    this.mobs = ids.map((id, i) => {
      const type = MOBS[id];
      const sprite = this.add.image(W + 60 + i * 90, GROUND_Y, id === 'giant' ? 'zombie' : id).setOrigin(0.5, 1).setScale(type.scale * HERO_SCALE).setDepth(20);
      if (id === 'giant') sprite.setTint(0x9fd08a);
      const barBg = this.add.rectangle(0, 0, 60, 8, 0x000000).setDepth(21);
      const bar = this.add.rectangle(0, 0, 58, 6, 0xe03030).setOrigin(0, 0.5).setDepth(22);
      return { type, hp: type.hp, sprite, shadow: shadow(this, sprite.x, GROUND_Y, type.scale), bar, barBg };
    });
    this.phase = 'walking';
    this.lineUp(() => this.ask());
  }

  /** Walk mobs to their spots: the front one at FRONT_X, the rest queued behind. */
  private lineUp(done: () => void): void {
    if (this.mobs.length === 0) return done();
    this.mobs.forEach((m, i) => {
      const x = FRONT_X + i * 95;
      this.tweens.add({
        targets: m.sprite,
        x,
        duration: 900,
        ease: 'Sine.easeOut',
        onUpdate: () => this.placeBar(m),
        onComplete: i === 0 ? done : undefined,
      });
      // Little walk bob.
      this.tweens.add({ targets: m.sprite, angle: { from: -4, to: 4 }, yoyo: true, repeat: 2, duration: 150 });
    });
  }

  private placeBar(m: Mob): void {
    const y = m.sprite.y - m.sprite.displayHeight - 12;
    m.barBg.setPosition(m.sprite.x, y);
    m.bar.setPosition(m.sprite.x - 29, y);
    m.bar.width = Math.max(0, (58 * m.hp) / m.type.hp);
  }

  // ---------- problems ----------

  private ask(): void {
    this.asked += 1;
    const state = game().skills[this.pack.id];
    const due = this.retry.findIndex((r) => r.due <= this.asked && r.problem.key !== this.lastKey);
    let p: Problem;
    if (due >= 0) {
      const orig = this.retry[due].problem;
      p = this.pack.retry ? this.pack.retry(orig) : orig;
      this.retry.splice(due, 1);
    } else {
      p = this.pack.nextProblem(state, Math.random, this.lastKey);
    }
    this.problem = p;
    this.lastKey = p.key;
    this.input_ = '';
    this.answerText.setText('');
    this.signText.setText(p.prompt);

    const front = this.mobs[0];
    this.sign.setPosition(front.sprite.x, GROUND_Y - front.sprite.displayHeight - 70).setVisible(true).setScale(0.6);
    this.tweens.add({ targets: this.sign, scale: 1, duration: 180, ease: 'Back.easeOut' });

    this.speedTween?.stop();
    this.speedBar.width = 180;
    this.speedBar.setFillStyle(0x7cfc00);
    this.speedTween = this.tweens.add({
      targets: this.speedBar,
      width: 0,
      duration: this.pack.fastMs,
      onComplete: () => this.speedBar.setFillStyle(0x777777),
    });
    this.askedAt = this.time.now;
    this.phase = 'asking';
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === 't' || e.key === 'T') return this.throwTnt();
    if (e.key === 'g' || e.key === 'G') return this.gingerAttack();
    this.press(e.key);
  }

  private press(key: string): void {
    if (this.phase === 'hint' && (key === 'Enter' || key === ' ')) return this.closeOverlay();
    if (this.phase !== 'asking') return;
    if (key === 'Enter') return this.submit();
    if (key === 'Backspace') this.input_ = this.input_.slice(0, -1);
    else if (/^[0-9]$/.test(key) && this.input_.length < MAX_INPUT) this.input_ += key;
    this.answerText.setText(this.input_);
  }

  private submit(): void {
    if (!this.problem || this.input_ === '') return;
    const s = game();
    const p = this.problem;
    const ms = Math.round(this.time.now - this.askedAt);
    const correct = this.pack.check(p, this.input_);
    s.skills[this.pack.id] = this.pack.update(s.skills[this.pack.id], { problem: p, given: this.input_, correct, ms });
    logAttempt(s, { t: new Date().toISOString(), pack: this.pack.id, q: p.key, a: this.input_, ok: correct, ms });
    this.speedTween?.stop();
    this.phase = 'busy';
    if (correct) this.hit(ms <= this.pack.fastMs);
    else this.miss(p);
  }

  // ---------- combat ----------

  private hit(fast: boolean): void {
    this.loot.correct += 1;
    this.loot.xp += XP_PER_CORRECT;
    this.loot.blocks += BLOCKS_PER_CORRECT;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.streakText.setText(this.streak >= 3 ? `${this.streak} in a row!` : '');
    this.tnt = Math.min(tntCharge(), this.tnt + 1);
    if (fast) this.ginger = Math.min(GINGER_CHARGE, this.ginger + 1);
    this.refreshTnt();

    const m = this.mobs[0];
    const dmg = swordDamage() + (fast ? 1 : 0);
    this.sign.setVisible(false);
    // Wind up the sword and lean in, then slash down as the hero reaches the mob.
    this.tweens.add({ targets: this.sword, angle: -75, duration: 140, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: this.hero, angle: 6, duration: 140, yoyo: true });
    this.tweens.add({
      targets: this.hero,
      x: m.sprite.x - 70 * m.type.scale,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeIn',
      onYoyo: () => {
        this.tweens.add({ targets: this.sword, angle: 70, duration: 90, ease: 'Cubic.easeIn', yoyo: true, hold: 40, onComplete: () => this.sword.setAngle(0) });
        m.hp -= dmg;
        m.sprite.setTint(fast ? 0xffee66 : 0xff4040);
        this.time.delayedCall(120, () => (m.type.id === 'giant' ? m.sprite.setTint(0x9fd08a) : m.sprite.clearTint()));
        // Flinch: knocked back, squashed, and tilted away, then springs back.
        const push = fast ? 56 : 26;
        this.tweens.add({ targets: m.sprite, x: m.sprite.x + push, duration: 110, yoyo: true, ease: 'Quad.easeOut', onUpdate: () => this.placeBar(m) });
        this.tweens.add({ targets: m.sprite, scaleX: m.type.scale * HERO_SCALE * 0.82, scaleY: m.type.scale * HERO_SCALE * 1.12, angle: fast ? 14 : 8, duration: 90, yoyo: true });
        this.sparks.setConfig({ ...this.sparkConfig(), tint: [0xffffff, 0xffe066] });
        this.sparks.explode(fast ? 22 : 10, m.sprite.x - 20, m.sprite.y - m.sprite.displayHeight / 2);
        this.slash(m.sprite.x - 10, m.sprite.y - m.sprite.displayHeight / 2, fast);
        this.damageNumber(m.sprite.x, m.sprite.y - m.sprite.displayHeight - 30, dmg, fast);
        if (fast) {
          this.cameras.main.shake(120, 0.008);
          this.punch(1.04);
        } else {
          this.cameras.main.shake(60, 0.003);
        }
        this.placeBar(m);
      },
      onComplete: () => this.afterHit(),
    });
  }

  /** Damage number that pops in big, drifts up, and fades. Crits are larger and gold. */
  private damageNumber(x: number, y: number, dmg: number, crit: boolean): void {
    const t = text(this, x + Phaser.Math.Between(-14, 14), y, crit ? `CRIT! -${dmg}` : `-${dmg}`, crit ? 36 : 26, crit ? '#ffe066' : '#ffffff').setDepth(200).setScale(0.3);
    this.tweens.add({ targets: t, scale: crit ? 1.25 : 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, delay: 350, duration: 650, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
    if (crit) this.tweens.add({ targets: t, angle: { from: -8, to: 8 }, duration: 90, yoyo: true, repeat: 2 });
  }

  /** Quick camera zoom punch for big moments. */
  private punch(amount: number): void {
    this.tweens.add({ targets: this.cameras.main, zoom: amount * RENDER_SCALE, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
  }

  /** Emeralds and green XP orbs pop out and fall, for kills and wins. */
  private lootBurst(x: number, y: number, emeralds: number, orbs: number, spread = 1, depth = 150): void {
    const gems = this.add.particles(x, y, 'emerald', {
      emitting: false,
      speed: { min: 120 * spread, max: 360 * spread },
      angle: { min: 215, max: 325 },
      gravityY: 800,
      lifespan: 1000,
      scale: { start: 0.45, end: 0.25 },
      rotate: { start: 0, end: 360 },
      alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
    }).setDepth(depth);
    gems.explode(emeralds);
    const xp = this.add.particles(x, y, 'px', {
      emitting: false,
      speed: { min: 100 * spread, max: 300 * spread },
      angle: { min: 200, max: 340 },
      gravityY: 300,
      lifespan: 1100,
      scale: { start: 1.3, end: 0.4 },
      tint: [0x7cfc00, 0xb6ff5a],
    }).setDepth(depth);
    xp.explode(orbs);
    this.time.delayedCall(1300, () => {
      gems.destroy();
      xp.destroy();
    });
  }

  /** A quick white crescent where the sword lands. */
  private slash(x: number, y: number, crit: boolean): void {
    const g = this.add.graphics({ x, y }).setDepth(60);
    g.lineStyle(crit ? 9 : 6, crit ? 0xffe066 : 0xffffff, 1);
    g.beginPath();
    g.arc(0, 0, crit ? 44 : 34, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(330), false);
    g.strokePath();
    g.setScale(0.6);
    this.tweens.add({ targets: g, scale: 1.2, alpha: 0, angle: 18, duration: 220, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
  }

  /** Smoke puff for a mob going down. */
  private poof(x: number, y: number, size: number): void {
    const e = this.add.particles(x, y, 'px', {
      emitting: false,
      speed: { min: 40, max: 160 },
      angle: { min: 0, max: 360 },
      lifespan: 600,
      scale: { start: 2.2, end: 0.4 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffffff, 0xcccccc, 0x8c8c8c],
    }).setDepth(55);
    e.explode(Math.round(size / 5));
    this.time.delayedCall(800, () => e.destroy());
  }

  /** Expanding ring, flying dirt blocks, and rising smoke for the TNT blast. */
  private shockwave(x: number, y: number): void {
    const ring = this.add.circle(x, y, 20, 0xffffff, 0).setStrokeStyle(10, 0xffcc66).setDepth(48);
    this.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 500, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    const core = this.add.circle(x, y, 30, 0xfff1a8, 0.9).setDepth(47);
    this.tweens.add({ targets: core, scale: 3.2, alpha: 0, duration: 350, onComplete: () => core.destroy() });
    const debris = this.add.particles(x, y, 'dirt', {
      emitting: false,
      speed: { min: 200, max: 520 },
      angle: { min: 220, max: 320 },
      gravityY: 900,
      lifespan: 1100,
      rotate: { start: 0, end: 540 },
      scale: { start: 0.35, end: 0.1 },
    }).setDepth(49);
    debris.explode(14);
    const smoke = this.add.particles(x, y, 'px', {
      emitting: false,
      speedY: { min: -140, max: -50 },
      speedX: { min: -80, max: 80 },
      lifespan: 1400,
      scale: { start: 2.5, end: 6 },
      alpha: { start: 0.6, end: 0 },
      tint: [0x333333, 0x555555, 0x777777],
    }).setDepth(44);
    smoke.explode(26);
    this.time.delayedCall(1600, () => {
      debris.destroy();
      smoke.destroy();
    });
  }

  private sparkConfig(): Phaser.Types.GameObjects.Particles.ParticleEmitterConfig {
    return {
      emitting: false,
      speed: { min: 150, max: 480 },
      angle: { min: 200, max: 340 },
      gravityY: 700,
      lifespan: 900,
      scale: { start: 1.4, end: 0.2 },
    };
  }

  private afterHit(): void {
    const dead = this.mobs.filter((m) => m.hp <= 0);
    if (dead.length === 0) return this.ask();
    this.killMobs(dead, () => this.nextMob());
  }

  private killMobs(dead: Mob[], done: () => void): void {
    this.mobs = this.mobs.filter((m) => m.hp > 0);
    dead.forEach((m, i) => {
      this.loot.emeralds += m.type.emeralds;
      if (m.type.id === 'giant') this.loot.xp += XP_PER_BOSS;
      floatText(this, m.sprite.x, m.sprite.y - m.sprite.displayHeight - 60, `+${m.type.emeralds} emeralds`, '#2fd46a', 20);
      m.bar.destroy();
      m.barBg.destroy();
      m.shadow.destroy();
      this.poof(m.sprite.x, m.sprite.y - m.sprite.displayHeight / 2, m.sprite.displayHeight);
      this.lootBurst(m.sprite.x, m.sprite.y - m.sprite.displayHeight / 2, Math.min(8, m.type.emeralds + 2), 8);
      if (m.type.id === 'giant') {
        this.cameras.main.shake(350, 0.015);
        this.punch(1.05);
      }
      this.tweens.add({
        targets: m.sprite,
        angle: 90,
        alpha: 0,
        y: m.sprite.y - 10,
        duration: 450,
        onComplete: () => {
          m.sprite.destroy();
          if (i === dead.length - 1) done();
        },
      });
    });
  }

  private nextMob(): void {
    if (this.mobs.length > 0) {
      this.phase = 'walking';
      return this.lineUp(() => this.ask());
    }
    this.wave += 1;
    if (this.wave >= PLAINS_WAVES.length) return this.finish(true);
    this.time.delayedCall(600, () => this.startWave());
  }

  private miss(p: Problem): void {
    this.loot.wrong += 1;
    this.streak = 0;
    this.streakText.setText('');
    this.retry.push({ problem: p, due: this.asked + RETRY_AFTER + 1 });

    const m = this.mobs[0];
    this.tweens.add({
      targets: m.sprite,
      x: this.hero.x + 70 * m.type.scale,
      duration: 160,
      yoyo: true,
      ease: 'Quad.easeIn',
      onUpdate: () => this.placeBar(m),
      onYoyo: () => {
        this.hearts -= 1;
        this.refreshHearts();
        this.hero.setTint(0xff4040);
        this.time.delayedCall(150, () => this.hero.clearTint());
        this.cameras.main.shake(180, 0.01);
        this.tweens.add({ targets: this.hero, x: HERO_X - 20, yoyo: true, duration: 100 });
      },
      onComplete: () => {
        if (this.hearts <= 0) return this.finish(false);
        this.showHint(p, this.pack.hint(p));
      },
    });
  }

  /** Show the right answer with a picture, and wait for Enter so it actually gets read. */
  private showHint(p: Problem, hint: HintVisual): void {
    this.sign.setVisible(false);
    const c = this.add.container(0, 0).setDepth(300);
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.45));
    c.add(panel(this, W / 2, 240, 640, 360));
    c.add(text(this, W / 2, 90, `${p.prompt} = ${p.answer}`, 44, '#7cfc00'));
    if (hint.kind === 'grid') {
      const size = Math.min(22, Math.floor(240 / Math.max(hint.rows, hint.cols)));
      const gw = hint.cols * size;
      const gh = hint.rows * size;
      const x0 = W / 2 - gw / 2;
      const y0 = 135 + (260 - gh) / 2 - 10;
      for (let r = 0; r < hint.rows; r++) {
        for (let col = 0; col < hint.cols; col++) {
          const cell = this.add.image(x0 + col * size + size / 2, y0 + r * size + size / 2, 'grass').setDisplaySize(size - 2, size - 2);
          cell.setAlpha(0);
          c.add(cell);
          this.tweens.add({ targets: cell, alpha: 1, delay: r * 70, duration: 120 });
        }
        c.add(text(this, x0 - 24, y0 + r * size + size / 2, String(hint.cols * (r + 1)), 11, '#ffe066').setAlpha(0.9));
      }
    }
    c.add(text(this, W / 2, 365, hint.caption, 18));
    c.add(button(this, W / 2, 400, 'Got it! (Enter)', () => this.closeOverlay(), { width: 220, height: 40, size: 16 }));
    this.overlay = c;
    this.phase = 'hint';
  }

  private closeOverlay(): void {
    this.overlay?.destroy();
    this.overlay = null;
    this.ask();
  }

  // ---------- TNT ----------

  private refreshTnt(): void {
    this.tntCells.forEach((cell, i) => cell.setFillStyle(i < this.tnt ? 0xd23a2a : 0x333333));
    this.tntButton.setVisible(this.tnt >= tntCharge());
    this.gingerCells.forEach((cell, i) => cell.setFillStyle(i < this.ginger ? 0xf28c28 : 0x333333));
    this.gingerButton.setVisible(this.ginger >= GINGER_CHARGE);
  }

  /** Spend a full meter on a special attack. Returns false if one can't be used right now. */
  private spendSpecial(kind: 'tnt' | 'ginger'): boolean {
    const full = kind === 'tnt' ? this.tnt >= tntCharge() : this.ginger >= GINGER_CHARGE;
    if (!full || this.phase !== 'asking' || this.mobs.length === 0) return false;
    this.phase = 'busy';
    this.speedTween?.stop();
    this.sign.setVisible(false);
    if (kind === 'tnt') this.tnt = 0;
    else this.ginger = 0;
    this.refreshTnt();
    this.specialsUsed += 1;
    return true;
  }

  /** Special attacks wipe out normal mobs and take a big chunk off the boss. */
  private specialDamage(m: Mob): void {
    m.hp -= m.type.id === 'giant' ? 4 : m.hp;
    this.placeBar(m);
  }

  private afterSpecial(caveMessage: string): void {
    if (this.specialsUsed === CAVE_SPECIAL_COUNT) {
      this.time.delayedCall(500, () => floatText(this, W / 2, 140, caveMessage, '#ffe066', 28));
    }
    const dead = this.mobs.filter((m) => m.hp <= 0);
    this.time.delayedCall(400, () => {
      if (dead.length === 0) return this.ask();
      this.killMobs(dead, () => this.nextMob());
    });
  }

  private throwTnt(): void {
    if (!this.spendSpecial('tnt')) return;
    game().stats.tntBlasts += 1;

    const target = this.mobs[Math.floor(this.mobs.length / 2)].sprite;
    const bomb = this.add.image(this.hero.x, this.hero.y - 60, 'tnt').setDepth(45);
    // Throw: lean back, then whip forward as the bomb leaves.
    this.tweens.add({ targets: this.hero, angle: -10, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: this.sword, angle: -90, duration: 120, yoyo: true, hold: 60, onComplete: () => this.sword.setAngle(0) });
    const fuse = this.add.particles(0, 0, 'px', {
      emitting: false,
      speed: { min: 20, max: 80 },
      lifespan: 350,
      scale: { start: 1, end: 0 },
      tint: [0xffe066, 0xff8c1a, 0x777777],
    }).setDepth(44);
    const landing = shadow(this, bomb.x, GROUND_Y, 0.5).setAlpha(0.7);
    this.tweens.add({
      targets: bomb,
      x: target.x,
      duration: 700,
      ease: 'Linear',
      onUpdate: () => {
        fuse.emitParticleAt(bomb.x + 6, bomb.y - 12, 2);
        landing.setX(bomb.x).setScale(0.5 + Math.max(0, (GROUND_Y - bomb.y) / 400) * -0.3 + 0.3);
      },
    });
    this.tweens.add({ targets: bomb, y: GROUND_Y - 160, duration: 350, yoyo: true, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: bomb, angle: 360, duration: 700 });
    // Fuse flash, then boom.
    this.time.delayedCall(700, () => {
      this.tweens.add({ targets: bomb, alpha: 0.2, yoyo: true, repeat: 3, duration: 90 });
    });
    this.time.delayedCall(1150, () => {
      bomb.destroy();
      landing.destroy();
      this.time.delayedCall(500, () => fuse.destroy());
      this.punch(1.06);
      this.sparks.setConfig({ ...this.sparkConfig(), tint: [0xff4500, 0xffa500, 0xffff66, 0x555555] });
      this.sparks.explode(90, target.x, GROUND_Y - 30);
      this.cameras.main.shake(450, 0.025);
      this.cameras.main.flash(180, 255, 220, 150);
      this.shockwave(target.x, GROUND_Y - 30);
      floatText(this, target.x, GROUND_Y - 200, 'BOOM!', '#ff4500', 56);
      for (const m of this.mobs) {
        this.specialDamage(m);
        this.tweens.add({ targets: m.sprite, x: m.sprite.x + 60, duration: 200, yoyo: true });
      }
      this.afterSpecial('The blast opened a hidden cave!');
    });
  }

  /** GINGER ATTACK: a ginger cat dashes in and pounces on every mob, one after another. */
  private gingerAttack(): void {
    if (!this.spendSpecial('ginger')) return;
    game().stats.gingerAttacks += 1;

    const cat = this.add.image(-60, GROUND_Y, 'ginger').setOrigin(0.5, 1).setDepth(46);
    const run = this.tweens.add({ targets: cat, y: GROUND_Y - 6, yoyo: true, repeat: -1, duration: 90 });
    // Two-frame gallop; the pounce swaps in a stretched frame while airborne.
    let airborne = false;
    const gallop = this.time.addEvent({
      delay: 80,
      loop: true,
      callback: () => {
        if (!airborne) cat.setTexture(cat.texture.key === 'ginger' ? 'ginger-run2' : 'ginger');
      },
    });
    const dust = this.add.particles(0, 0, 'px', {
      emitting: false,
      speed: { min: 10, max: 50 },
      lifespan: 400,
      scale: { start: 1.3, end: 0 },
      alpha: { start: 0.6, end: 0 },
      tint: [0xd8c8a0, 0xb0a078],
    }).setDepth(40);
    const dustTimer = this.time.addEvent({ delay: 60, loop: true, callback: () => dust.emitParticleAt(cat.x - 20, GROUND_Y - 3, 1) });
    floatText(this, W / 2, 150, 'GINGER ATTACK!', '#ff9933', 44);

    const targets = [...this.mobs];
    const pounce = (i: number) => {
      if (i >= targets.length) {
        // Victory lap: dash off the right side.
        cat.setAngle(0);
        this.tweens.add({ targets: cat, x: W + 80, y: GROUND_Y, duration: 450, ease: 'Quad.easeIn', onComplete: () => {
          run.stop();
          gallop.remove();
          dustTimer.remove();
          cat.destroy();
          this.time.delayedCall(500, () => dust.destroy());
        } });
        return this.afterSpecial('The ginger cat sniffed out a hidden cave!');
      }
      const m = targets[i];
      const top = m.sprite.y - m.sprite.displayHeight;
      // Arc: up fast, then down onto the mob's head.
      this.tweens.add({ targets: cat, x: m.sprite.x, duration: 320, ease: 'Linear' });
      this.tweens.add({ targets: cat, angle: { from: -20, to: 20 }, duration: 320 });
      this.tweens.add({
        targets: cat,
        y: top - 70,
        duration: 160,
        ease: 'Quad.easeOut',
        onComplete: () => {
          airborne = true;
          cat.setTexture('ginger-pounce');
          this.tweens.add({
            targets: cat,
            y: top + 20,
            duration: 160,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.specialDamage(m);
              m.sprite.setTint(0xff4040);
              this.time.delayedCall(150, () => (m.type.id === 'giant' ? m.sprite.setTint(0x9fd08a) : m.sprite.clearTint()));
              this.sparks.setConfig({ ...this.sparkConfig(), tint: [0xff9933, 0xffffff, 0xffcc66] });
              this.sparks.explode(28, m.sprite.x, top + 30);
              this.cameras.main.shake(140, 0.008);
              floatText(this, m.sprite.x, top - 40, i % 2 ? 'SCRATCH!' : 'MEOW!', '#ff9933', 30);
              airborne = false;
              cat.setTexture('ginger');
              this.tweens.add({ targets: m.sprite, angle: -12, scaleX: m.type.scale * HERO_SCALE * 0.8, scaleY: m.type.scale * HERO_SCALE * 1.15, yoyo: true, duration: 90 });
              this.time.delayedCall(140, () => pounce(i + 1));
            },
          });
        },
      });
    };
    // Run in from behind the hero, then start pouncing.
    this.tweens.add({ targets: cat, x: this.hero.x + 60, duration: 450, ease: 'Linear', onComplete: () => pounce(0) });
  }

  private refreshHearts(): void {
    this.heartIcons.forEach((h, i) => h.setTexture(i < this.hearts ? 'heart' : 'heart-empty'));
  }

  // ---------- end of run ----------

  private finish(won: boolean): void {
    this.phase = 'done';
    this.sign.setVisible(false);
    this.tntButton.setVisible(false);
    this.gingerButton.setVisible(false);
    this.streakText.setText('');
    const s = game();
    const cave = won && this.specialsUsed >= CAVE_SPECIAL_COUNT;
    if (cave) {
      this.loot.emeralds += CAVE_EMERALDS;
      this.loot.blocks += CAVE_BLOCKS;
      s.stats.caves += 1;
    }
    // Losing still keeps half the loot, so a bad run never feels like a waste.
    const keep = won ? 1 : 0.5;
    const emeralds = Math.floor(this.loot.emeralds * keep);
    const blocks = Math.floor(this.loot.blocks * keep);
    const xp = Math.floor(this.loot.xp * keep);
    s.inventory.emeralds += emeralds;
    s.inventory.blocks += blocks;
    const before = s.hero.level;
    const lv = addXp(s.hero.level, s.hero.xp, xp);
    s.hero.level = lv.level;
    s.hero.xp = lv.xp;
    s.stats.runs += 1;
    if (won) s.stats.wins += 1;
    const badgesBefore = s.badges.length;
    persist();
    const newBadges = s.badges.slice(badgesBefore);

    const total = this.loot.correct + this.loot.wrong;
    const lines = [
      `Correct: ${this.loot.correct} of ${total}   Best streak: ${this.bestStreak}`,
      `+${emeralds} emeralds   +${blocks} blocks   +${xp} XP`,
    ];
    if (cave) lines.push(`Hidden cave chest: +${CAVE_EMERALDS} emeralds, +${CAVE_BLOCKS} blocks!`);
    if (lv.level > before) lines.push(`LEVEL UP! You are now level ${lv.level}.`);
    for (const b of newBadges) lines.push(`New badge: ${this.pack.badgeLabel(b)}!`);
    if (!won) lines.push('You kept half your loot. Try again!');

    const c = this.add.container(0, 0).setDepth(400);
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55));
    c.add(panel(this, W / 2, H / 2, 640, 380));
    c.add(text(this, W / 2, H / 2 - 145, won ? 'VICTORY!' : 'Knocked out!', 48, won ? '#7cfc00' : '#ff6060'));
    lines.forEach((l, i) => {
      const t = text(this, W / 2, H / 2 - 80 + i * 36, l, 19, l.startsWith('LEVEL') || l.startsWith('New badge') ? '#ffe066' : '#ffffff');
      t.setAlpha(0);
      c.add(t);
      this.tweens.add({ targets: t, alpha: 1, delay: 300 + i * 350, duration: 250 });
    });
    if (won) {
      this.sparks.setConfig({ ...this.sparkConfig(), angle: { min: 240, max: 300 }, tint: [0x7cfc00, 0xffe066, 0x5de0e6, 0xff66cc] });
      this.sparks.explode(80, W / 2, H / 2 - 150);
      this.time.delayedCall(250, () => this.lootBurst(W / 2, H / 2 - 150, 30, 40, 1.8, 450));
      this.time.delayedCall(600, () => this.lootBurst(W / 2 - 220, H / 2 - 120, 12, 14, 1.2, 450));
      this.time.delayedCall(600, () => this.lootBurst(W / 2 + 220, H / 2 - 120, 12, 14, 1.2, 450));
    }
    c.add(button(this, W / 2 - 120, H / 2 + 145, 'Back to village', () => this.scene.start('Village', {}), { width: 210, color: 0x2e9e3e, size: 17 }));
    c.add(button(this, W / 2 + 120, H / 2 + 145, 'Go again!', () => this.scene.restart({}), { width: 210, color: 0xc0392b, size: 17 }));
  }
}
