import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import type { GraphicsQuality } from '../core/GameConfig';

interface PostEffectsProps {
  quality: GraphicsQuality;
  bloomIntensity: number;
  enableVignette: boolean;
}

export default function PostEffects({
  quality,
  bloomIntensity,
  enableVignette,
}: PostEffectsProps) {
  return (
    <EffectComposer
      multisampling={quality === 'high' ? 4 : 0}
      resolutionScale={quality === 'high' ? 1 : 0.75}
    >
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={0.85}
        luminanceSmoothing={0.28}
        mipmapBlur
        levels={quality === 'high' ? 6 : 4}
      />
      {enableVignette ? <Vignette eskil={false} offset={0.22} darkness={0.44} /> : <></>}
    </EffectComposer>
  );
}
