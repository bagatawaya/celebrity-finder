import React from 'react';

interface ErrorMessageProps {
  message: string;
}

const ErrorIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);


const ErrorMessage: React.FC<ErrorMessageProps> = ({ message }) => {
  return (
    <div className="bg-red-900/30 border border-red-500/60 text-red-200 px-4 py-3 rounded-lg relative flex items-center shadow-lg shadow-red-500/10" role="alert">
      <ErrorIcon />
      <span className="block sm:inline">{message}</span>
    </div>
  );
};

export default ErrorMessage;
