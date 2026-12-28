import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Es true si la persona pidió en su teléfono menos transparencia o más contraste. */
export function useSolidSurfaces() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const [event, isEnabled] =
      Platform.OS === 'ios'
        ? (['reduceTransparencyChanged', AccessibilityInfo.isReduceTransparencyEnabled] as const)
        : (['highTextContrastChanged', AccessibilityInfo.isHighTextContrastEnabled] as const);
    isEnabled().then(setSolid);
    const subscription = AccessibilityInfo.addEventListener(event, setSolid);
    return () => subscription.remove();
  }, []);

  return solid;
}
