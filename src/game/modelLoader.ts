import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';

export type ModelKey =
  | 'player'
  | 'woman'
  | 'elder_man'
  | 'grandmother'
  | 'delivery'
  | 'young_man'
  | 'supplier'
  | 'rival'
  | 'staff';

export type ModelActionName = 'idle' | 'walk' | 'run' | 'sit' | 'talk' | 'craft';

export const MODEL_PATHS: Record<ModelKey, string> = {
  player: '/models/player.glb',
  woman: '/models/woman.glb',
  elder_man: '/models/elder_man.glb',
  grandmother: '/models/grandmother.glb',
  delivery: '/models/delivery.glb',
  young_man: '/models/young_man.glb',
  supplier: '/models/supplier.glb',
  rival: '/models/rival.glb',
  staff: '/models/staff.glb',
};

export interface GlbModelInstance {
  key: ModelKey;
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  actions: Partial<Record<ModelActionName, THREE.AnimationAction>>;
  currentAction: ModelActionName | null;
  shadowMeshes: THREE.Mesh[];
  setAction: (name: ModelActionName, speed?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

interface CachedTemplate {
  gltf: GLTF;
  normalizedScale: number;
  footOffsetY: number;
}

function matchClipToAction(clipName: string): ModelActionName | null {
  const n = clipName.toLowerCase();
  if (/run|sprint|jog/.test(n)) return 'run';
  if (/walk|stride|move/.test(n)) return 'walk';
  if (/sit|seat|chair/.test(n)) return 'sit';
  if (/talk|speak|chat|wave|greet/.test(n)) return 'talk';
  if (/craft|work|interact|use|roll/.test(n)) return 'craft';
  if (/idle|stand|breath|wait/.test(n)) return 'idle';
  return null;
}

/**
 * Loads optional rigged GLB/GLTF models directly from `/public/models/` using Three.js GLTFLoader.
 * - Guards against missing files and Vite SPA HTML fallback responses without throwing.
 * - Normalizes imported model height (~1.82m) and anchors feet at y = 0.
 * - Clones skinned meshes safely with SkeletonUtils for multiple NPC instances.
 * - Gracefully returns null on any error so the existing procedural 3D character rig stays active as a fallback.
 */
export class ModelLibrary {
  private loader = new GLTFLoader();
  private cache = new Map<ModelKey, CachedTemplate>();
  private failed = new Set<ModelKey>();
  private inflight = new Map<ModelKey, Promise<CachedTemplate | null>>();
  private isSoftwareGl: boolean;
  private disposed = false;

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
  }

  hasLoaded(key: ModelKey): boolean {
    return this.cache.has(key);
  }

  hasFailed(key: ModelKey): boolean {
    return this.failed.has(key);
  }

  async preloadAll(onLoaded?: (key: ModelKey) => void): Promise<void> {
    const keys = Object.keys(MODEL_PATHS) as ModelKey[];
    await Promise.allSettled(
      keys.map(async (key) => {
        const tpl = await this.loadTemplate(key);
        if (tpl && !this.disposed) onLoaded?.(key);
      }),
    );
  }

  async loadTemplate(key: ModelKey): Promise<CachedTemplate | null> {
    if (this.disposed) return null;
    const hit = this.cache.get(key);
    if (hit) return hit;
    if (this.failed.has(key)) return null;

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const url = MODEL_PATHS[key];
    const promise = (async (): Promise<CachedTemplate | null> => {
      try {
        // Lightweight HEAD check prevents parsing Vite's SPA index.html as binary GLB
        const probe = await fetch(url, { method: 'HEAD' });
        const contentType = (probe.headers.get('content-type') || '').toLowerCase();
        if (!probe.ok || contentType.includes('text/html')) {
          this.failed.add(key);
          return null;
        }

        const gltf = await this.loader.loadAsync(url);
        if (this.disposed) return null;

        // Normalize height to match our ~1.82m procedural rigs and place feet flush on y=0
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const safeHeight = size.y > 0.05 ? size.y : 1.82;
        const normalizedScale = 1.82 / safeHeight;
        const footOffsetY = -box.min.y * normalizedScale;

        const tpl: CachedTemplate = { gltf, normalizedScale, footOffsetY };
        this.cache.set(key, tpl);
        return tpl;
      } catch (err) {
        this.failed.add(key);
        console.warn(`[ModelLibrary] تعذّر تحميل الموديل ${url} — سيتم استخدام البديل ثلاثي الأبعاد.`, err);
        return null;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  instantiate(key: ModelKey, scaleMultiplier = 1): GlbModelInstance | null {
    const tpl = this.cache.get(key);
    if (!tpl) return null;

    const wrapper = new THREE.Group();
    const cloned = skeletonClone(tpl.gltf.scene) as THREE.Group;
    const finalScale = tpl.normalizedScale * scaleMultiplier;
    cloned.scale.setScalar(finalScale);
    cloned.position.y = tpl.footOffsetY * scaleMultiplier;
    wrapper.add(cloned);

    const shadowMeshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.receiveShadow = true;
        if (!this.isSoftwareGl) {
          obj.castShadow = true;
          shadowMeshes.push(obj);
        }
      }
    });

    const clips = tpl.gltf.animations;
    let mixer: THREE.AnimationMixer | null = null;
    const actions: Partial<Record<ModelActionName, THREE.AnimationAction>> = {};

    if (clips && clips.length > 0) {
      mixer = new THREE.AnimationMixer(cloned);
      for (const clip of clips) {
        const mapped = matchClipToAction(clip.name);
        if (mapped && !actions[mapped]) {
          actions[mapped] = mixer.clipAction(clip);
        }
      }
      // Fallback: if no clip matched naming, bind the first animation as idle
      if (!actions.idle && clips[0]) {
        actions.idle = mixer.clipAction(clips[0]);
      }
    }

    const instance: GlbModelInstance = {
      key,
      root: wrapper,
      mixer,
      actions,
      currentAction: null,
      shadowMeshes,
      setAction(name: ModelActionName, speed = 1) {
        if (!mixer) return;
        const target = actions[name] ?? actions.idle;
        if (!target) return;
        target.timeScale = speed;
        if (instance.currentAction === name && target.isRunning()) return;
        const prev = instance.currentAction ? actions[instance.currentAction] : undefined;
        if (prev && prev !== target) {
          prev.fadeOut(0.18);
        }
        target.reset().fadeIn(0.18).play();
        instance.currentAction = name;
      },
      update(dt: number) {
        mixer?.update(dt);
      },
      dispose() {
        mixer?.stopAllAction();
        mixer?.uncacheRoot(cloned);
      },
    };

    if (mixer) {
      instance.setAction('idle', 1);
    }

    return instance;
  }

  getStatusSummary(): { loaded: ModelKey[]; fallback: ModelKey[] } {
    const keys = Object.keys(MODEL_PATHS) as ModelKey[];
    const loaded: ModelKey[] = [];
    const fallback: ModelKey[] = [];
    for (const k of keys) {
      if (this.cache.has(k)) loaded.push(k);
      else fallback.push(k);
    }
    return { loaded, fallback };
  }

  dispose() {
    this.disposed = true;
    this.cache.clear();
    this.inflight.clear();
  }
}
