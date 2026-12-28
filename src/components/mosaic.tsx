import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

type Shape = [column: number, row: number, path: string, color: string, opacity: number];

// Formas de una celda de 1 × 1: cuartos de círculo según la esquina de su centro, y medios círculos según su lado plano.
const topLeft = 'M0 0H1A1 1 0 0 1 0 1Z';
const topRight = 'M1 0V1A1 1 0 0 1 0 0Z';
const bottomLeft = 'M0 1V0A1 1 0 0 1 1 1Z';
const bottomRight = 'M1 1H0A1 1 0 0 1 1 0Z';
const top = 'M0 0H1A.5 .5 0 0 1 0 0Z';
const left = 'M0 0V1A.5 .5 0 0 0 0 0Z';

const { primary, sky, sun } = colors;
const backdrop: Shape[] = [
  [0, 0, bottomRight, sky, 0.3],
  [1, 1, topLeft, primary, 0.22],
  [2, 0, bottomLeft, primary, 0.2],
  [3, 0, topLeft, sky, 0.32],
  [4, 1, bottomRight, sun, 0.55],
  [5, 0, top, primary, 0.24],
  [5, 1, topRight, sky, 0.26],
  [7, 0, bottomLeft, sun, 0.45],
  [6, 2, bottomRight, primary, 0.18],
  [2, 2, topRight, sun, 0.45],
  [3, 3, bottomLeft, primary, 0.24],
  [0, 3, left, sun, 0.4],
  [1, 4, bottomRight, primary, 0.2],
  [5, 3, bottomRight, sky, 0.3],
  [4, 4, topLeft, primary, 0.2],
  [7, 4, topRight, primary, 0.22],
  [2, 5, top, sky, 0.32],
  [3, 6, topRight, sun, 0.5],
  [5, 5, bottomLeft, sun, 0.35],
  [5, 6, topLeft, primary, 0.22],
  [2, 7, bottomRight, primary, 0.2],
  [4, 7, topLeft, sky, 0.28],
  [0, 6, topLeft, sky, 0.28],
  [7, 7, bottomRight, sun, 0.4],
];

const hero: Shape[] = [
  [0, 0, bottomLeft, '#FFFFFF', 0.12],
  [0, 1, topLeft, sun, 0.95],
  [0, 2, top, '#FFFFFF', 0.12],
];

function Shapes({ shapes }: { shapes: Shape[] }) {
  return shapes.map(([column, row, path, color, opacity]) => (
    <Path key={`${column}-${row}`} d={path} transform={`translate(${column} ${row})`} fill={color} fillOpacity={opacity} />
  ));
}

/** Cielo claro con formas de azulejo. Es lo que se ve a través del vidrio. */
export function Backdrop() {
  const sky = useId();
  return (
    <Svg width="100%" height="100%" viewBox="0 0 8 8" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs>
        <LinearGradient id={sky} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor="#D9ECF7" />
          <Stop offset="0.55" stopColor="#E6F4EA" />
          <Stop offset="1" stopColor="#FCF4DC" />
        </LinearGradient>
      </Defs>
      <Rect width="8" height="8" fill={`url(#${sky})`} />
      <Shapes shapes={backdrop} />
    </Svg>
  );
}

/** Formas para el mosaico principal. Ocupan su lado derecho: el texto no debe llegar hasta ahí. */
export function HeroShapes() {
  return (
    <View style={styles.hero}>
      <View style={styles.heroText} />
      <View style={styles.heroShapes}>
        <Svg width="100%" height="100%" viewBox="0 0 1 3" preserveAspectRatio="xMaxYMin slice" aria-hidden>
          <Shapes shapes={hero} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Si el mosaico es muy angosto, las formas no caben al lado del texto: pasan abajo y quedan recortadas.
  hero: { ...StyleSheet.absoluteFill, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' },
  heroText: { flexGrow: 1, flexBasis: 200, height: '100%' },
  heroShapes: { width: '24%', height: '100%' },
});
