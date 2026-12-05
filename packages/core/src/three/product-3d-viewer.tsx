"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Grid3X3,
  Layers,
  Maximize2,
  Moon,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  X,
} from "lucide-react";
import type {
  HotspotPin,
  MaterialFinish,
  Product3DConfig,
} from "../catalog-types";
import { buildProceduralProductGroup } from "./procedural-models";

type LightingPreset = "daylight" | "softbox" | "dark";
type ViewerMode = "studio" | "wireframe" | "exploded";

interface ProjectedPin {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

interface Product3DViewerProps {
  title: string;
  threeD: Product3DConfig;
  selectedFinish: MaterialFinish;
  compact?: boolean;
  customGlbObjectUrl?: string | null;
}

export function Product3DViewer({
  title,
  threeD,
  selectedFinish,
  compact = false,
  customGlbObjectUrl = null,
}: Product3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const hotspotsRef = useRef<HotspotPin[]>(threeD.hotspots);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);

  useEffect(() => {
    hotspotsRef.current = threeD.hotspots;
    autoRotateRef.current = autoRotate;
  }, [threeD.hotspots, autoRotate]);

  const [lighting, setLighting] = useState<LightingPreset>("daylight");
  const [viewerMode, setViewerMode] = useState<ViewerMode>("studio");
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<HotspotPin | null>(null);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [showArModal, setShowArModal] = useState(false);
  const [localGlbUrl, setLocalGlbUrl] = useState<string | null>(null);
  const [loadedGlbUrl, setLoadedGlbUrl] = useState<string | null>(null);
  const [failedGlbUrl, setFailedGlbUrl] = useState<string | null>(null);

  const effectiveGlbUrl = localGlbUrl || customGlbObjectUrl || threeD.glbUrl;
  const glbStatus = effectiveGlbUrl
    ? failedGlbUrl === effectiveGlbUrl
      ? "GLB load failed — showing studio fallback"
      : loadedGlbUrl === effectiveGlbUrl
        ? "Live GLB active"
        : "Loading GLB mesh…"
    : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(2.4, 1.45, 3.25);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(4, 6, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    fillLight.position.set(-4, 2, -3);
    scene.add(fillLight);

    const floorGeo = new THREE.CircleGeometry(2.4, 48);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.05;
    floor.receiveShadow = true;
    scene.add(floor);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.65;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.autoRotateSpeed = 1.4;
    controlsRef.current = controls;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    let frameCounter = 0;
    const vector = new THREE.Vector3();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);

