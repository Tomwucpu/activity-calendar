import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { Trash2, AlertTriangle } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
}) => {
  const [slideProgress, setSlideProgress] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  const [showDeleteAnimation, setShowDeleteAnimation] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const controls = useAnimation();

  const SLIDE_THRESHOLD = 0.7;

  const handleCancel = useCallback(() => {
    if (!showDeleteAnimation) {
      onCancel();
    }
  }, [onCancel, showDeleteAnimation]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleCancel]);

  useEffect(() => {
    if (!isOpen) {
      setSlideProgress(0);
      setIsSliding(false);
      setShowDeleteAnimation(false);
    }
  }, [isOpen]);

  const handleMouseDown = () => {
    setIsSliding(true);
  };

  const handleMouseMove = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (!isSliding || showDeleteAnimation) return;
    
    const container = containerRef.current;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    setSlideProgress(progress);
  }, [isSliding, showDeleteAnimation]);

  const handleMouseUp = useCallback(() => {
    if (!isSliding || showDeleteAnimation) return;
    setIsSliding(false);

    if (slideProgress >= SLIDE_THRESHOLD) {
      setShowDeleteAnimation(true);
      controls.start({
        x: -400,
        opacity: 0,
        transition: { duration: 0.3, ease: 'easeInOut' }
      }).then(() => {
        onConfirm();
      });
    } else {
      setSlideProgress(0);
    }
  }, [isSliding, slideProgress, showDeleteAnimation, controls, onConfirm]);

  const handleTouchStart = () => {
    setIsSliding(true);
  };

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSliding || showDeleteAnimation) return;
    
    const container = containerRef.current;
    if (!container) return;
    
    const touch = e.touches[0];
    const rect = container.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));
    setSlideProgress(progress);
  }, [isSliding, showDeleteAnimation]);

  const handleTouchEnd = useCallback(() => {
    if (!isSliding || showDeleteAnimation) return;
    setIsSliding(false);

    if (slideProgress >= SLIDE_THRESHOLD) {
      setShowDeleteAnimation(true);
      controls.start({
        x: -400,
        opacity: 0,
        transition: { duration: 0.3, ease: 'easeInOut' }
      }).then(() => {
        onConfirm();
      });
    } else {
      setSlideProgress(0);
    }
  }, [isSliding, slideProgress, showDeleteAnimation, controls, onConfirm]);

  useEffect(() => {
    if (isSliding) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isSliding, handleMouseMove, handleMouseUp]);

  const progressColor = slideProgress < SLIDE_THRESHOLD 
    ? `rgb(${Math.round(239 + (239 - 239) * slideProgress)}, ${Math.round(68 + (68 - 68) * slideProgress)}, ${Math.round(68 + (68 - 68) * slideProgress)})`
    : 'rgb(239, 68, 68)';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden"
          >
            <div className="p-6">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 500 }}
                className="flex items-center justify-center w-14 h-14 mx-auto mb-4 bg-red-100 rounded-full"
              >
                <motion.div
                  animate={{ 
                    rotate: [0, -10, 10, -10, 10, 0],
                  }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <AlertTriangle className="w-7 h-7 text-red-600" />
                </motion.div>
              </motion.div>
              
              <motion.h3 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-lg font-bold text-center text-gray-900 mb-2"
              >
                {title}
              </motion.h3>
              
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-sm text-center text-gray-500 mb-6"
              >
                {message}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mb-4"
              >
                <div className="text-xs text-gray-400 mb-2 text-center">
                  滑动到右侧确认删除
                </div>
                <div
                  ref={containerRef}
                  className="relative h-12 bg-gray-100 rounded-xl overflow-hidden cursor-pointer select-none"
                  onMouseDown={handleMouseDown}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-xl"
                    style={{
                      width: `${slideProgress * 100}%`,
                      backgroundColor: progressColor,
                    }}
                  />
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center"
                    animate={{
                      color: slideProgress >= SLIDE_THRESHOLD ? '#fff' : '#6b7280',
                    }}
                  >
                    <motion.div
                      animate={{ x: slideProgress * 120 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className="flex items-center gap-2 font-medium"
                    >
                      <Trash2 className="w-5 h-5" />
                      <span>删除</span>
                    </motion.div>
                  </motion.div>
                  
                  <motion.div
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    animate={{
                      opacity: slideProgress < 0.3 ? 1 : 0,
                      x: slideProgress < 0.3 ? 0 : 10,
                    }}
                  >
                    <div className="flex gap-1">
                      {[...Array(3)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-1 h-1 bg-gray-400 rounded-full"
                          animate={{ y: [0, -3, 0] }}
                          transition={{ 
                            duration: 0.6, 
                            repeat: Infinity, 
                            delay: i * 0.1 
                          }}
                        />
                      ))}
                    </div>
                  </motion.div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex gap-3"
              >
                <motion.button
                  whileHover={{ scale: showDeleteAnimation ? 1 : 1.02 }}
                  whileTap={{ scale: showDeleteAnimation ? 1 : 0.98 }}
                  onClick={handleCancel}
                  disabled={showDeleteAnimation}
                  className="flex-1 px-4 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors font-medium disabled:opacity-50"
                >
                  取消
                </motion.button>
                <motion.button
                  whileHover={{ scale: showDeleteAnimation ? 1 : 1.02 }}
                  whileTap={{ scale: showDeleteAnimation ? 1 : 0.98 }}
                  onClick={handleCancel}
                  disabled={showDeleteAnimation}
                  className="flex-1 px-4 py-3 text-white bg-gray-400 rounded-xl font-medium disabled:opacity-50"
                >
                  稍后删除
                </motion.button>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ 
                opacity: slideProgress > 0 ? 1 : 0,
                height: slideProgress > 0 ? 'auto' : 0,
              }}
              className="px-6 pb-4"
            >
              <div className="text-xs text-center text-red-500">
                {slideProgress >= SLIDE_THRESHOLD 
                  ? '释放即可删除' 
                  : '继续滑动'}
              </div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default DeleteConfirmModal;
