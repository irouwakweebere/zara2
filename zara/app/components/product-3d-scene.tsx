"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import productContours from "@/app/data/product-contours.json";

type ContourInfo = {
  index: number;
  width: number;
  height: number;
  points: number[][];
  edgeColor: string;
};
type Phase = "showing" | "disintegrating" | "entering";
type Product3DSceneProps = { productIndex: number; image: string; ratio: number; artHeight: number; phase: Phase };

const VIEW_HEIGHT = 10;
const contourByIndex = new Map((productContours as ContourInfo[]).map((item) => [item.index, item]));

function makeSoftShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(128, 64, 8, 128, 64, 124);
  gradient.addColorStop(0, "rgba(31, 15, 9, 0.34)");
  gradient.addColorStop(0.36, "rgba(31, 15, 9, 0.20)");
  gradient.addColorStop(1, "rgba(31, 15, 9, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function disposeMaterial(material: THREE.Material | THREE.Material[]) {
  const materials = Array.isArray(material) ? material : [material];
  materials.forEach((entry) => {
    const maybeMap = entry as THREE.Material & { map?: THREE.Texture | null };
    maybeMap.map?.dispose();
    entry.dispose();
  });
}

function setMaterialOpacity(material: THREE.Material | THREE.Material[], opacity: number) {
  const materials = Array.isArray(material) ? material : [material];
  materials.forEach((entry) => {
    const transparentMaterial = entry as THREE.Material & { opacity?: number };
    if (transparentMaterial.opacity !== undefined) transparentMaterial.opacity = opacity;
  });
}

