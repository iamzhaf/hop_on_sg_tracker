import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BEUI_SPRING, BEUI_SNAPPY, BEUI_GENTLE } from './motionConfig';

/**
 * beUI-style shared-layout segmented tabs with spring pill indicator
 */
export function SpringTabs({ tabs, activeId, onChange, layoutId = 'beui-active-tab' }) {
  return (
    <div
      className="inline-flex bg-slate-200/75 p-0.5 rounded-xl relative"
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer z-10 inline-flex items-center gap-1.5 ${
              isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={BEUI_SPRING}
                className="absolute inset-0 bg-white rounded-lg shadow-xs -z-10"
              />
            )}
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * beUI-style tactile button with crisp spring hover & press physics
 */
export function TactileButton({ children, className = '', ...props }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.95 }}
      transition={BEUI_SNAPPY}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * beUI-style collapsible/dismissible banner with smooth spring exit
 */
export function DismissibleBanner({ show, children, className = '' }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
          transition={BEUI_GENTLE}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * beUI-style staggered container for lists & cards
 */
export function StaggerContainer({ children, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.035,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * beUI-style staggered item with spring entrance & subtle tactile press
 */
export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10, scale: 0.99 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: BEUI_SPRING,
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * beUI-style animated numeric ticker for live arrival times
 */
export function AnimatedArrivalValue({ value, className = '' }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={String(value)}
        initial={{ opacity: 0, y: -6, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 6, scale: 0.92 }}
        transition={BEUI_SNAPPY}
        className={`inline-block ${className}`}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}
