'use client';

import { useState } from 'react';
import { HealthMode } from '@/lib/llm/types';
import { HEALTH_MODES } from '@/features/chat-engine/prompts';

interface ModeSelectorProps {
  currentMode: HealthMode;
  onModeChange: (mode: HealthMode) => void;
}

export function ModeSelector({ currentMode, onModeChange }: ModeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const currentModeConfig = HEALTH_MODES.find((m) => m.id === currentMode);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
      >
        <span className="text-sm font-medium">{currentModeConfig?.name}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-lg border z-20 overflow-hidden">
            {HEALTH_MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => {
                  onModeChange(mode.id);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                  mode.id === currentMode ? 'bg-blue-50' : ''
                }`}
              >
                <p
                  className={`font-medium text-sm ${
                    mode.id === currentMode ? 'text-blue-600' : 'text-gray-800'
                  }`}
                >
                  {mode.name}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{mode.description}</p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ModeSelector;
