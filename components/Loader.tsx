import React from 'react';
import { StarsIcon } from './Icons';

const Loader: React.FC = () => {
    const messages = [
        "Analyzing facial coordinates...",
        "Comparing with celebrity database...",
        "Calculating likeness scores...",
        "Finalizing your top matches...",
    ];

    const [messageIndex, setMessageIndex] = React.useState(0);

    React.useEffect(() => {
        const interval = setInterval(() => {
            setMessageIndex(prev => (prev + 1) % messages.length);
        }, 2500);
        return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

  return (
    <div className="glass-card max-w-xl w-full p-8 text-center space-y-5">
      <div className="flex items-center justify-center">
        <div className="loader-ring" />
      </div>
      <div className="space-y-2">
        <p className="text-lg font-semibold text-gray-100 transition-opacity duration-500">
          {messages[messageIndex]}
        </p>
        <p className="text-sm text-gray-400">This may take a moment while we compute likeness scores.</p>
      </div>
      <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
        <span className="pill-dot" />
        <span>Mapping facial landmarks and comparing embeddings</span>
      </div>
    </div>
  );
};

export default Loader;
