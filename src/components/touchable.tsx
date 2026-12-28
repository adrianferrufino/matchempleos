import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export type TouchableProps = Omit<PressableProps, 'style'> & {
  /** Pantalla que abre. Sin esto es un botón y necesita `onPress`. */
  href?: Href;
  style?: StyleProp<ViewStyle>;
};

/** Botón o enlace que se aclara al tocarlo. `Link` solo admite estilos ya combinados en un objeto, no una función. */
export function Touchable({ href, style, ...props }: TouchableProps) {
  const [pressed, setPressed] = useState(false);
  const area = (
    <Pressable
      role={href ? undefined : 'button'}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={StyleSheet.flatten([style, pressed && styles.pressed])}
      {...props}
    />
  );
  if (!href) return area;
  return (
    <Link href={href} asChild>
      {area}
    </Link>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
});
