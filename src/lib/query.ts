import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/** Recuerda lo que se pidió al servidor. Se vacía al cambiar de cuenta. */
export const queryClient = new QueryClient({
  defaultOptions: {
    // Sin conexión, que falle y lo diga en lugar de esperar. La biblioteca de Supabase ya reintenta las lecturas.
    queries: { networkMode: 'always', retry: false },
    mutations: { networkMode: 'always' },
  },
});

// Al volver a la app se pide todo de nuevo. En la web ya ocurre al volver a la pestaña.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
