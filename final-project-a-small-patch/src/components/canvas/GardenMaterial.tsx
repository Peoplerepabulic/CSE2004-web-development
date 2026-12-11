import { useCallback, useMemo, useRef } from "react";
import type { ThreeElements } from "@react-three/fiber";
import type { MeshStandardMaterial } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { getBrushTexture } from "./magicPalette";

type Role = "prop" | "stone" | "rock" | "ground" | "foliage" | "plant" | "cypress" | "glass" | "crystal" | "flower";
type Props = ThreeElements["meshStandardMaterial"] & { role?: Role };
/** A uniform-only visual layer. Original colors/maps are never mutated or saved. */
export default function GardenMaterial({ role = "prop", ...props }: Props) {
  const magic = useGardenStore((state) => state.magicMode);
  const mode = useRef({ value: 0 });
  mode.current.value = magic ? 1 : 0;
  const texture = useMemo(() => role === "ground" ? getBrushTexture() : null, [role]);
  const compile = useCallback<MeshStandardMaterial["onBeforeCompile"]>((shader) => {
    shader.uniforms.uGardenMagic = mode.current;
    if (texture) shader.uniforms.uGardenBrush = { value: texture };
    shader.vertexShader = "varying vec2 vGardenUV; varying float vGardenHeight;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGardenHeight = position.y;\nvGardenUV = position.xz * vec2(0.0909, 0.125) + 0.5;");
    shader.fragmentShader = `uniform float uGardenMagic; varying vec2 vGardenUV; varying float vGardenHeight; ${texture ? "uniform sampler2D uGardenBrush;" : ""}\n` + shader.fragmentShader;
    const surface = role === "ground" ? "texture2D(uGardenBrush, vGardenUV).rgb"
      : role === "cypress" ? "mix(vec3(.004,.017,.023), vec3(.018,.065,.072), lightness)"
      : role === "foliage" || role === "plant" ? "mix(vec3(.012,.043,.19), vec3(.105,.115,.48), lightness)"
      : role === "rock" ? "mix(vec3(.012,.025,.075), vec3(.10,.17,.29), lightness) * (.73 + .27 * smoothstep(-3.4, .4, vGardenHeight)) * (.91 + .09 * sin(vGardenHeight * 7.))"
      : role === "stone" ? "mix(vec3(.045,.075,.13), vec3(.18,.26,.37), lightness) * (.86 + .14 * sin(vGardenHeight * 9.))"
      : role === "glass" ? "vec3(.34,.22,.055)"
      : "mix(vec3(.016,.033,.09), vec3(.22,.32,.48), lightness)";
    const bloom = role === "plant"
      ? "step(.24, max(original.r, original.b)) * max(step(original.g * 1.19, original.r), step(original.g * 1.18, original.b))"
      : role === "flower" || role === "crystal" ? "1.0" : "0.0";
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      float gardenGlow = 0.0;
      if (uGardenMagic > .5) {
        vec3 original = diffuseColor.rgb;
        float lightness = clamp(dot(original, vec3(.28,.55,.17)) * 1.45 + .12, 0., 1.);
        gardenGlow = ${bloom};
        diffuseColor.rgb = mix(${surface}, vec3(.888,.54,.03), gardenGlow);
      }
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      if (uGardenMagic > .5) {
        totalEmissiveRadiance += vec3(.888,.54,.03) * gardenGlow * .38;
        ${role === "glass" ? "totalEmissiveRadiance += vec3(.95,.48,.025) * 1.2;" : ""}
        ${role === "ground" ? "totalEmissiveRadiance += diffuseColor.rgb * .12;" : ""}
      }
    `);
  }, [role, texture]);
  return <meshStandardMaterial {...props} onBeforeCompile={compile}
    customProgramCacheKey={() => `garden-magic-${role}-v2`} />;
}
