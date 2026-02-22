import React from 'react';
import { motion } from 'framer-motion';
import { ViewType } from '../../types';

interface ViewSwitcherProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

const ViewSwitcher: React.FC<ViewSwitcherProps> = ({ currentView, onViewChange }) => {
  const views: { type: ViewType; label: string }[] = [
    { type: 'month', label: '月' },
    { type: 'day', label: '日' },
  ];

  return (
    <div className="flex bg-gray-100 rounded-xl p-1">
      {views.map((view) => (
        <button
          key={view.type}
          onClick={() => onViewChange(view.type)}
          className={`relative px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            currentView === view.type ? 'text-white' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {currentView === view.type && (
            <motion.div
              layoutId="viewSwitcher"
              className="absolute inset-0 bg-primary-600 rounded-lg"
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            />
          )}
          <span className="relative z-10">{view.label}</span>
        </button>
      ))}
    </div>
  );
};

export default ViewSwitcher;
