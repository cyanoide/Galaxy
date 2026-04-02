import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// =========================================================
// SHADER : EVAN WALLACE + PERSPECTIVE SIMULÉE
// =========================================================

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // TECHNIQUE DU FIX : On colle le plan sur l'écran (Clip Space)
    // Impossible d'avoir un écran noir ou de rater la caméra
    gl_Position = vec4(position.xy, 0.0, 1.0); 
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  
  #define MAX_WAVES 10
  uniform vec2 uWavePos[MAX_WAVES];
  uniform float uWaveTime[MAX_WAVES];

  varying vec2 vUv;

  // --- 1. PERSPECTIVE ARTIFICIELLE ---
  // Cette fonction tord les UVs pour donner l'impression de 3D
  // sur un plan qui est techniquement plat (pour que le clic marche)
  vec2 getPerspectiveUV(vec2 uv) {
      vec2 p = uv * 2.0 - 1.0; // Centrer (-1 à 1)
      
      // Simulation d'horizon : on écrase le haut
      p.x *= 1.0 + p.y * 0.3; 
      p.y = (p.y + 0.5) * 0.8; // Inclinaison
      
      return p * 0.5 + 0.5; // Retour en 0..1
  }

  // --- 2. FOND PISCINE (Carreaux) ---
  vec3 getPoolTiles(vec2 uv) {
      vec2 st = uv * 12.0; // Zoom sur les carreaux
      vec2 grid = step(0.05, fract(st));
      float isTile = grid.x * grid.y;
      
      vec3 tileColor = vec3(0.0, 0.4, 0.8); // Bleu profond
      vec3 groutColor = vec3(0.95);         // Joints blancs
      
      // Ombre portée interne (Faux volume)
      float shadow = smoothstep(0.0, 0.15, length(fract(st)-0.5));
      tileColor *= 0.7 + shadow * 0.3;

      return mix(groutColor, tileColor, isTile);
  }

  // --- 3. HAUTEUR DE L'EAU (Mouvement + Clics) ---
  float waterHeight(vec2 p) {
      float h = 0.0;
      float t = uTime * 1.5;

      // A. Mouvement permanent (Houle organique)
      h += sin(p.x * 6.0 + t * 0.8) * 0.015;
      h += cos(p.y * 5.0 + t * 0.6) * 0.015;
      h += sin(length(p) * 3.0 - t) * 0.01; // Ondulation globale

      // B. Ondes des clics
      for(int i = 0; i < MAX_WAVES; i++) {
          float tWave = uTime - uWaveTime[i];
          if(tWave > 0.0 && tWave < 4.0) {
              float d = distance(p, uWavePos[i]);
              
              // Propagation
              float speed = 0.4;
              float radius = tWave * speed;
              float width = 0.15;
              
              float diff = d - radius;
              
              if(abs(diff) < width) {
                  // Forme de la vague (Sinus)
                  float wave = cos(diff / width * 3.14159);
                  float decay = exp(-tWave * 1.0);
                  
                  // Hauteur
                  h += wave * decay * 0.04;
              }
          }
      }
      return h;
  }

  void main() {
    // Correction Ratio
    float aspect = uResolution.x / uResolution.y;
    vec2 flatUV = vUv;
    flatUV.x *= aspect; // Pour que les ondes soient rondes au clic

    // UV pour le visuel (avec perspective)
    vec2 perspUV = vUv;
    perspUV.y = mix(perspUV.y, perspUV.y * 1.5 - 0.2, 0.5); // Torsion trapézoïdale légère
    perspUV.x *= aspect; // Ratio

    // --- 4. CALCUL NORMALES (PENTE) ---
    vec2 e = vec2(0.01, 0.0);
    float h = waterHeight(flatUV); // On utilise flatUV pour la physique (alignement clic)
    float hX = waterHeight(flatUV + e.xy);
    float hY = waterHeight(flatUV + e.yx);
    
    vec3 normal = normalize(vec3(h - hX, h - hY, 0.02));

    // --- 5. RÉFRACTION ---
    // On tord les carreaux du fond selon la normale de l'eau
    vec2 refractedUV = perspUV + normal.xy * 0.08;
    vec3 color = getPoolTiles(refractedUV);

    // --- 6. LUMIÈRE & ARC-EN-CIEL (DISPERSION) ---
    vec3 lightDir = normalize(vec3(-0.5, 0.8, 0.5));
    
    // ROUGE
    float r = pow(max(dot(normal, lightDir), 0.0), 60.0);
    // VERT (Décalé)
    vec3 normG = normalize(normal + vec3(0.02, 0.02, 0.0));
    float g = pow(max(dot(normG, lightDir), 0.0), 60.0);
    // BLEU (Décalé)
    vec3 normB = normalize(normal + vec3(0.04, 0.04, 0.0));
    float b = pow(max(dot(normB, lightDir), 0.0), 60.0);

    vec3 rainbow = vec3(r, g, b);

    // --- MÉLANGE FINAL ---
    
    // Profondeur (Creux plus sombres)
    color *= 0.8 + h * 3.0; 
    
    // Ajout de l'arc-en-ciel (Additif - effet néon)
    color += rainbow * 2.5;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// =========================================================
// LOGIQUE REACT (LE FIX "HTML CLICK")
// =========================================================

function WaterManager({ clickSignal }) {
    const meshRef = useRef();
    const { size } = useThree();
    const wavesRef = useRef([]);
    const MAX_WAVES_JS = 10;

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(size.width, size.height) },
        uWavePos: { value: Array.from({ length: MAX_WAVES_JS }, () => new THREE.Vector2(-10, -10)) },
        uWaveTime: { value: new Array(MAX_WAVES_JS).fill(-100.0) }
    }), []);

    useEffect(() => {
        if (meshRef.current) meshRef.current.material.uniforms.uResolution.value.set(size.width, size.height);
    }, [size]);

    useFrame((state) => {
        if (!meshRef.current) return;
        meshRef.current.material.uniforms.uTime.value = state.clock.elapsedTime;

        if (clickSignal.current.trigger) {
            // --- CONVERSION "LE FIX" ---
            // On convertit le clic HTML (0..1) en espace Shader pour qu'il tombe pile sous la souris
            const aspect = size.width / size.height;

            // Calcul identique à "flatUV" dans le shader
            // X doit être étiré par le ratio, Y reste 0..1
            const x = clickSignal.current.x * aspect;
            const y = 1.0 - clickSignal.current.y; // Inversion Y standard

            wavesRef.current.push({
                x: x,
                y: y,
                time: state.clock.elapsedTime
            });

            if (wavesRef.current.length > MAX_WAVES_JS) wavesRef.current.shift();
            clickSignal.current.trigger = false;

            // Envoi au shader
            for (let i = 0; i < MAX_WAVES_JS; i++) {
                const index = wavesRef.current.length - 1 - i;
                if (index >= 0) {
                    const w = wavesRef.current[index];
                    meshRef.current.material.uniforms.uWavePos.value[i].set(w.x, w.y);
                    meshRef.current.material.uniforms.uWaveTime.value[i] = w.time;
                } else {
                    meshRef.current.material.uniforms.uWaveTime.value[i] = -100.0;
                }
            }
        }
    });

    return (
        <mesh ref={meshRef}>
            {/* Plan 2x2 qui couvre tout l'écran via le vertex shader */}
            <planeGeometry args={[2, 2]} />
            <shaderMaterial
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                depthWrite={false}
                depthTest={false}
            />
        </mesh>
    );
}

export default function RainbowWaterView() {
    const clickSignal = useRef({ x: 0.5, y: 0.5, trigger: false });

    return (
        // LA DIV QUI SAUVE TOUT : Clic HTML natif
        <div
            style={{ width: '100vw', height: '100vh', background: '#000', cursor: 'pointer' }}
            onClick={(e) => {
                const x = e.clientX / window.innerWidth;
                const y = e.clientY / window.innerHeight; // On passe brut, on inverse dans le manager
                clickSignal.current = { x, y, trigger: true };
            }}
        >
            <Canvas dpr={[1, 1.5]}>
                <WaterManager clickSignal={clickSignal} />
            </Canvas>

            <div style={{ position: 'absolute', bottom: 40, width: '100%', textAlign: 'center', color: 'rgba(255,255,255,0.8)', pointerEvents: 'none', fontFamily: 'sans-serif', letterSpacing: '2px', textShadow: '0 2px 5px rgba(0,0,0,0.5)' }}>
                EVAN WALLACE x FIX HTML
            </div>
        </div>
    );
}