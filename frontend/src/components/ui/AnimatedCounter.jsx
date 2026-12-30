import { useEffect, useState } from 'react';

export function AnimatedCounter({ value = 0, suffix = '', duration = 700 }) {
  const [display, setDisplay] = useState(0);
  const target = Number(value) || 0;

  useEffect(() => {
    let start = 0;
    const steps = 24;
    const increment = target / steps;
    const stepTime = Math.max(16, Math.floor(duration / steps));
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target, duration]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}
