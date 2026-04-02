import React, { useState, useMemo } from 'react';

// ==========================================
// 1. CONFIGURATION
// ==========================================
const LINKS = [
    { id: 'github', label: "Github", url: "https://github.com/cyanoide" },
    { id: 'youtube', label: "Youtube", url: "https://www.youtube.com/@oxytyramine" },
    { id: 'instagram', label: "Instagram", url: "https://www.instagram.com/constantin.mrr/" },
    { id: 'x', label: "X", url: "https://x.com/cyanoide" },
    { id: 'five', label: "FIVE", url: "https://cyanoide.github.io/FiveCRF/" },
    { id: 'ratp', label: "Ratp RER", url: "https://cyanoide.github.io/ratprer/" },
    { id: 'looper', label: "Looper Music", url: "https://loopermusic.streamlit.app/" },
    { id: 'soundcloud', label: "SoundCloud", url: "https://soundcloud.com/cyanoide" },
    { id: 'life', label: "Life Tracker", url: "https://cyanoide.github.io/Life-Tracker/" },
    { id: 'camera', label: "Camera Map", url: "https://cyanoide.github.io/CameraMap/" },
    { id: 'mail', label: "Contact Me", url: "mailto:constantin.moreira@gmail.com" },
    { id: 'pattern', label: "Pattern Maker", url: "https://cyanoide.github.io/PatternMaker/" }
];

const SHARD_CONFIG = {
    center: { x: 50, y: 50 },
    radius: 180,
    density: 120, // Densité très haute pour la finesse
    roughness: 1.5, // Amplitude globale contrôlée
    jaggedness: 0.3, // Micro-cassures (le côté "coupant")
    gap: 0.4, // Fissure très fine réaliste
};

// ==========================================
// 2. MOTEUR MATHÉMATIQUE (FRACTURE CRISTALLINE)
// ==========================================

// Génère un profil de type "Fissure" (Random Walk amorti)
const generateCrystalProfile = () => {
    const { density, roughness, jaggedness } = SHARD_CONFIG;
    const profile = [];

    let currentValue = 0;
    let trend = 0;

    for (let i = 0; i <= density; i++) {
        const ratio = i / density;

        // Zone de sécurité stricte au centre (0% à 10%)
        const safeZone = ratio < 0.1 ? 0 : 1;

        // 1. Tendance lourde (La fissure part dans une direction)
        // On change la tendance rarement (tous les 20 points) pour faire des "plans" de cassure
        if (i % Math.floor(density / 6) === 0) {
            trend = (Math.random() - 0.5) * roughness * 0.5;
        }

        // 2. Micro-variation (Le côté dentelé fin du verre)
        const micro = (Math.random() - 0.5) * jaggedness;

        // 3. Calcul cumulatif (Point actuel = Point précédent + Tendance + Micro)
        currentValue += trend + micro;

        // 4. Force de rappel (Pour éviter que la fissure ne parte à 90°)
        // On la ramène doucement vers 0
        currentValue *= 0.96;

        // On applique la safeZone pour que le centre reste pur
        profile.push(currentValue * safeZone);
    }

    return profile;
};

// Applique le profil à l'angle
const applyProfileToAngle = (baseAngleDeg, noiseProfile) => {
    const points = [];
    const rad = (baseAngleDeg * Math.PI) / 180;
    const { center, radius, density } = SHARD_CONFIG;

    const endX = center.x + Math.cos(rad) * radius;
    const endY = center.y + Math.sin(rad) * radius;

    const perpAngle = rad + Math.PI / 2;
    const perpCos = Math.cos(perpAngle);
    const perpSin = Math.sin(perpAngle);

    for (let i = 0; i <= density; i++) {
        const ratio = i / density;
        const noise = noiseProfile[i];

        // Ligne droite idéale
        let x = center.x + (endX - center.x) * ratio;
        let y = center.y + (endY - center.y) * ratio;

        // Application de la déviation
        x += perpCos * noise;
        y += perpSin * noise;

        points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }
    return points;
};

// ==========================================
// 3. COMPOSANT
// ==========================================

