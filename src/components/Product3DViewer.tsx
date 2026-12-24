import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Product } from '../data/products';
import { buildProduct3DModel } from './ThreeProductModel';

interface Product3DViewerProps {
  product: Product;
  discountPct: number;
}

type ViewAngle = 'front' | 'side' | 'back' | 'top';

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(34, 14, 18, 0.34)');
  grad.addColorStop(0.55, 'rgba(34, 14, 18, 0.14)');
  grad.addColorStop(1, 'rgba(34, 14, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function Product3DViewer({ product, discountPct }: Product3DViewerProps) {
  const [mode, setMode] = useState<'3d' | 'photo'>('3d');
  const [autoSpin, setAutoSpin] = useState(true);
  const [activeAngle, setActiveAngle] = useState<ViewAngle>('front');
  const [webglError, setWebglError] = useState(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const metricsRef = useRef({ distance: 4.1, targetY: 0.55 });
  const autoSpinRef = useRef(autoSpin);
  const requestRenderRef = useRef<() => void>(() => {});
  const isSoftwareRef = useRef(false);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (controlsRef.current && !isSoftwareRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
    requestRenderRef.current();
  }, [autoSpin]);

  useEffect(() => {
    setMode('3d');
    setActiveAngle('front');
    setAutoSpin(true);
    setWebglError(false);
  }, [product.id]);

  useEffect(() => {
    if (mode !== '3d' || !mountRef.current) return;
    const container = mountRef.current;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      setMode('photo');
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glRenderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : '';
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(glRenderer);
    isSoftwareRef.current = isSoftwareGl;

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.setAttribute(
      'aria-label',
      `Interactive 3D 360-degree view of ${product.name}`
    );
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    // Warm studio three-point lighting + hemisphere fill
    const hemi = new THREE.HemisphereLight('#FFF8EC', '#6B4840', 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF3E0', 2.1);
    key.position.set(4.5, 6.2, 5.2);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 18;
      key.shadow.camera.left = -3;
      key.shadow.camera.right = 3;
      key.shadow.camera.top = 3;
      key.shadow.camera.bottom = -3;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight('#FFE5D1', 0.95);
    rim.position.set(-4.2, 3.8, -4.6);
    scene.add(rim);

    // Subtle radial ground contact shadow disc (no rectangular card!)
    const shadowTex = makeContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowGeo = new THREE.PlaneGeometry(3.3, 3.3);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.004;
    scene.add(shadowPlane);

    // Build the actual 3D product object spinning freely in open studio air
    const built = buildProduct3DModel(product);
    scene.add(built.group);
    metricsRef.current = {
      distance: built.cameraDistance,
      targetY: built.cameraTargetY,
    };

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(
      built.cameraDistance * 0.62,
      built.cameraTargetY + built.cameraDistance * 0.34,
      built.cameraDistance * 0.78
    );
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, built.cameraTargetY, 0);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = !isSoftwareGl && autoSpinRef.current;
    controls.autoRotateSpeed = 2.4;
    controls.minDistance = 2.0;
    controls.maxDistance = 7.4;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.12;
    controls.update();
    controlsRef.current = controls;

    // Coalesced rendering loop respecting software WebGL pacing
    let disposed = false;
    let rafId = 0;
    let pending = false;

    const drawFrame = () => {
      if (disposed) return;
      if (controls.autoRotate || controls.enableDamping) {
        controls.update();
      }
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed || pending) return;
      pending = true;
      rafId = window.requestAnimationFrame(() => {
        pending = false;
        drawFrame();
        if (!isSoftwareGl && (controls.autoRotate || autoSpinRef.current)) {
          requestRender();
        }
      });
    };
    requestRenderRef.current = requestRender;

    const onControlChange = () => requestRender();
    const onControlStart = () => {
      renderer.domElement.style.cursor = 'grabbing';
      if (autoSpinRef.current) {
        setAutoSpin(false);
      }
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = 'grab';
    };

    controls.addEventListener('change', onControlChange);
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Expose inspection hook for headless checks
    drawFrame();
    if (!isSoftwareGl) {
      requestRender();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      built.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      requestRenderRef.current = () => {};
    };
  }, [mode, product]);

  const moveCameraToAngle = (angle: ViewAngle) => {
    setActiveAngle(angle);
    setAutoSpin(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const { distance, targetY } = metricsRef.current;
    if (angle === 'front') {
      cam.position.set(distance * 0.56, targetY + distance * 0.28, distance * 0.82);
    } else if (angle === 'side') {
      cam.position.set(distance * 0.96, targetY + distance * 0.22, 0.1);
    } else if (angle === 'back') {
      cam.position.set(-distance * 0.55, targetY + distance * 0.3, -distance * 0.82);
    } else {
      cam.position.set(0.05, targetY + distance * 0.98, distance * 0.26);
    }
    ctrl.target.set(0, targetY, 0);
    ctrl.update();
    requestRenderRef.current();
  };

  const adjustZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 2.0, 7.2);
    dir.normalize().multiplyScalar(nextLen);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
    requestRenderRef.current();
  };

  return (
    <div className="relative flex h-full min-h-[380px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FAF5EC] via-[#F2E9DB] to-[#E6D9C6] lg:min-h-[540px]">
      {/* Top Bar: Discount badge + View Mode Switch */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {discountPct > 0 && (
            <span className="rounded-full bg-[#3B0A15] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FBF6EE] shadow-sm">
              {discountPct}% off
            </span>
          )}
          {mode === '3d' && (
            <span className="rounded-full border border-[#3B0A15]/15 bg-[#FDF9F3] px-2.5 py-1 text-[11px] font-medium text-[#3B0A15]">
              True 3D 360° Model
            </span>
          )}
        </div>

        <div className="inline-flex items-center rounded-full border border-[#3B0A15]/15 bg-[#FDF9F3] p-0.5 shadow-sm">
          {!webglError && (
            <button
              type="button"
              onClick={() => setMode('3d')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B0A15] ${
                mode === '3d'
                  ? 'bg-[#3B0A15] text-[#FBF6EE]'
                  : 'text-[#5C3A41] hover:text-[#3B0A15]'
              }`}
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              3D 360°
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('photo')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B0A15] ${
              mode === 'photo'
                ? 'bg-[#3B0A15] text-[#FBF6EE]'
                : 'text-[#5C3A41] hover:text-[#3B0A15]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Photo
          </button>
        </div>
      </div>

      {/* Main Open Studio Stage (NO rectangular card wrapping the spinning product!) */}
      <div className="relative flex flex-1 items-center justify-center">
        {mode === '3d' ? (
          <div
            ref={mountRef}
            data-testid="three-360-canvas-host"
            className="h-[340px] w-full sm:h-[390px] lg:h-[460px]"
          />
        ) : (
          <div className="flex h-[340px] w-full items-center justify-center p-6 sm:h-[390px] lg:h-[460px]">
            <img
              src={product.image}
              alt={product.imageAlt}
              className="max-h-full max-w-full rounded-2xl object-cover shadow-[0_28px_52px_-20px_rgba(59,10,21,0.35)]"
            />
          </div>
        )}
      </div>

      {/* Bottom Controls Strip (Solid ivory bar — NO backdrop-blur over WebGL canvas) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#3B0A15]/10 bg-[#FDF9F3] px-4 py-3">
        {mode === '3d' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['front', 'side', 'back', 'top'] as ViewAngle[]).map((angle) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => moveCameraToAngle(angle)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B0A15] ${
                    activeAngle === angle
                      ? 'border-[#3B0A15] bg-[#3B0A15] text-[#FBF6EE]'
                      : 'border-[#3B0A15]/20 bg-white text-[#3B0A15] hover:border-[#3B0A15]/45'
                  }`}
                >
                  {angle}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustZoom(0.84)}
                aria-label="Zoom in 3D model"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3B0A15]/20 bg-white text-[#3B0A15] hover:bg-[#F5ECE0]"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(1.2)}
                aria-label="Zoom out 3D model"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3B0A15]/20 bg-white text-[#3B0A15] hover:bg-[#F5ECE0]"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAutoSpin((prev) => !prev)}
                aria-label={autoSpin ? 'Pause 360 spin' : 'Auto-spin 360 degrees'}
                className="inline-flex items-center gap-1 rounded-full border border-[#3B0A15]/20 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#3B0A15] hover:bg-[#F5ECE0]"
              >
                {autoSpin ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Spin
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => moveCameraToAngle('front')}
                aria-label="Reset 3D camera"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3B0A15]/20 bg-white text-[#3B0A15] hover:bg-[#F5ECE0]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#6B4A50]">
            Studio photography — switch to <strong>3D 360°</strong> to drag and spin the product freely.
          </p>
        )}
      </div>
    </div>
  );
}
