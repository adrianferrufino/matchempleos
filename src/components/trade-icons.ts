import BrushCleaning from 'lucide-react-native/icons/brush-cleaning';
import Hammer from 'lucide-react-native/icons/hammer';
import Utensils from 'lucide-react-native/icons/utensils';

/** Ícono de cada rubro del catálogo. */
export const tradeIcons: Record<string, typeof Hammer> = {
  limpeza: BrushCleaning,
  'eventos-e-gastronomia': Utensils,
  'obras-e-reparos': Hammer,
};
