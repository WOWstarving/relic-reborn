import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

const PARTICLE_COUNT = 42000;
const tmpColor = new THREE.Color();
const goldA = new THREE.Color('#8c6428');
const goldB = new THREE.Color('#d9a84e');
const goldC = new THREE.Color('#ffce73');
function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

function seededRandom(index, salt) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function createScatterStarts(count) {
  const starts = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const id = i * 3;
    const radius = 2.6 + seededRandom(i, 1) * 3.1;
    const angle = seededRandom(i, 2) * Math.PI * 2;
    starts[id] = Math.cos(angle) * radius;
    starts[id + 1] = (seededRandom(i, 3) - 0.46) * 3.9;
    starts[id + 2] = Math.sin(angle) * radius - 0.7;
  }

  return starts;
}

function createParticleTexture() {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.36, 'rgba(255,255,255,0.86)');
  gradient.addColorStop(0.72, 'rgba(255,255,255,0.22)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFallbackTargets(count) {
  const targets = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const id = i * 3;
    const v = Math.random();
    const angle = Math.random() * Math.PI * 2;
    let x;
    let y;
    let z;

    if (v < 0.68) {
      y = THREE.MathUtils.lerp(-1.35, 0.64, Math.random());
      const width = THREE.MathUtils.lerp(0.34, 0.94, clamp01((0.64 - y) / 1.99));
      const r = width * Math.sqrt(Math.random());
      x = Math.cos(angle) * r;
      z = Math.sin(angle) * r * 0.36;
    } else if (v < 0.86) {
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.4 + Math.random() * 0.08;
      x = Math.sin(phi) * Math.cos(angle) * r;
      y = 0.92 + Math.cos(phi) * r;
      z = Math.sin(phi) * Math.sin(angle) * r * 0.76;
    } else {
      y = -1.55 + Math.random() * 0.28;
      x = (Math.random() - 0.5) * 2.15;
      z = (Math.random() - 0.5) * 0.54;
    }

    targets[id] = x;
    targets[id + 1] = y;
    targets[id + 2] = z;
    normals[id] = x;
    normals[id + 1] = y * 0.35 + 0.2;
    normals[id + 2] = z;
  }

  return { targets, normals };
}

function findSampleMesh(scene) {
  let best = null;
  scene.traverse((child) => {
    if (child.isMesh && child.geometry?.attributes?.position) {
      if (!best || child.geometry.attributes.position.count > best.geometry.attributes.position.count) {
        best = child;
      }
    }
  });
  return best;
}

function getSamplingTransform(scene) {
  const mesh = findSampleMesh(scene);
  if (!mesh) return null;

  scene.updateWorldMatrix(true, true);
  const source = mesh.clone(false);
  source.geometry = mesh.geometry.clone();
  source.updateWorldMatrix(true, false);
  source.geometry.applyMatrix4(source.matrixWorld);
  source.geometry.computeBoundingBox();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  source.geometry.boundingBox.getCenter(center);
  source.geometry.boundingBox.getSize(size);
  const scale = 2.9 / Math.max(size.x, size.y, size.z);
  source.geometry.dispose();

  return { mesh, center, scale };
}

function sampleModelSurface(scene, count) {
  const transform = getSamplingTransform(scene);
  if (!transform) return null;

  const { mesh, center, scale } = transform;
  scene.updateWorldMatrix(true, true);
  const source = mesh.clone(false);
  source.geometry = mesh.geometry.clone();
  source.updateWorldMatrix(true, false);
  source.geometry.applyMatrix4(source.matrixWorld);
  source.geometry.translate(-center.x, -center.y, -center.z);
  source.geometry.scale(scale, scale, scale);
  source.geometry.rotateY(Math.PI);
  source.geometry.translate(0, -0.22, 0);
  source.geometry.computeVertexNormals();

  const sampler = new MeshSurfaceSampler(source).build();
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const targets = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    sampler.sample(position, normal);
    const id = i * 3;
    targets[id] = position.x;
    targets[id + 1] = position.y;
    targets[id + 2] = position.z;
    normals[id] = normal.x;
    normals[id + 1] = normal.y;
    normals[id + 2] = normal.z;
  }

  source.geometry.dispose();
  console.log('particle count', count);
  console.log('using mesh', mesh.name || '(unnamed mesh)');
  return { targets, normals };
}

function patchRestoreMaterial(material) {
  const source = Array.isArray(material) ? material[0] : material;
  const hasMap = Boolean(source?.map);
  const color = hasMap
    ? new THREE.Color('#f2e1c4')
    : source?.color
      ? source.color.clone().multiplyScalar(2.2)
      : new THREE.Color('#c49a62');
  const restored = new THREE.MeshBasicMaterial({
    map: source?.map || null,
    color,
    side: THREE.DoubleSide,
    transparent: false,
    opacity: 1,
    depthWrite: true,
    toneMapped: false,
  });
  if (restored.map) {
    restored.map.colorSpace = THREE.SRGBColorSpace;
    restored.map.needsUpdate = true;
  }
  return restored;
}