      frameCounter += 1;
      if (frameCounter % 2 === 0 && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextPins: ProjectedPin[] = hotspotsRef.current.map((hp) => {
          vector.set(hp.position[0], hp.position[1], hp.position[2]);
          vector.project(camera);
          return {
            id: hp.id,
            x: (vector.x * 0.5 + 0.5) * w,
            y: (-vector.y * 0.5 + 0.5) * h,
            visible: vector.z < 1,
          };
        });
        setPins(nextPins);
      }
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      controls.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
    }

    const applyModeToObject = (group: THREE.Object3D) => {
      let meshIndex = 0;
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (!mesh.userData.basePos) {
            mesh.userData.basePos = mesh.position.clone();
          }
          const base = mesh.userData.basePos as THREE.Vector3;
          if (viewerMode === "exploded") {
            const dir = base.clone();
            if (dir.lengthSq() < 0.01) {
              dir.set(0, (meshIndex % 3) - 1, 0.35);
            }
            dir.normalize().multiplyScalar(0.38);
            mesh.position.copy(base).add(dir);
          } else {
            mesh.position.copy(base);
          }
          meshIndex += 1;

          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          for (const mat of mats) {
            if ("wireframe" in mat) {
              (mat as THREE.MeshStandardMaterial).wireframe =
                viewerMode === "wireframe";
            }
          }
        }
      });
    };

    if (effectiveGlbUrl) {
      const loader = new GLTFLoader();
      loader.load(
        effectiveGlbUrl,
        (gltf) => {
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 1.9 / maxDim;
          gltf.scene.scale.setScalar(scale);
          const center = box.getCenter(new THREE.Vector3());
          gltf.scene.position.sub(center.multiplyScalar(scale));
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          applyModeToObject(gltf.scene);
          root.add(gltf.scene);
          setLoadedGlbUrl(effectiveGlbUrl);
        },
        undefined,
        () => {
          setFailedGlbUrl(effectiveGlbUrl);
          const fallback = buildProceduralProductGroup(
            threeD.archetype,
            selectedFinish,
          );
          applyModeToObject(fallback);
          root.add(fallback);
        },
      );
      return;
    }

    const built = buildProceduralProductGroup(threeD.archetype, selectedFinish);
    applyModeToObject(built);
    root.add(built);
  }, [threeD.archetype, selectedFinish, effectiveGlbUrl, viewerMode]);

  const setCameraPreset = (preset: "iso" | "front" | "top") => {
    if (!cameraRef.current || !controlsRef.current) return;
    controlsRef.current.target.set(0, 0, 0);
    if (preset === "front") {
      cameraRef.current.position.set(0, 0.25, 3.85);
    } else if (preset === "top") {
      cameraRef.current.position.set(0.01, 3.9, 0.4);
    } else {
      cameraRef.current.position.set(2.4, 1.45, 3.25);
    }
    controlsRef.current.update();
  };

  const handleResetView = () => {
    setCameraPreset("iso");
    setViewerMode("studio");
    setActiveHotspot(null);
  };

  const handleFocusHotspot = (hp: HotspotPin) => {
    setActiveHotspot(hp);
    setAutoRotate(false);
    if (controlsRef.current && cameraRef.current) {
      controlsRef.current.target.set(...hp.position);
      cameraRef.current.position.set(
        hp.position[0] + 1.45,
        hp.position[1] + 0.85,
        hp.position[2] + 1.85,
      );
      controlsRef.current.update();
    }
  };

  const handleGlbUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLocalGlbUrl(url);
  };

  const stageClass =
    lighting === "dark"
      ? "bg-[#191b1f] text-[#f7f7f5]"
      : lighting === "softbox"
        ? "bg-[#ffffff] text-[#16181a]"
        : "bg-[var(--surface-stone)] text-[var(--ink-carbon)]";

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-[var(--border-hairline)] transition-colors ${stageClass} ${
        isExpanded
          ? "fixed inset-2 z-50 h-auto shadow-2xl sm:inset-6"
          : compact
            ? "h-[240px] sm:h-[300px] xl:h-[340px]"
            : "h-[340px] sm:h-[480px] lg:h-[580px] 2xl:h-[680px]"
      }`}
    >
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D view of ${title}`}
      />

      {!compact &&
        pins.map((pin) => {
          if (!pin.visible) return null;
          const hp = threeD.hotspots.find((item) => item.id === pin.id);
          if (!hp) return null;
          const isActive = activeHotspot?.id === hp.id;
          return (
            <button
              key={hp.id}
              type="button"
              onClick={() => handleFocusHotspot(hp)}
              style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm transition-colors ${
                isActive
                  ? "bg-[var(--accent-cobalt)] text-white"
                  : "border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)]/95 text-[var(--ink-carbon)] hover:border-[var(--accent-cobalt)]"
              }`}
            >
              {hp.label}
            </button>
          );
        })}

      <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)]/90 px-3 py-1.5 text-xs text-[var(--ink-carbon)] backdrop-blur-sm">
          <span className="font-medium">{threeD.polyCount}</span>
          <span className="text-[var(--ink-slate)]">
            {glbStatus ?? `${threeD.dracoSizeMb} · ${threeD.dimensionsCm}`}
          </span>
        </div>

        {!compact && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)]/90 p-1 text-xs text-[var(--ink-carbon)] backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setViewerMode("studio")}
              className={`rounded px-2 py-1 font-medium ${
                viewerMode === "studio"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
            >
              PBR
            </button>
            <button
              type="button"
              onClick={() => setViewerMode("wireframe")}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium ${
                viewerMode === "wireframe"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
              title="Mesh wireframe inspection"
            >
              <Grid3X3 className="h-3 w-3" />
              Mesh
            </button>
            <button
              type="button"
              onClick={() => setViewerMode("exploded")}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium ${
                viewerMode === "exploded"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
              title="Exploded component view"
            >
              <Layers className="h-3 w-3" />
              Explode
            </button>
            <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
            <button
              type="button"
              onClick={() => setCameraPreset("front")}
              className="rounded px-1.5 py-1 text-[11px] hover:bg-[var(--surface-stone)]"
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("top")}
              className="rounded px-1.5 py-1 text-[11px] hover:bg-[var(--surface-stone)]"
            >
              Top
            </button>
            <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
            <button
              type="button"
              onClick={() => setLighting("daylight")}
              className={`rounded px-2 py-1 ${
                lighting === "daylight"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
              title="Daylight stage"
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLighting("softbox")}
              className={`rounded px-2 py-1 ${
                lighting === "softbox"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
              title="Studio softbox"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLighting("dark")}
              className={`rounded px-2 py-1 ${
                lighting === "dark"
                  ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
              title="Dark studio"
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
            <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" />
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`rounded px-2 py-1 font-medium ${
                autoRotate
                  ? "bg-[var(--accent-cobalt)] text-white"
                  : "hover:bg-[var(--surface-stone)]"
              }`}
            >
              {autoRotate ? "Orbiting" : "Paused"}
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="rounded px-2 py-1 hover:bg-[var(--surface-stone)]"
              title="Reset camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="rounded px-2 py-1 hover:bg-[var(--surface-stone)]"
              title="Toggle fullscreen 3D studio"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {!compact && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
          {activeHotspot ? (
            <div className="pointer-events-auto max-w-sm rounded-md border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)]/95 p-3.5 text-[var(--ink-carbon)] shadow-sm backdrop-blur-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold">{activeHotspot.label}</p>
                <button
                  type="button"
                  onClick={() => setActiveHotspot(null)}
                  className="text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
                {activeHotspot.detail}
              </p>
            </div>
          ) : (
            <p className="rounded-md bg-[var(--canvas-porcelain)]/85 px-2.5 py-1 text-xs text-[var(--ink-slate)]">
              Drag to orbit · Scroll to zoom · Click hotspot pins to inspect specs
            </p>
          )}

          <div className="pointer-events-auto flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)]/95 px-3 py-1.5 text-xs font-medium text-[var(--ink-carbon)] hover:border-[var(--ink-carbon)]">
              <Upload className="h-3.5 w-3.5" />
              Preview .glb
              <input
                type="file"
                accept=".glb,.gltf"
                onChange={handleGlbUpload}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowArModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ink-carbon)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-cobalt)]"
            >
              <Smartphone className="h-3.5 w-3.5" />
              View in AR
            </button>
          </div>
        </div>
      )}

      {showArModal && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas-porcelain)] p-5 text-[var(--ink-carbon)] shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold">AR Spatial Placement</h3>
                <p className="mt-1 text-xs text-[var(--ink-slate)]">
                  iOS Quick Look (.usdz) and Android WebXR Scene Viewer ready
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowArModal(false)}
                className="rounded p-1 text-[var(--ink-slate)] hover:bg-[var(--surface-stone)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-stone)] p-4 text-xs">
              <p className="font-medium">Scale: 1:1 True Dimensions</p>
              <p className="mt-1 text-[var(--ink-slate)]">{threeD.dimensionsCm}</p>
              <p className="mt-2 font-medium">Finish Selected</p>
              <p className="mt-0.5 text-[var(--ink-slate)]">{selectedFinish.name}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowArModal(false)}
              className="mt-4 w-full rounded-md bg-[var(--accent-cobalt)] px-4 py-2 text-sm font-medium text-white"
            >
              Close AR preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