export default function ShardsView() {
    const [hovered, setHovered] = useState(null);
    const [tilt, setTilt] = useState({ x: 0, y: 0 });

    const bgImage = "url('https://wallpaperaccess.com/full/21547.jpg')";

    // --- GÉNÉRATION ---
    const shards = useMemo(() => {
        const count = LINKS.length;
        const anglePerShard = 360 / count;

        // Angles théoriques
        const borderAngles = Array.from({ length: count }, (_, i) => -90 + (i * anglePerShard));

        // Génération des profils UNIQUES de type CRISTAL
        const borderNoises = borderAngles.map(() => generateCrystalProfile());

        return LINKS.map((link, index) => {
            const leftBorderIndex = index;
            const rightBorderIndex = (index + 1) % count;

            // Construction Gauche (Frontière X + Gap + Profil X)
            const leftPoints = applyProfileToAngle(
                borderAngles[leftBorderIndex] + (SHARD_CONFIG.gap / 2),
                borderNoises[leftBorderIndex]
            );

            // Construction Droite (Frontière Y - Gap + Profil Y)
            const rightPoints = applyProfileToAngle(
                borderAngles[rightBorderIndex] - (SHARD_CONFIG.gap / 2),
                borderNoises[rightBorderIndex]
            );

            let polygonPoints = [`${SHARD_CONFIG.center.x}% ${SHARD_CONFIG.center.y}%`];
            polygonPoints = polygonPoints.concat(leftPoints);

            const startAngle = borderAngles[leftBorderIndex];
            let endAngle = borderAngles[rightBorderIndex];
            if (endAngle <= startAngle) endAngle += 360;
            const midAngle = (startAngle + endAngle) / 2;
            const midRad = (midAngle * Math.PI) / 180;

            polygonPoints.push(`${(SHARD_CONFIG.center.x + Math.cos(midRad) * 200).toFixed(2)}% ${(SHARD_CONFIG.center.y + Math.sin(midRad) * 200).toFixed(2)}%`);
            polygonPoints = polygonPoints.concat(rightPoints.reverse());

            const textDist = 34;
            const textX = SHARD_CONFIG.center.x + Math.cos(midRad) * textDist;
            const textY = SHARD_CONFIG.center.y + Math.sin(midRad) * textDist;

            return {
                ...link,
                clip: `polygon(${polygonPoints.join(', ')})`,
                textPos: { left: `${textX}%`, top: `${textY}%` }
            };
        });
    }, []);

    const handleMouseMove = (e) => {
        const { innerWidth, innerHeight } = window;
        const x = (e.clientX / innerWidth - 0.5) * 2;
        const y = (e.clientY / innerHeight - 0.5) * 2;
        setTilt({ x: x * 3, y: -y * 3 });
    };

    const handleMouseLeave = () => {
        setHovered(null);
        setTilt({ x: 0, y: 0 });
    };

    return (
        <div
            onMouseMove={handleMouseMove}
            style={{
                width: '100vw', height: '100vh', position: 'absolute', inset: 0, overflow: 'hidden',
                background: 'radial-gradient(circle at center, #1a1a2e 0%, #000000 100%)',
                fontFamily: "'Cinzel', serif", perspective: '1000px'
            }}
        >
            <div style={{ position: 'absolute', inset: 0, backgroundImage: bgImage, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.4, filter: 'blur(3px)', zIndex: 0 }} />

            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 100, pointerEvents: 'none', textAlign: 'center', filter: 'drop-shadow(0 0 25px rgba(0,0,0,1))', width: '100%' }}>
                <h1 style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', fontWeight: '400', color: '#fff', letterSpacing: '0.1em', marginBottom: '0', whiteSpace: 'nowrap' }}>Constantin MOREIRA</h1>
                <h2 style={{ fontSize: 'clamp(1rem, 2.5vw, 1.8rem)', fontWeight: '400', color: '#ccc', letterSpacing: '0.35em' }}>CYANOÏDE</h2>
            </div>

            {shards.map((shard) => {
                const isHovered = hovered === shard.id;
                const transformStyle = isHovered
                    ? `rotateY(${tilt.x * 2}deg) rotateX(${tilt.y * 2}deg) scale(1.02) translateZ(15px)`
                    : 'rotateY(0) rotateX(0) scale(1) translateZ(0)';

                return (
                    <a
                        key={shard.id}
                        href={shard.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => setHovered(shard.id)}
                        onMouseLeave={handleMouseLeave}
                        style={{
                            position: 'absolute', inset: 0, clipPath: shard.clip,
                            backgroundColor: isHovered ? 'rgba(200, 220, 255, 0.1)' : 'rgba(255, 255, 255, 0.01)',
                            backgroundImage: bgImage, backgroundSize: 'cover', backgroundPosition: 'center', backgroundBlendMode: 'overlay',
                            zIndex: isHovered ? 50 : 10, textDecoration: 'none',
                            transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                            transform: transformStyle, transformOrigin: '50% 50%',
                            border: '1px solid rgba(255,255,255,0.15)',
                            boxShadow: isHovered ? 'inset 0 0 40px rgba(255,255,255,0.2)' : 'inset 0 0 10px rgba(0,0,0,0.5)'
                        }}
                    >
                        <div style={{
                            position: 'absolute', top: shard.textPos.top, left: shard.textPos.left,
                            transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none',
                            opacity: isHovered ? 1 : 0, transition: 'all 0.2s ease', scale: isHovered ? '1' : '0.85',
                            display: 'flex', flexDirection: 'column', alignItems: 'center'
                        }}>
                            <span style={{ color: '#fff', fontSize: '0.85rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.15em', textShadow: '0 2px 8px black', display: 'block', whiteSpace: 'nowrap' }}>
                                {shard.label}
                            </span>
                            <div style={{ height: '1px', width: isHovered ? '80%' : '0%', backgroundColor: 'rgba(255,255,255,0.8)', marginTop: '6px', transition: 'width 0.3s ease-out', boxShadow: '0 0 5px rgba(255,255,255,0.5)' }} />
                        </div>
                    </a>
                );
            })}
        </div>
    );
}