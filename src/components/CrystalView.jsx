import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, ContactShadows, useGLTF } from '@react-three/drei';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as THREE from 'three';
import { useSpring, animated, config } from '@react-spring/three';

// ==========================================
// 1. DONNÉES
// ==========================================
const CRYSTAL_DATA = [
    { id: 'github', label: "GITHUB", url: "https://github.com/cyanoide", color: "#888888" },
    { id: 'youtube', label: "YOUTUBE", url: "https://www.youtube.com/@oxytyramine", color: "#ff0000" },
    { id: 'instagram', label: "INSTAGRAM", url: "https://www.instagram.com/constantin.mrr/", color: "#d62976" },
    { id: 'x', label: "X (TWITTER)", url: "https://x.com/cyanoide", color: "#1a1a1a" },
    { id: 'five', label: "FIVE", url: "https://cyanoide.github.io/DashboardQualityFIVE/", color: "#b0b0b0" },
    { id: 'ratp', label: "RATP RER", url: "https://cyanoide.github.io/ratprer/", color: "#0055c8" },
    { id: 'looper', label: "LOOPER MUSIC", url: "https://loopermusic.streamlit.app/", color: "#ffd700" },
    { id: 'soundcloud', label: "SOUNDCLOUD", url: "https://soundcloud.com/cyanoide", color: "#ff5500" },
    { id: 'life', label: "LIFE TRACKER", url: "https://cyanoide.github.io/Life-Tracker/", color: "#a855f7" },
    { id: 'camera', label: "CAMERA MAP", url: "https://cyanoide.github.io/CameraMap/", color: "#ec4899" },
    { id: 'mail', label: "CONTACT ME", url: "mailto:constantin.moreira@gmail.com", color: "#00ff6a" },
    { id: 'pattern', label: "Pattern Maker", url: "https://cyanoide.github.io/PatternMaker/", color: "#867c7cff" }
];

// ==========================================
// 2. SON (CORRIGÉ : Singleton Pattern)
// ==========================================

// On déclare la variable à l'extérieur pour qu'elle soit unique
let audioCtx = null;

const playCrystalSound = () => {
    // 1. Initialisation unique
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    // 2. Si le contexte est suspendu (sécurité navigateur), on le relance
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.type = 'sine';
    // Fréquence aléatoire
    osc.frequency.setValueAtTime(1800 + Math.random() * 300, audioCtx.currentTime);

    // Enveloppe de volume
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.8);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.8);

    // Nettoyage des nœuds après lecture (garbage collection)
    setTimeout(() => {
        osc.disconnect();
        gain.disconnect();
    }, 1000);
};

// ==========================================
// 3. CRISTAL INDIVIDUEL
// ==========================================
function CrystalItem({ data, index, activeIndex, geometry }) {
    const meshRef = useRef();
    const isActive = index === activeIndex;

    const total = CRYSTAL_DATA.length;
    const centerIndex = Math.floor(total / 2);
    const spacing = 1.3;
    const baseX = (index - centerIndex) * spacing;
    const baseZ = Math.abs(baseX) * -0.4;

    useFrame((state, delta) => {
        meshRef.current.rotation.y += delta * (isActive ? 0.5 : 0.2);
    });

    const { position, scale } = useSpring({
        position: isActive ? [0, -1.5, 1.5] : [baseX, -4, baseZ],
        scale: isActive ? [2.5, 2.5, 2.5] : [1.0, 1.0, 1.0],
        config: config.gentle
    });

    const handleClick = (e) => {
        e.stopPropagation();
        if (isActive) window.open(data.url, '_blank');
    };

    return (
        <Float speed={isActive ? 1.5 : 2} rotationIntensity={0.2} floatIntensity={0.5}>
            <animated.mesh
                ref={meshRef}
                geometry={geometry}
                position={position}
                scale={scale}
                onClick={handleClick}
            >
                <meshPhysicalMaterial
                    transparent={true}
                    opacity={0.3}
                    color={data.color}
                    emissive={data.color}
                    emissiveIntensity={0.2}
                    roughness={0.05}
                    metalness={0.1}
                    reflectivity={1}
                    clearcoat={1}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </animated.mesh>
        </Float>
    );
}

