import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { useRef } from 'react';
import * as THREE from 'three';
import ParticleBuddha from './ParticleBuddha.jsx';

export default function HeroScene({ controls, modelUrl }) {
  const orbitRef = useRef(null);

  return (
    <div className="scene-wrap">
      <Canvas
        camera={{ position: [0, 0.32, 4.8], fov: 38, near: 0.1, far: 40 }}
        dpr={[1, window.matchMedia('(max-width: 760px)').matches ? 1 : 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.35;
        }}
      >
        <color attach="background" args={['#070706']} />
        <fog attach="fog" args={['#080706', 9, 18]} />
        <ambientLight intensity={0.95} />
        <hemisphereLight args={['#b69b68', '#100d08', 0.85]} />
        <directionalLight position={[-2.6, 4.8, 2.8]} intensity={2.55} color="#f0cf92" />
        <pointLight position={[1.8, 2.4, 3.6]} intensity={3.4} color="#d8a35c" distance={10} />
        <pointLight position={[-1.8, 1.2, 3.2]} intensity={2.1} color="#fff0c8" distance={8} />

        <ParticleBuddha modelUrl={modelUrl} controls={controls} orbitRef={orbitRef} />
        <Environment preset="warehouse" environmentIntensity={0.72} />
        <OrbitControls
          ref={orbitRef}
          enableZoom
          enableRotate
          enablePan
          enableDamping
          dampingFactor={0.06}
          minDistance={0.8}
          maxDistance={8}
          minPolarAngle={0.05}
          maxPolarAngle={Math.PI - 0.05}
          rotateSpeed={0.82}
          zoomSpeed={0.9}
          panSpeed={0.62}
          target={[0, 0, 0]}
          makeDefault
        />
      </Canvas>
      <div className="vignette" />
    </div>
  );
}
