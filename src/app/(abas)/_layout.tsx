import { Tabs } from 'expo-router';

/** La que se abre al entrar. */
export const unstable_settings = { anchor: 'trabalhos' };

/** Cada pantalla dibuja la barra con `TabBar`, para que su vidrio tenga detrás el mismo fondo. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={() => null} backBehavior="initialRoute" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="trabalhos" />
      <Tabs.Screen name="acordos" />
      <Tabs.Screen name="avisos" />
      <Tabs.Screen name="perfil/index" />
    </Tabs>
  );
}
