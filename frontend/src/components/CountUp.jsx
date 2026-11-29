import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

export default function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const shouldReduceMotion = useReducedMotion();
  const count = useMotionValue(shouldReduceMotion ? value : 0);
  const formatted = useTransform(count, (current) =>
    new Intl.NumberFormat("en", {
      notation: current >= 1000 ? "compact" : "standard",
      maximumFractionDigits: 1,
    }).format(Math.round(current)),
  );

  useEffect(() => {
    if (!inView) return undefined;
    if (shouldReduceMotion) {
      count.set(value);
      return undefined;
    }
    const controls = animate(count, value, { duration: 0.9, ease: "easeOut" });
    return () => controls.stop();
  }, [count, inView, shouldReduceMotion, value]);

  return <motion.span ref={ref}>{formatted}</motion.span>;
}
