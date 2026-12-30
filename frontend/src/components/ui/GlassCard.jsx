import { motion } from 'framer-motion';

export function GlassCard({ children, className = '', hover = true, delay = 0, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
      whileHover={hover ? { y: -3, transition: { duration: 0.2 } } : undefined}
      className={`glass-card rounded-2xl shadow-lg shadow-black/25 ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
