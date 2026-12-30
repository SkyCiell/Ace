import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { worldState } from '../state/experienceStore';

const VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uVelocity;
  uniform float uPixelRatio;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vSeed = aSeed;
    vec3 p = position;
    p.x += sin(uTime * 0.28 + aSeed * 19.0 + p.z * 0.08) * 0.55;
    p.y += cos(uTime * 0.22 + aSeed * 13.0) * 0.45 + mod(uTime * (0.14 + aSeed * 0.12), 18.0) - 9.0;
    p.z += uVelocity * 1.45 * (0.4 + aSeed * 0.8);

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uPixelRatio * (130.0 / max(-mvPosition.z, 2.5));
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uProgress;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.08, d);

    // Shift particle color gradually along the four-suit journey
    vec3 cAce = mix(vec3(0.72, 0.47, 0.50), vec3(0.66, 0.54, 0.39), step(0.55, vSeed));
    vec3 cHearts = mix(vec3(0.65, 0.16, 0.20), vec3(0.84, 0.54, 0.56), vSeed);
    vec3 cSpades = mix(vec3(0.66, 0.65, 0.65), vec3(0.91, 0.87, 0.82), step(0.7, vSeed));
    vec3 cDiamonds = mix(vec3(0.66, 0.54, 0.39), vec3(0.94, 0.88, 0.77), vSeed);
    vec3 cClubs = mix(vec3(0.58, 0.36, 0.40), vec3(0.66, 0.54, 0.39), step(0.65, vSeed));

    vec3 col = cAce;
    col = mix(col, cHearts, smoothstep(0.14, 0.28, uProgress));
    col = mix(col, cSpades, smoothstep(0.38, 0.50, uProgress));
    col = mix(col, cDiamonds, smoothstep(0.60, 0.72, uProgress));
    col = mix(col, cClubs, smoothstep(0.82, 0.92, uProgress));

    float fade = smoothstep(42.0, 10.0, vDepth) * smoothstep(1.2, 4.0, vDepth);
    gl_FragColor = vec4(col, alpha * fade * 0.68);
  }
`;

export function DustParticles({ count = 900, dprCap = 1.5 }: { count?: number; dprCap?: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    let s = 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 32;
      positions[i * 3 + 1] = (rand() - 0.5) * 20;
      positions[i * 3 + 2] = 16 - rand() * 224;
      sizes[i] = 0.55 + rand() * 1.95;
      seeds[i] = rand();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return geo;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uProgress: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, dprCap) },
    }),
    [dprCap],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = worldState.reducedMotion ? 1.5 : state.clock.elapsedTime;
    matRef.current.uniforms.uVelocity.value = worldState.velocity;
    matRef.current.uniforms.uProgress.value = worldState.progress;
  });

  return (
    <points geometry={geometry} frustumCulled={false} matrixAutoUpdate={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