// ==========================================
// 4. SCÈNE PRINCIPALE
// ==========================================
export default function CrystalView() {
    const [activeIndex, setActiveIndex] = useState(Math.floor(CRYSTAL_DATA.length / 2));
    const currentData = CRYSTAL_DATA[activeIndex];

    const backgroundColor = useMemo(() => {
        return new THREE.Color(currentData.color).lerp(new THREE.Color('#ffffff'), 0.9).getStyle();
    }, [currentData]);

    const { nodes } = useGLTF('/crystal.glb');
    const geometry = useMemo(() => {
        const firstMeshName = Object.keys(nodes).find(key => nodes[key].isMesh);
        return nodes[firstMeshName]?.geometry;
    }, [nodes]);

    const changeIndex = (newIndex) => {
        setActiveIndex(newIndex);
        playCrystalSound();
    };

    const handlePrev = () => {
        changeIndex(activeIndex === 0 ? CRYSTAL_DATA.length - 1 : activeIndex - 1);
    };

    const handleNext = () => {
        changeIndex(activeIndex === CRYSTAL_DATA.length - 1 ? 0 : activeIndex + 1);
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'ArrowRight') handleNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeIndex]);

    if (!geometry) return null;

    return (
        <div
            style={{
                width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden',
                backgroundColor: backgroundColor,
                transition: 'background-color 1s ease'
            }}
        >

            {/* SCÈNE 3D TRANSPARENTE */}
            <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
                <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 12], fov: 45 }} gl={{ alpha: true }}>
                    <ambientLight intensity={0.8} color="white" />
                    <pointLight
                        position={[0, -1, 3]}
                        intensity={4}
                        distance={15}
                        color={currentData.color}
                        castShadow
                    />

                    <group>
                        {CRYSTAL_DATA.map((data, index) => (
                            <CrystalItem
                                key={data.id}
                                data={data}
                                index={index}
                                activeIndex={activeIndex}
                                geometry={geometry}
                            />
                        ))}
                    </group>

                    <ContactShadows position={[0, -5, 0]} opacity={0.6} scale={40} blur={3} far={3} color="black" />
                    <Environment preset="city" />
                </Canvas>
            </div>

            {/* --- UI TITRE --- */}
            <div style={{
                position: 'absolute', top: '8%', width: '100%', textAlign: 'center', zIndex: 100,
                padding: '0 20px', userSelect: 'none'
            }}>
                <h1
                    onClick={() => window.open(currentData.url, '_blank')}
                    className="title-link"
                    key={currentData.id}
                    style={{
                        fontFamily: "'Baskerville Old Face Caps', sans-serif",
                        fontWeight: '900',
                        fontStyle: 'regular',
                        fontSize: '3.5rem',
                        letterSpacing: '0.02em',
                        color: currentData.color,
                        textShadow: `0 0 40px ${currentData.color}`,
                        margin: 0,
                        cursor: 'pointer',
                        animation: 'scaleIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                        textTransform: 'uppercase'
                    }}
                >
                    {currentData.label}
                </h1>
            </div>

            {/* --- BOUTONS NAV --- */}
            <button onClick={handlePrev} className="nav-btn" style={{ left: '30px' }}>
                <ChevronLeft size={32} color="#333" />
            </button>

            <button onClick={handleNext} className="nav-btn" style={{ right: '30px' }}>
                <ChevronRight size={32} color="#333" />
            </button>

            {/* --- CSS --- */}
            <style>{`
        @font-face {
           font-family: 'Baskerville Old Face Caps';
           src: url('/fonts/Baskerville Old Face Caps.ttf') format('opentype');
           font-weight: 900;
           font-style: regular;
        }

        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .title-link:hover { transform: scale(1.05); opacity: 0.8; }
        
        .nav-btn {
          position: absolute; top: 50%; transform: translateY(-50%);
          z-index: 100; width: 60px; height: 60px; border-radius: 50%;
          background: rgba(255,255,255,0.1); backdrop-filter: blur(5px);
          border: 1px solid rgba(0,0,0,0.1); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.2s ease;
        }
        .nav-btn:hover {
          background: rgba(255,255,255,0.3); transform: translateY(-50%) scale(1.05);
        }
      `}</style>
        </div>
    );
}

useGLTF.preload('/crystal.glb');