export default function Product3DScene({ productIndex, image, ratio, artHeight, phase }: Product3DSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const shadowRef = useRef<THREE.Mesh | null>(null);
  const phaseRef = useRef(phase);
  const dimensionsRef = useRef({ ratio, artHeight });
  const reducedMotionRef = useRef(false);
  const dragRef = useRef<{ startX: number; baseYaw: number; pointerId: number } | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    phaseRef.current = phase;
    dimensionsRef.current = { ratio, artHeight };
  }, [phase, ratio, artHeight]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance", stencil: false });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "showcase-3d-canvas";
    renderer.domElement.setAttribute("aria-label", "Three-dimensional skincare product. Drag to turn it.");
    renderer.domElement.setAttribute("role", "img");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-8, 8, VIEW_HEIGHT / 2, -VIEW_HEIGHT / 2, 0.1, 100);
    camera.position.set(0, 4.95, 20);
    camera.lookAt(0, 2.95, 0);
    scene.add(new THREE.HemisphereLight(0xffefdc, 0x4b281c, 1.35));

    const warmKey = new THREE.DirectionalLight(0xffe0bd, 3.1);
    warmKey.position.set(-4.6, 10, 6.5);
    warmKey.castShadow = true;
    warmKey.shadow.mapSize.set(2048, 2048);
    warmKey.shadow.camera.left = -8;
    warmKey.shadow.camera.right = 8;
    warmKey.shadow.camera.top = 10;
    warmKey.shadow.camera.bottom = -3;
    warmKey.shadow.camera.near = 0.5;
    warmKey.shadow.camera.far = 35;
    warmKey.shadow.bias = -0.00022;
    warmKey.shadow.normalBias = 0.02;
    warmKey.shadow.radius = 4;
    warmKey.target.position.set(0, 2.2, 0);
    scene.add(warmKey, warmKey.target);
    const fill = new THREE.DirectionalLight(0xfff7ea, 1.05);
    fill.position.set(5, 4.2, 7);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffa16d, 1.8);
    rim.position.set(2.5, 6, -4);
    scene.add(rim);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x28130c, opacity: 0.34 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.015;
    ground.receiveShadow = true;
    scene.add(ground);
    const softTexture = makeSoftShadowTexture();
    if (softTexture) {
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.38), new THREE.MeshBasicMaterial({ map: softTexture, transparent: true, depthWrite: false, toneMapped: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0, 0.005, 0.08);
      scene.add(shadow);
      shadowRef.current = shadow;
    }

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const aspect = rect.width / rect.height;
      const halfHeight = VIEW_HEIGHT / 2;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      const model = modelRef.current;
      const shadow = shadowRef.current;
      if (model) {
        const dimensions = dimensionsRef.current;
        const baseHeight = (dimensions.artHeight / 768) * VIEW_HEIGHT;
        const fit = Math.min(1, (aspect * VIEW_HEIGHT * 0.86) / (dimensions.ratio * baseHeight));
        const fittedHeight = baseHeight * fit;
        model.scale.setScalar(fittedHeight);
        model.position.y = fittedHeight / 2;
        model.userData.baseY = fittedHeight / 2;
        model.userData.fittedHeight = fittedHeight;
        if (shadow) shadow.scale.set(dimensions.ratio * fittedHeight * 1.1, dimensions.ratio * fittedHeight * 0.38, 1);
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const pointerDown = (event: PointerEvent) => {
      if (!modelRef.current || event.button !== 0) return;
      dragRef.current = { startX: event.clientX, baseYaw: modelRef.current.rotation.y, pointerId: event.pointerId };
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = "grabbing";
    };
    const pointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      const model = modelRef.current;
      if (!drag || !model || drag.pointerId !== event.pointerId) return;
      model.rotation.y = THREE.MathUtils.clamp(drag.baseYaw + (event.clientX - drag.startX) * 0.008, -0.42, 0.42);
      model.userData.userRotated = true;
    };
    const pointerEnd = (event: PointerEvent) => {
      if (dragRef.current?.pointerId !== event.pointerId) return;
      dragRef.current = null;
      renderer.domElement.style.cursor = "grab";
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerEnd);
    renderer.domElement.addEventListener("pointercancel", pointerEnd);
    renderer.domElement.style.cursor = "grab";

    renderer.setAnimationLoop((time) => {
      const model = modelRef.current;
      const shadow = shadowRef.current;
      if (model) {
        const motion = model.userData.motion as "idle" | "enter" | "exit" | undefined;
        const start = Number(model.userData.motionStart ?? time);
        const baseY = Number(model.userData.baseY ?? model.position.y);
        const elapsed = time - start;
        if (motion === "enter") {
          const p = THREE.MathUtils.clamp(elapsed / 1050, 0, 1);
          const fall = (1 - p) * 8.3;
          const rebound = p > 0.78 ? Math.sin(((p - 0.78) / 0.22) * Math.PI) * (1 - p) * 3.2 : 0;
          model.position.y = baseY + fall + rebound;
          if (shadow) {
            const proximity = THREE.MathUtils.smoothstep(p, 0.55, 1);
            setMaterialOpacity(shadow.material, 0.12 + proximity * 0.45);
            shadow.scale.setScalar(0.72 + proximity * 0.28);
          }
          if (p >= 1) model.userData.motion = "idle";
        } else if (motion === "exit") {
          const p = THREE.MathUtils.clamp(elapsed / 560, 0, 1);
          model.position.y = baseY - p * 0.22;
          model.scale.setScalar(Number(model.userData.fittedHeight ?? model.scale.x) * (1 - p * 0.035));
          model.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
              const transparentMaterial = material as THREE.Material & { opacity?: number };
              if (transparentMaterial.opacity !== undefined) transparentMaterial.opacity = 1 - p;
            });
          });
          if (shadow) setMaterialOpacity(shadow.material, 0.57 * (1 - p));
        } else if (!reducedMotionRef.current && !model.userData.userRotated && !dragRef.current) {
          model.rotation.y = -0.11 + Math.sin(time * 0.00055) * 0.05;
        }
      }
      renderer.render(scene, camera);
    });
    const readyFrame = window.requestAnimationFrame(() => setWebglReady(true));
    return () => {
      window.cancelAnimationFrame(readyFrame);
      observer.disconnect();
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerEnd);
      renderer.domElement.removeEventListener("pointercancel", pointerEnd);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        disposeMaterial(object.material);
      });
      renderer.dispose();
      renderer.domElement.remove();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      modelRef.current = null;
      shadowRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const info = contourByIndex.get(productIndex);
    if (!info) return;
    const oldModel = modelRef.current;
    if (oldModel) {
      scene.remove(oldModel);
      oldModel.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        disposeMaterial(object.material);
      });
    }

    const shape = new THREE.Shape();
    info.points.forEach(([x, y], pointIndex) => {
      const nx = (x / info.width - 0.5) * (info.width / info.height);
      const ny = 0.5 - y / info.height;
      if (pointIndex === 0) shape.moveTo(nx, ny);
      else shape.lineTo(nx, ny);
    });
    shape.closePath();
    const thickness = 0.04;
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.006, bevelThickness: 0.012, curveSegments: 8 });
    geometry.computeVertexNormals();
    const sideMaterial = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(info.edgeColor), metalness: 0.08, roughness: 0.36, clearcoat: 0.48, clearcoatRoughness: 0.32, transparent: true, opacity: 1 });
    const shell = new THREE.Mesh(geometry, sideMaterial);
    shell.castShadow = true;
    shell.receiveShadow = true;
    const productGroup = new THREE.Group();
    productGroup.add(shell);
    productGroup.rotation.y = -0.075;

    const texture = new THREE.TextureLoader().load(image, (loadedTexture) => {
      loadedTexture.colorSpace = THREE.SRGBColorSpace;
      loadedTexture.anisotropy = rendererRef.current?.capabilities.getMaxAnisotropy() ?? 1;
      loadedTexture.needsUpdate = true;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    const faceMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 1 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(info.width / info.height, 1, 28, 1), faceMaterial);
    const positions = face.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const edge = Math.abs(x) / (info.width / info.height / 2);
      positions.setZ(i, 0.008 + Math.max(0, 1 - edge * edge) * 0.012);
    }
    face.geometry.computeVertexNormals();
    face.position.z = thickness + 0.016;
    face.castShadow = false;
    productGroup.add(face);

    const baseHeight = (artHeight / 768) * VIEW_HEIGHT;
    const rect = hostRef.current?.getBoundingClientRect();
    const aspect = rect && rect.height > 0 ? rect.width / rect.height : 1.6;
    const fit = Math.min(1, (aspect * VIEW_HEIGHT * 0.86) / (ratio * baseHeight));
    const fittedHeight = baseHeight * fit;
    productGroup.scale.setScalar(fittedHeight);
    productGroup.position.set(0, fittedHeight / 2, 0);
    productGroup.userData.baseY = fittedHeight / 2;
    productGroup.userData.fittedHeight = fittedHeight;
    productGroup.userData.motion = phaseRef.current === "entering" ? "enter" : "idle";
    productGroup.userData.motionStart = performance.now();
    modelRef.current = productGroup;
    scene.add(productGroup);
    const shadow = shadowRef.current;
    if (shadow) {
      shadow.scale.set(ratio * fittedHeight * 1.1, ratio * fittedHeight * 0.38, 1);
      setMaterialOpacity(shadow.material, phaseRef.current === "entering" ? 0.12 : 0.48);
      shadow.visible = true;
    }
    return () => {
      if (modelRef.current === productGroup) modelRef.current = null;
      scene.remove(productGroup);
      productGroup.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        disposeMaterial(object.material);
      });
    };
  }, [productIndex, image, ratio, artHeight]);

  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    if (reducedMotionRef.current) {
      model.userData.motion = "idle";
      model.userData.fittedHeight = model.scale.x;
      return;
    }
    if (phase === "entering") {
      model.userData.motion = "enter";
      model.userData.motionStart = performance.now();
      model.userData.fittedHeight = model.scale.x;
    } else if (phase === "disintegrating") {
      model.userData.motion = "exit";
      model.userData.motionStart = performance.now();
      model.userData.fittedHeight = model.scale.x;
    } else {
      model.userData.motion = "idle";
      model.userData.fittedHeight = model.scale.x;
    }
  }, [phase, image]);

  return (
    <div className="showcase-3d-host" ref={hostRef}>
      {!webglReady && (
        <Image className="showcase-3d-fallback" src={image} alt="" width={Math.max(1, Math.round(1000 * ratio))} height={1000} unoptimized aria-hidden="true" />
      )}
    </div>
  );
}