function getSceneDisplayTransform(scene) {
  scene.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(scene);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  return {
    center,
    scale: 2.9 / Math.max(size.x, size.y, size.z),
  };
}

function transformGeometryForDisplay(geometry, matrixWorld, transform) {
  const cloned = geometry.clone();
  cloned.applyMatrix4(matrixWorld);
  cloned.translate(-transform.center.x, -transform.center.y, -transform.center.z);
  cloned.scale(transform.scale, transform.scale, transform.scale);
  cloned.rotateY(Math.PI);
  cloned.translate(0, -0.22, 0);
  cloned.computeVertexNormals();
  return cloned;
}

function createRestoreModel(scene) {
  const transform = getSceneDisplayTransform(scene);
  const group = new THREE.Group();
  scene.updateWorldMatrix(true, true);

  scene.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return;
    child.updateWorldMatrix(true, false);
    const geometry = transformGeometryForDisplay(child.geometry, child.matrixWorld, transform);
    const material = Array.isArray(child.material)
      ? child.material.map((entry) => patchRestoreMaterial(entry))
      : patchRestoreMaterial(child.material);
    const restored = new THREE.Mesh(geometry, material);
    restored.castShadow = false;
    restored.receiveShadow = false;
    restored.renderOrder = 1;
    group.add(restored);
  });

  return group;
}

function createWireframeModel(scene) {
  const transform = getSceneDisplayTransform(scene);
  const group = new THREE.Group();
  const material = new THREE.LineBasicMaterial({
    color: '#9edfff',
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  scene.updateWorldMatrix(true, true);
  scene.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return;
    child.updateWorldMatrix(true, false);
    const geometry = transformGeometryForDisplay(child.geometry, child.matrixWorld, transform);
    const wireframe = new THREE.WireframeGeometry(geometry);
    const lines = new THREE.LineSegments(wireframe, material);
    lines.renderOrder = 3;
    group.add(lines);
    geometry.dispose();
  });

  return group;
}

const gltfCache = new Map();

function useOptionalGLTF(url) {
  const [scene, setScene] = useState(null);

  useEffect(() => {
    let alive = true;
    if (gltfCache.has(url)) {
      setScene(gltfCache.get(url).clone(true));
      return () => {
        alive = false;
      };
    }
    import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          gltfCache.set(url, gltf.scene);
          if (alive) setScene(gltf.scene.clone(true));
        },
        undefined,
        () => alive && setScene(null),
      );
    });
    return () => {
      alive = false;
    };
  }, [url]);

  return scene;
}

