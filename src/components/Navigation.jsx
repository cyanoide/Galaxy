import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function Navigation({ currentView, setView }) {
    const [isOpen, setIsOpen] = useState(false);

    const menuItems = [
        { id: 'shards', label: 'SHARDS' },
        { id: 'crystal', label: 'CRYSTAL' },
        { id: 'water', label: 'WATER' }, // <-- L'ajout est ici
    ];

    // Logique de couleur pour éviter bouton blanc sur fond blanc (Crystal)
    // Si le menu est ouvert (fond noir) OU si on n'est pas sur Crystal : Blanc
    // Sinon (Menu fermé sur Crystal) : Noir
    const isDarkBackground = isOpen || currentView !== 'crystal';
    const iconColor = isDarkBackground ? 'white' : '#333';
    const borderColor = isDarkBackground ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

    return (
        <>
            {/* --- BOUTON BURGER --- */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed', top: '30px', right: '30px', zIndex: 100000,
                    width: '60px', height: '60px', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                    background: 'rgba(255, 255, 255, 0.03)',
                    backdropFilter: 'blur(5px)',
                    border: `1px solid ${borderColor}`, // Bordure dynamique
                    transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = isDarkBackground ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'; }}
            >
                {isOpen ? <X color={iconColor} size={24} /> : <Menu color={iconColor} size={24} />}
            </button>

            {/* --- MENU OVERLAY --- */}
            <div
                style={{
                    position: 'fixed', inset: 0, zIndex: 99999,
                    backgroundColor: 'rgba(0, 0, 0, 0.96)',
                    backdropFilter: 'blur(30px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    gap: '4rem',
                    opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none',
                    transition: 'opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
            >
                {menuItems.map((item) => {
                    const isActive = currentView === item.id;

                    return (
                        <button
                            key={item.id}
                            onClick={() => { setView(item.id); setIsOpen(false); }}
                            className="group relative transition-all duration-700 ease-out"
                            style={{
                                fontFamily: "'Cinzel', serif",
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: isActive ? 'white' : 'rgba(255,255,255,0.25)',
                                transform: isActive ? 'scale(1.05)' : 'scale(1)',
                            }}
                        >
                            <span style={{
                                fontSize: 'clamp(2.5rem, 5vw, 4rem)',
                                fontWeight: isActive ? '400' : '200',
                                letterSpacing: '0.35em',
                                textShadow: isActive ? '0 0 40px rgba(255,255,255,0.4)' : 'none',
                                transition: 'all 0.5s ease'
                            }}>
                                {item.label}
                            </span>
                            <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-0 h-[1px] bg-white/40 transition-all duration-500 group-hover:w-1/2"></span>
                        </button>
                    );
                })}
            </div>
        </>
    );
}