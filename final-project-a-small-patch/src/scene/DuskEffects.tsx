import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const NO_RAYCAST = () => undefined;

/** One linear HDR chain, one output transform, using the existing demand loop. */
export function DuskCompositor() {
  const { gl, scene, camera, size, invalidate } = useThree();
  const chain = useRef<EffectComposer | null>(null);
  const failed = useRef(false);
  useEffect(() => {
    failed.current = false;
    // UnrealBloomPass uses half-float targets. Devices without renderable
    // float buffers retain the fully usable directly rendered garden.
    if (!gl.extensions.has("EXT_color_buffer_float")) return;
    let composer: EffectComposer | null = null;
    try {
      composer = new EffectComposer(gl);
      composer.setPixelRatio(
        Math.min(gl.getPixelRatio(), window.innerWidth < 700 ? 1 : 1.25),
      );
      const dimensions = gl.getSize(new THREE.Vector2());
      composer.setSize(dimensions.x, dimensions.y);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(dimensions, 0.32, 0.58, 1.05));
      composer.addPass(new OutputPass());
      gl.initRenderTarget(composer.renderTarget1);
      gl.setRenderTarget(composer.renderTarget1);
      const context = gl.getContext();
      const complete =
        context.checkFramebufferStatus(context.FRAMEBUFFER) ===
        context.FRAMEBUFFER_COMPLETE;
      gl.setRenderTarget(null);
      if (!complete) throw new Error("HDR target unavailable");
      chain.current = composer;
      invalidate();
    } catch {
      composer?.passes.forEach((pass) => pass.dispose());
      composer?.dispose();
      composer = null;
      gl.setRenderTarget(null);
      failed.current = true;
    }
    return () => {
      chain.current = null;
      composer?.passes.forEach((pass) => pass.dispose());
      composer?.dispose();
    };
  }, [gl, scene, camera, invalidate]);
  useEffect(() => {
    if (chain.current) {
      chain.current.setPixelRatio(
        Math.min(gl.getPixelRatio(), window.innerWidth < 700 ? 1 : 1.25),
      );
      chain.current.setSize(size.width, size.height);
      invalidate();
    }
  }, [size.width, size.height, gl, invalidate]);
  useFrame((_, delta) => {
    if (chain.current && !failed.current) {
      try {
        chain.current.render(delta);
        return;
      } catch {
        failed.current = true;
      }
    }
    gl.setRenderTarget(null);
    gl.autoClear = true;
    gl.render(scene, camera);
  }, 1);
  return null;
}

export function Fireflies({ motion }: { motion: boolean }) {
  const { gl } = useThree();
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 700px)").matches,
  );
  const material = useRef<THREE.ShaderMaterial>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const change = () => setMobile(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const geometry = useMemo(() => {
    const count = mobile ? 48 : 160;
    let state = 17031;
    const random = () => {
      state = (Math.imul(1664525, state) + 1013904223) | 0;
      return (state >>> 0) / 4294967296;
    };
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let index = 0; index < count; index++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random());
      positions[index * 3] = Math.cos(angle) * radius * 2.85;
      positions[index * 3 + 1] = 0.1 + Math.pow(random(), 0.7) * 1.8;
      positions[index * 3 + 2] = Math.sin(angle) * radius * 1.9 - 0.22;
      phases[index] = random() * Math.PI * 2;
      sizes[index] = 2.1 + Math.pow(random(), 3) * 4.5;
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    result.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    result.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    return result;
  }, [mobile]);
  const uniforms = useMemo(
    () => ({
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: { value: 0 },
      uDpr: { value: Math.min(gl.getPixelRatio(), 1.5) },
    }),
    [gl],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, delta) => {
    if (motion && material.current)
      material.current.uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <points geometry={geometry} raycast={NO_RAYCAST} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog
        vertexShader={`
        uniform float uTime;
        uniform float uDpr;
        attribute float aPhase;
        attribute float aSize;
        varying float vGlow;
        #include <fog_pars_vertex>
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.37 + aPhase) * 0.13;
          p.y += sin(uTime * 0.51 + aPhase * 2.0) * 0.095;
          p.z += cos(uTime * 0.29 + aPhase) * 0.10;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = clamp(aSize * uDpr * 8.0 / -mvPosition.z, 1.5, 9.0);
          vGlow = 0.62 + 0.38 * sin(uTime * 0.7 + aPhase);
          #include <fog_vertex>
        }`}
        fragmentShader={`
        varying float vGlow;
        #include <fog_pars_fragment>
        void main() {
          float distanceToCenter = length(gl_PointCoord - vec2(0.5));
          float halo = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
          float core = 1.0 - smoothstep(0.0, 0.13, distanceToCenter);
          gl_FragColor = vec4(vec3(1.9, 1.25, 0.35) * (0.5 + core * 1.8), halo * halo * vGlow * 0.72);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`}
      />
    </points>
  );
}
