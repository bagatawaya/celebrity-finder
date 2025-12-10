import React from 'react';

interface ScanAnimationProps {
  image: string;
}

const ScanAnimation: React.FC<ScanAnimationProps> = ({ image }) => {
  return (
    <div className="w-full max-w-sm aspect-square relative overflow-hidden rounded-lg mx-auto">
      <style>{`
        @keyframes scan {
          0% { top: -10%; }
          100% { top: 110%; }
        }
        @keyframes flicker {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        .scan-line {
          animation: scan 2.5s ease-in-out infinite;
        }
        .hud-element {
          animation: flicker 1.5s infinite ease-in-out;
        }
      `}</style>
      <img src={image} alt="Scanning" className="w-full h-full object-cover" />
      <div className="absolute inset-0">
        {/* Scan Line */}
        <div className="scan-line absolute left-0 w-full h-1 bg-cyan-300/70 shadow-[0_0_15px_2px_rgba(0,255,255,0.7)]" style={{ animationDelay: '0.5s' }}/>

        {/* Corner Brackets */}
        <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-cyan-300 hud-element" />
        <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-cyan-300 hud-element" style={{ animationDelay: '0.2s' }} />
        <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-cyan-300 hud-element" style={{ animationDelay: '0.4s' }} />
        <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-cyan-300 hud-element" style={{ animationDelay: '0.6s' }} />

        {/* Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,255,255,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,255,255,0.1)_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-50 hud-element" />
        
        {/* Text/Number Flicker */}
        <div className="absolute bottom-4 left-4 text-cyan-300 text-xs font-mono hud-element" style={{ animationDelay: '0.3s' }}>
          <p>SCAN_ID: {(Math.random() * 1e9).toFixed(0)}</p>
          <p>MATCH_ALG: v4.2</p>
        </div>
        <div className="absolute top-4 right-4 text-cyan-300 text-xs font-mono hud-element text-right" style={{ animationDelay: '0.5s' }}>
            <p>ANALYSIS: FACIAL</p>
            <p>FIDELITY: 98%</p>
        </div>
      </div>
    </div>
  );
};

export default ScanAnimation;
