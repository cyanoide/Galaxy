import React, { useState } from 'react';
import ShardsView from './components/ShardsView';
import CrystalView from './components/CrystalView'; // <--- C'était commenté ici
import Navigation from './components/Navigation';
import RainbowWaterView from './components/RainbowWaterView'; // <-- IL MANQUAIT CETTE LIGNE

function App() {
  const [currentView, setCurrentView] = useState('shards');

  return (
    <div className="relative w-full h-full bg-black">

      {/* Le Menu */}
      <Navigation currentView={currentView} setView={setCurrentView} />

      {/* Les Vues */}
      {/* Si la vue est 'shards', on affiche ShardsView */}
      {currentView === 'shards' && <ShardsView />}

      {/* Si la vue est 'crystal', on affiche CrystalView */}
      {currentView === 'crystal' && <CrystalView />} {/* <--- C'était commenté ici */}

      {/* Si la vue est 'crystal', on affiche CrystalView */}
      {currentView === 'water' && <RainbowWaterView />} {/* <--- C'était commenté ici */}
    </div>
  );
}

export default App;