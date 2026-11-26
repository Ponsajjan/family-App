import React, { useState, useRef, useEffect, useCallback } from 'react';

interface HoldButtonProps {
  onClick: () => void;
  buttonText: string;
  holdDuration?: number;
  className?: string;
  type?: 'solid' | 'outline';
  disabled?: boolean;
}

/**
 * Hold-to-confirm logic shared by HoldButton and HoldTextButton.
 * - Only one interval at a time (a second start clears the first).
 * - Interval is cleared on unmount, so onClick can't fire after the owner closes.
 * - Fires onClick at most once per hold.
 * - Keyboard: holding Space or Enter behaves like holding the pointer.
 */
function useHold(onClick: () => void, holdDuration: number, disabled: boolean) {
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const onClickRef = useRef(onClick);
  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  const clearTimer = () => {
    if (holdTimerRef.current !== null) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const resetHold = useCallback(() => {
    clearTimer();
    setIsHolding(false);
    setHoldProgress(0);
    startTimeRef.current = null;
  }, []);

  const startHold = useCallback(() => {
    if (disabled) return;
    clearTimer();
    setIsHolding(true);
    setHoldProgress(0);
    startTimeRef.current = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const elapsedTime = Date.now() - (startTimeRef.current || 0);
      setHoldProgress(Math.min((elapsedTime / holdDuration) * 100, 100));

      if (elapsedTime >= holdDuration) {
        resetHold();
        onClickRef.current();
      }
    }, 16);
  }, [disabled, holdDuration, resetHold]);

  useEffect(() => clearTimer, []);

  useEffect(() => {
    if (disabled) resetHold();
  }, [disabled, resetHold]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (e.repeat || holdTimerRef.current !== null) return;
    startHold();
  };

  const onKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    resetHold();
  };

  const remainingSeconds = ((holdDuration - (holdProgress / 100 * holdDuration)) / 1000).toFixed(1);

  const handlers = {
    onMouseDown: startHold,
    onMouseUp: resetHold,
    onMouseLeave: resetHold,
    onTouchStart: startHold,
    onTouchEnd: resetHold,
    onTouchCancel: resetHold,
    onKeyDown,
    onKeyUp,
    onBlur: resetHold,
  };

  return { isHolding, holdProgress, remainingSeconds, handlers };
}

export const HoldButton: React.FC<HoldButtonProps> = ({
  onClick,
  buttonText,
  holdDuration = 5000,
  className = '',
  type = 'solid',
  disabled = false
}) => {
  const { isHolding, holdProgress, remainingSeconds, handlers } = useHold(onClick, holdDuration, disabled);

  return (
    <button
      className={`relative min-w-[9.375rem] disabled:cursor-not-allowed disabled:opacity-45 ${type === 'solid'
        ? 'bg-accent_color md:hover:bg-accent_color_hover text-accent_contrast'
        : 'bg-field_color md:hover:bg-field_hover border-2 border-accent_color text-text_color'
        } h-10 md:h-12 px-2 md:px-4 py-2 md:py-3 text-base md:text-lg shadow-md active:shadow-none rounded-md font-medium overflow-hidden flex items-center justify-center ${className}`}
      {...handlers}
      disabled={disabled}
      aria-busy={isHolding}
      aria-label={isHolding ? `${buttonText} - hold for ${remainingSeconds} more seconds` : buttonText}
    >
      {/* Progress Overlay */}
      {isHolding && (
        <div
          className='absolute top-0 left-0 bottom-0 bg-blue-600 z-10'
          style={{ width: `${holdProgress}%` }}
          aria-hidden="true"
        />
      )}

      {/* Button Content */}
      <div className="relative z-20 flex items-center justify-center w-full h-full pointer-events-none" aria-live="polite" aria-atomic="true">
        {isHolding ? (
          <span className="font-mono" aria-label={`${remainingSeconds} seconds remaining`}>
            {remainingSeconds}s
          </span>
        ) : (
          buttonText
        )}
      </div>
    </button>
  );
};

export const HoldTextButton: React.FC<HoldButtonProps> = ({
  onClick,
  buttonText,
  holdDuration = 5000,
  className = '',
}) => {
  const { isHolding, holdProgress, remainingSeconds, handlers } = useHold(onClick, holdDuration, false);

  return (
    <button
      className={`relative min-w-[3.3125rem] overflow-hidden flex items-center justify-center ${className}`}
      {...handlers}
      aria-busy={isHolding}
      aria-label={isHolding ? `${buttonText} - hold for ${remainingSeconds} more seconds` : buttonText}
    >
      {isHolding && (
        <div
          className="absolute top-0 left-0 bottom-0 bg-blue-500 z-10"
          style={{ width: `${holdProgress}%` }}
          aria-hidden="true"
        />
      )}
      <div className="relative z-20 flex items-center justify-center w-full h-full text-sm pointer-events-none" aria-live="polite" aria-atomic="true">
        {isHolding ? (
          <span className="font-mono" aria-label={`${remainingSeconds} seconds remaining`}>
            {remainingSeconds}s
          </span>
        ) : (
          buttonText
        )}
      </div>
    </button>
  );
};
