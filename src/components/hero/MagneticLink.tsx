import { m, type HTMLMotionProps } from 'motion/react';
import { useMagnetic } from '../../hooks/useMagnetic';

/** Link que é "atraído" pelo cursor do mouse enquanto ele passa por cima. */
export function MagneticLink({ strength = 0.3, className, ...props }: HTMLMotionProps<'a'> & { strength?: number }) {
  const magnetic = useMagnetic(strength);
  return <m.a {...props} {...magnetic} className={className ? `${className} magnetic` : 'magnetic'} />;
}
