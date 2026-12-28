import { useImperativeHandle, type PropsWithChildren, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useLanguage } from '@/i18n';
import { bento, colors, spacing, text } from '@/theme';

export type Answer = 'interested' | 'dismissed';
export type SwipeHandle = { leave: (answer: Answer) => void };

const SLOP = 12; // Hasta aquí puede ser un toque o un desplazamiento vertical.
const DECIDED_DISTANCE = 120;
const DECIDED_SPEED = 800;
const LEAVING_MS = 220;

type SwipeCardProps = PropsWithChildren<{
  /** Permite sacar la tarjeta con un botón, igual que con el dedo. */
  ref?: Ref<SwipeHandle>;
  /** Está debajo de otra: se asoma y todavía no se puede mover. */
  covered?: boolean;
  /** Se llama cuando la tarjeta terminó de salir. */
  onLeave: (answer: Answer) => void;
}>;

/** Tarjeta que se desliza a la derecha para decir que sí y a la izquierda para decir que no. */
export function SwipeCard({ ref, covered, onLeave, children }: SwipeCardProps) {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);

  const leave = (answer: Answer) => {
    'worklet';
    const end = answer === 'interested' ? width : -width;
    x.set(
      withTiming(end, { duration: LEAVING_MS }, (finished) => {
        if (finished) scheduleOnRN(onLeave, answer);
      }),
    );
  };

  useImperativeHandle(ref, () => ({ leave }));

  const pan = usePanGesture({
    enabled: !covered,
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-SLOP, SLOP],
    onUpdate: ({ translationX }) => {
      x.set(translationX);
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      const far = Math.abs(translationX) > DECIDED_DISTANCE;
      const fast = Math.abs(velocityX) > DECIDED_SPEED && velocityX * translationX > 0;
      if (!canceled && (far || fast)) leave(translationX > 0 ? 'interested' : 'dismissed');
      else x.set(withSpring(0));
    },
  });

  const position = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${(x.get() / width) * 10}deg` }],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, x.get() / DECIDED_DISTANCE)) }));
  const no = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, -x.get() / DECIDED_DISTANCE)) }));

  return (
    // `pan-y` deja que el navegador siga desplazando la página con el dedo.
    <GestureDetector gesture={pan} touchAction="pan-y" userSelect="none">
      <Animated.View aria-hidden={covered} style={[styles.card, covered && styles.covered, position]}>
        <View style={covered && styles.clipped}>{children}</View>
        <Animated.View aria-hidden style={[styles.stamp, styles.yes, yes]}>
          <Text style={styles.label}>{t('offers.interest')}</Text>
        </Animated.View>
        <Animated.View aria-hidden style={[styles.stamp, styles.no, no]}>
          <Text style={styles.label}>{t('offers.dismiss')}</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { zIndex: 1 },
  covered: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
    top: spacing.s,
    bottom: -spacing.s,
    marginHorizontal: spacing.m,
    paddingBottom: spacing.m,
    borderRadius: bento.radius,
    backgroundColor: colors.surface,
  },
  clipped: { flex: 1, overflow: 'hidden', borderTopLeftRadius: bento.radius, borderTopRightRadius: bento.radius },
  // Cuelga del borde de la tarjeta, para no tapar lo que dice.
  stamp: {
    position: 'absolute',
    top: -spacing.m,
    pointerEvents: 'none',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: bento.innerRadius,
  },
  yes: { left: spacing.l, backgroundColor: colors.primaryDark },
  no: { right: spacing.l, backgroundColor: colors.text },
  label: { ...text.heading, color: colors.onPrimary },
});