export default function ParticleBuddha({ modelUrl, controls }) {
  const pointsRef = useRef(null);
  const materialRef = useRef(null);
  const restoreRef = useRef(null);
  const wireRef = useRef(null);
  const mouse = useRef(new THREE.Vector2());
  const transitionStart = useRef(0);
  const transitionPhase = useRef('gather');
  const pendingModelUrl = useRef(null);
  const autoRotation = useRef(new THREE.Vector3());
  const autoOffset = useRef(new THREE.Vector3(0, -0.04, 0));
  const [activeModelUrl, setActiveModelUrl] = useState(modelUrl);
  const scene = useOptionalGLTF(activeModelUrl);

  useEffect(() => {
    if (modelUrl === activeModelUrl) return;
    pendingModelUrl.current = modelUrl;
    transitionPhase.current = 'scatter';
    transitionStart.current = -1;
  }, [modelUrl, activeModelUrl]);

  const scatterStarts = useMemo(() => createScatterStarts(PARTICLE_COUNT), []);

  const data = useMemo(() => {
    const sampled = scene ? sampleModelSurface(scene, PARTICLE_COUNT) : null;
    const { targets, normals } = sampled || createFallbackTargets(PARTICLE_COUNT);
    const starts = scatterStarts;
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const seeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const id = i * 3;
      seeds[i] = seededRandom(i, 4);

      tmpColor.copy(goldA).lerp(goldB, seededRandom(i, 5)).lerp(goldC, seededRandom(i, 6) * 0.32);
      colors[id] = tmpColor.r;
      colors[id + 1] = tmpColor.g;
      colors[id + 2] = tmpColor.b;
    }

    return { starts, targets, normals, colors, seeds };
  }, [scene, scatterStarts]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.starts.slice(), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    return geo;
  }, [data]);

  const particleTexture = useMemo(() => createParticleTexture(), []);

  const samplingTransform = useMemo(() => (scene ? getSamplingTransform(scene) : null), [scene]);

  const restoreModel = useMemo(() => {
    if (!scene) return null;
    return createRestoreModel(scene);
  }, [scene]);

  const wireModel = useMemo(() => {
    if (!scene) return null;
    return createWireframeModel(scene);
  }, [scene]);

  useEffect(() => {
    const handlePointer = (event) => {
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', handlePointer);
    return () => window.removeEventListener('pointermove', handlePointer);
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => particleTexture.dispose(), [particleTexture]);
  useEffect(() => {
    transitionPhase.current = 'gather';
    transitionStart.current = -1;
  }, [data, controls?.resetKey]);

  useFrame(({ clock }, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    const time = clock.elapsedTime;
    if (transitionStart.current < 0) {
      transitionStart.current = time;
    }
    const positions = points.geometry.attributes.position.array;
    const transitionTime = time - transitionStart.current;
    const progress = easeInOut(clamp01(transitionTime * 0.72));
    const gather = transitionPhase.current === 'scatter' ? 1 - progress : progress;

    if (transitionPhase.current === 'scatter' && progress >= 0.995 && pendingModelUrl.current) {
      const nextUrl = pendingModelUrl.current;
      pendingModelUrl.current = null;
      positions.set(data.starts);
      points.geometry.attributes.position.needsUpdate = true;
      setActiveModelUrl(nextUrl);
      return;
    }

    if (transitionPhase.current === 'gather' && progress >= 0.995) {
      transitionPhase.current = 'stable';
    }

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const id = i * 3;
      const tx = data.targets[id];
      const ty = data.targets[id + 1];
      const tz = data.targets[id + 2];
      const sx = data.starts[id];
      const sy = data.starts[id + 1];
      const sz = data.starts[id + 2];
      const seed = data.seeds[i];
      const wave = Math.sin(time * (0.8 + seed * 0.5) + seed * 40) * 0.018;
      const shimmer = Math.sin((ty + 1.8) * 8.0 - time * 1.6) * 0.012;
      const hover = Math.sin(tx * 2.1 + time) * Math.cos(ty * 2.8 - time * 0.8);
      const mx = mouse.current.x * 0.055 * hover;
      const my = mouse.current.y * 0.024 * hover;

      positions[id] = THREE.MathUtils.lerp(sx, tx + mx + data.normals[id] * (wave + shimmer), gather);
      positions[id + 1] = THREE.MathUtils.lerp(sy, ty + my + data.normals[id + 1] * wave, gather);
      positions[id + 2] = THREE.MathUtils.lerp(sz, tz + data.normals[id + 2] * (wave + shimmer), gather);
    }

    points.geometry.attributes.position.needsUpdate = true;

    if (controls?.autoSpin) {
      const speed = 0.72 * delta * controls.autoSpin.direction;
      autoRotation.current[controls.autoSpin.axis] += speed;
    }

    if (controls?.autoMove) {
      const speed = 0.72 * delta * controls.autoMove.direction;
      autoOffset.current[controls.autoMove.axis] += speed;
      autoOffset.current.x = THREE.MathUtils.clamp(autoOffset.current.x, -2.2, 2.2);
      autoOffset.current.y = THREE.MathUtils.clamp(autoOffset.current.y, -1.8, 1.8);
    }

    points.position.copy(autoOffset.current);
    points.rotation.x = autoRotation.current.x + Math.sin(time * 0.08) * 0.018;
    points.rotation.y = autoRotation.current.y + Math.sin(time * 0.12) * 0.1;
    points.rotation.z = autoRotation.current.z;

    if (materialRef.current) {
      materialRef.current.opacity = 0.92;
      materialRef.current.size = 0.026;
    }

    const restoreMode = controls?.viewMode === 'Restore Brush';
    const xrayMode = controls?.viewMode === 'X-Ray Mesh';
    const particleMode = controls?.viewMode === 'Particle Relic' || !controls?.viewMode;

    points.visible = particleMode;

    if (restoreRef.current) {
      restoreRef.current.visible = restoreMode;
      restoreRef.current.position.copy(autoOffset.current);
      restoreRef.current.rotation.copy(points.rotation);
    }

    if (wireRef.current) {
      wireRef.current.visible = xrayMode;
      wireRef.current.position.copy(autoOffset.current);
      wireRef.current.rotation.copy(points.rotation);
    }
  });

  return (
    <group>
      {restoreModel && (
        <primitive
          ref={restoreRef}
          object={restoreModel}
          visible={false}
        />
      )}
      {wireModel && <primitive ref={wireRef} object={wireModel} visible={false} />}
      <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
        <pointsMaterial
          ref={materialRef}
          map={particleTexture}
          vertexColors
          size={0.026}
          sizeAttenuation
          transparent
          opacity={0.92}
          alphaTest={0.01}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
