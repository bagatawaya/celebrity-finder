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
    <div className="flex flex-col items-center justify-center p-8 text-center space-y-4">
      <StarsIcon className="w-16 h-16 text-purple-400 animate-spin" style={{ animationDuration: '2s' }} />
      <p className="text-lg font-semibold text-gray-300 transition-opacity duration-500">
        {messages[messageIndex]}
      </p>
      <p className="text-sm text-gray-500">This may take a moment.</p>
    </div>
  );
};

export default Loader;
