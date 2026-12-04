import { useCallback, useEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { buildGarment, type Garment } from '../lib/teeModel';
import type * as TH from 'three';
import type { OrbitControls as OC } from 'three/examples/jsm/controls/OrbitControls.js';

/** 360° photo sequence: drag, swipe or use the arrow keys to turn the product. Needs 12+ photos taken at even angles. */
export function SpinViewer({ images, alt }: { images: string[]; alt: string }) {
  const [frame, setFrame] = useState(0); const [loaded, setLoaded] = useState(0);
  const box = useRef<HTMLDivElement>(null); const drag = useRef<{ x: number; f: number } | null>(null);
  const n = images.length;
  useEffect(() => { let alive = true; setLoaded(0); images.forEach((u) => { const im = new Image(); im.onload = im.onerror = () => alive && setLoaded((c) => c + 1); im.src = u; }); return () => { alive = false; }; }, [images]);
  const wrap = useCallback((f: number) => ((f % n) + n) % n, [n]);
  const ready = loaded >= n;
  return (
    <div ref={box} role="img" aria-label={`${alt}, 360 degree view. Use left and right arrow keys to rotate.`} tabIndex={0}
      className="absolute inset-0 select-none outline-none" style={{ touchAction: 'pan-y', cursor: drag.current ? 'grabbing' : 'grab' }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, f: frame }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const d = drag.current; if (!d || !box.current) return; setFrame(wrap(Math.round(d.f - ((e.clientX - d.x) / box.current.clientWidth) * n * 1.2))); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') setFrame((f) => wrap(f - 1)); if (e.key === 'ArrowRight') setFrame((f) => wrap(f + 1)); }}>
      <img src={images[frame]} alt="" draggable={false} className="h-full w-full object-cover" />
      {!ready && <div className="absolute inset-x-6 bottom-16 rounded-full bg-ink/10"><div className="h-1.5 rounded-full bg-brand-500 transition-[width]" style={{ width: `${(loaded / n) * 100}%` }} /></div>}
      <Hint text={ready ? 'Drag to rotate 360°' : 'Loading 360° view…'} />
    </div>
  );
}

function Hint({ text, at = 'bottom-14' }: { text: string; at?: string }) {
  return <span className={`pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm ${at}`}><MoveHorizontal size={14} />{text}</span>;
}

type Controls = OC;

/**
 * True 3D, rendered with Three.js. A product's own GLB when it has one; otherwise a procedural garment (teeModel.ts)
 * in the product's colour, with the product's photo on the front. `compact` is the rotating card preview: it turns on
 * its own, takes no touch input and so never blocks scrolling. The detail view has drag, touch, zoom, Front / Back
 * buttons and a soft floor shadow. Falls back via onFail when WebGL or the file is unavailable.
 */
export function ModelViewer({ url, photo, garment = 'tee', procedural, alt, onFail, compact = false, onReady }: {
  url?: string; photo?: string; garment?: Garment; procedural?: string; alt: string; onFail: () => void; compact?: boolean; onReady?: () => void;
}) {
  const readyRef = useRef(onReady); readyRef.current = onReady;
  const host = useRef<HTMLDivElement>(null);
  const turn = useRef<(theta: number) => void>(() => undefined);
  const [state, setState] = useState<'loading' | 'ready'>('loading');
  useEffect(() => {
    const el = host.current; if (!el) return;
    let disposed = false; let raf = 0; let cleanup = () => undefined as void;
    let controls: Controls | null = null; let ro: ResizeObserver | null = null;
    (async () => {
      try {
        const c = document.createElement('canvas');
        if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL unsupported');
        if (!url && !procedural) throw new Error('nothing to show');
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
        if (disposed) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const renderer = new THREE.WebGLRenderer({ antialias: !compact, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NeutralToneMapping; // keeps the fabric colour close to the product's own
        renderer.shadowMap.enabled = !compact; renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
        let envTarget: TH.WebGLRenderTarget | null = null;
        if (!compact) {
          // studio reflections for the detail view; the cards keep the cheaper light rig
          const pmrem = new THREE.PMREMGenerator(renderer);
          envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
          scene.environment = envTarget.texture;
          pmrem.dispose();
        }
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f95, compact ? 1.6 : 0.5));
        const key = new THREE.DirectionalLight(0xffffff, compact ? 2.2 : 1.8);
        key.position.set(2, 3, 4); scene.add(key);

        // one place that frees everything this viewer made (GPU memory and the WebGL context)
        const release = () => {
          cancelAnimationFrame(raf); ro?.disconnect(); controls?.dispose();
          scene.traverse((o) => {
            const m = o as TH.Mesh;
            if (m.isMesh) {
              m.geometry.dispose();
              (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { (x as TH.MeshStandardMaterial).map?.dispose(); x.dispose(); });
            }
          });
          envTarget?.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
        };

        let model: TH.Object3D;
        if (url) {
          model = (await new GLTFLoader().loadAsync(url)).scene;
        } else {
          let tex: TH.Texture | null = null;
          if (photo) {
            try {
              const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
              tex = await loader.loadAsync(photo);
            } catch { tex = null; } // photo unavailable: plain garment, and no print is invented
          }
          model = buildGarment(THREE, garment, procedural || 'Red', tex, !photo);
        }
        if (disposed) { release(); return; }

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center); const baseY = model.position.y; scene.add(model);
        const dist = (Math.max(size.x, size.y, size.z) / 2) / Math.tan((camera.fov * Math.PI) / 360) * 1.6;
        // a little above the middle, so the floor shadow under the garment can be seen in the detail view
        camera.position.set(0, size.y * 0.05 + (compact ? 0 : dist * 0.14), dist);
        camera.near = dist / 100; camera.far = dist * 10; camera.updateProjectionMatrix();

        if (!compact) {
          model.traverse((o) => { const m = o as TH.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
          // a soft contact shadow on an otherwise transparent floor, so the page background shows through
          const floor = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 6, size.z * 6), new THREE.ShadowMaterial({ opacity: 0.16 }));
          floor.rotation.x = -Math.PI / 2; floor.position.y = -size.y / 2 - 0.01; floor.receiveShadow = true; scene.add(floor);
          const s = Math.max(size.x, size.y, size.z);
          key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0005;
          Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 30 });
          key.shadow.camera.updateProjectionMatrix();

          const orbit = new OrbitControls(camera, renderer.domElement);
          orbit.enablePan = false; orbit.enableDamping = true; orbit.dampingFactor = 0.08;
          orbit.enableZoom = true; orbit.minDistance = dist * 0.5; orbit.maxDistance = dist * 1.5;
          orbit.minPolarAngle = Math.PI / 3; orbit.maxPolarAngle = (Math.PI * 2) / 3;
          orbit.autoRotate = !reduced; orbit.autoRotateSpeed = 1.2;
          orbit.addEventListener('start', () => { orbit.autoRotate = false; });
          controls = orbit;
        }

        // Front / Back buttons: swing the camera round to an azimuth (0 = front, PI = back)
        let goal: number | null = null;
        turn.current = (theta: number) => { goal = theta; if (controls) controls.autoRotate = false; };

        const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
        ro = new ResizeObserver(fit); ro.observe(el); fit();

        const offset = new THREE.Vector3(); const spherical = new THREE.Spherical();
        let last = performance.now();
        const loop = () => {
          raf = requestAnimationFrame(loop);
          const now = performance.now(); const dt = Math.min((now - last) / 1000, 0.1); last = now;
          if (document.hidden) return;
          if (compact) {
            if (!reduced) { model.rotation.y += dt * 0.6; model.position.y = baseY + Math.sin(now / 700) * size.y * 0.05; }
          } else if (controls) {
            if (goal !== null) {
              offset.copy(camera.position).sub(controls.target); spherical.setFromVector3(offset);
              let d = goal - spherical.theta; d = Math.atan2(Math.sin(d), Math.cos(d)); // shortest way round
              if (Math.abs(d) < 0.004) goal = null;
              else { spherical.theta += d * 0.12; offset.setFromSpherical(spherical); camera.position.copy(controls.target).add(offset); }
            }
            controls.update();
          }
          renderer.render(scene, camera);
        };
        loop(); setState('ready'); readyRef.current?.();
        cleanup = release;
      } catch (e) { console.warn('3D viewer unavailable, showing photos:', e); if (!disposed) onFail(); }
    })();
    return () => { disposed = true; turn.current = () => undefined; cleanup(); };
  }, [url, photo, garment, procedural, onFail, compact]);
  return (
    <div className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${compact && state !== 'ready' ? 'opacity-0' : ''}`}>
      <div ref={host} role="img" aria-label={compact ? `${alt}, 3D model` : `${alt}, interactive 3D view. Drag to rotate, scroll or pinch to zoom.`} className="absolute inset-0" />
      {compact ? null : state === 'loading'
        ? <div className="absolute inset-0 grid place-items-center"><div className="skeleton h-full w-full" /><span className="absolute text-sm font-semibold text-ink-600">Loading 3D model…</span></div>
        : <>
            <div role="group" aria-label="Choose view" className="absolute inset-x-0 bottom-16 z-10 flex justify-center gap-1.5">
              <button type="button" onClick={() => turn.current(0)} className="rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:bg-white">Front</button>
              <button type="button" onClick={() => turn.current(Math.PI)} className="rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:bg-white">Back</button>
            </div>
            <Hint text="Drag to rotate · scroll to zoom" at="bottom-28" />
          </>}
    </div>
  );
}
