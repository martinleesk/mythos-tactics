/**
 * 3D 英雄骨骼動畫狀態機（支援 Mixamo / Blender / Tripo / Meshy 匯出之 .glb 動作軌道）
 * 支援狀態：idle / run / jump / attack / shoot / cast / hit / death
 * 具備平滑 CrossFade 融合、單次動作自動回退與無骨骼模型無縫降級
 */

import * as THREE from 'three';

const CLIP_MATCHERS = Object.freeze({
  idle:   /(idle|stand|breathe|wait)/i,
  run:    /(run|walk|move|sprint|jog)/i,
  jump:   /(jump|leap|hop)/i,
  attack: /(attack|slash|melee|swing|punch|strike|combo)/i,
  shoot:  /(shoot|bow|arrow|fire|throw|ranged)/i,
  cast:   /(cast|spell|skill|magic|ultimate|ult|chant)/i,
  hit:    /(hit|react|damage|hurt|impact)/i,
  death:  /(death|die|dead|fall|defeat)/i,
});

const ONE_SHOT_STATES = new Set(['attack', 'shoot', 'cast', 'jump', 'hit', 'death']);

export class HeroAnimController {
  constructor(rootObject, clips = []) {
    this.mixer = new THREE.AnimationMixer(rootObject);
    this.actions = new Map();
    this.currentState = null;
    this.currentAction = null;
    this.oneShotRemaining = 0;

    for (const clip of clips) {
      for (const [stateName, regex] of Object.entries(CLIP_MATCHERS)) {
        if (!this.actions.has(stateName) && regex.test(clip.name)) {
          const action = this.mixer.clipAction(clip);
          if (ONE_SHOT_STATES.has(stateName)) {
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = stateName === 'death';
          }
          this.actions.set(stateName, action);
        }
      }
    }

    // 若只有單一未命名軌道，預設當作 idle
    if (this.actions.size === 0 && clips.length > 0) {
      this.actions.set('idle', this.mixer.clipAction(clips[0]));
    }

    this.hasRiggedClips = this.actions.size > 0;
    if (this.hasRiggedClips) {
      this.play('idle', { fadeSec: 0 });
    }
  }

  hasState(stateName) {
    return this.actions.has(stateName);
  }

  play(requestedState, { fadeSec = 0.16, forceRestart = false } = {}) {
    if (!this.hasRiggedClips) return false;

    // 智慧回退：例如遠程沒有 shoot 軌道時自動借用 cast 或 attack
    let state = requestedState;
    if (!this.actions.has(state)) {
      if (state === 'shoot') state = this.actions.has('cast') ? 'cast' : 'attack';
      else if (state === 'cast') state = this.actions.has('attack') ? 'attack' : 'idle';
      else if (state === 'jump' || state === 'hit') state = 'idle';
      else if (state === 'run') state = 'idle';
    }

    const nextAction = this.actions.get(state) ?? this.actions.get('idle');
    if (!nextAction) return false;

    if (this.currentState === 'death') return true;
    if (this.currentState === state && !forceRestart && !ONE_SHOT_STATES.has(state)) {
      return true;
    }

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (this.currentAction && this.currentAction !== nextAction && fadeSec > 0) {
      this.currentAction.crossFadeTo(nextAction, fadeSec, false);
    } else if (this.currentAction && this.currentAction !== nextAction) {
      this.currentAction.stop();
    }

    this.currentAction = nextAction;
    this.currentState = state;

    if (ONE_SHOT_STATES.has(state) && state !== 'death') {
      this.oneShotRemaining = Math.max(0.25, nextAction.getClip().duration * 0.92);
    } else {
      this.oneShotRemaining = 0;
    }
    return true;
  }

  update(dt, { isMoving = false } = {}) {
    if (!this.hasRiggedClips) return;
    this.mixer.update(dt);

    if (this.currentState === 'death') return;

    if (this.oneShotRemaining > 0) {
      this.oneShotRemaining = Math.max(0, this.oneShotRemaining - dt);
      if (this.oneShotRemaining === 0) {
        this.play(isMoving ? 'run' : 'idle', { fadeSec: 0.14 });
      }
      return;
    }

    const desired = isMoving ? 'run' : 'idle';
    if (this.currentState !== desired) {
      this.play(desired, { fadeSec: 0.14 });
    }
  }
}

/**
 * 最短路徑平滑轉身插值（讓角色流暢轉向目標，不瞬間閃轉）
 */
export function lerpAngle(current, target, factor) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, factor);
}
