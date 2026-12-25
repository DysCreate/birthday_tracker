import { motion, useReducedMotion } from 'framer-motion';

/** One short fade and rise as a section enters the viewport. */
export default function Reveal({ as = 'div', children, className = '', delay = 0, ...rest }) {
  const reduce = useReducedMotion();
  const Component = as === 'section' ? motion.section : motion.div;

  return (
    <Component
      className={className}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay }}
      {...rest}
    >
      {children}
    </Component>
  );
}
