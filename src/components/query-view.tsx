import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, spacing, text } from '@/theme';

import { Button } from './button';
import { Panel } from './form';

export function Loading({ label }: { label?: string }) {
  const { t } = useLanguage();
  return <ActivityIndicator aria-label={label ?? t('common.loading')} color={colors.primary} style={styles.loading} />;
}

/** Para cuando no hay nada que mostrar. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <Panel>
      <Text role="status" style={text.body}>
        {children}
      </Text>
    </Panel>
  );
}

type QueryViewProps<T> = {
  query: { data: T | undefined; isError: boolean; isFetching: boolean; refetch: () => unknown };
  children: (data: T) => ReactNode;
};

/** Lo que se pidió al servidor. Mientras llega lo dice, y si falla ofrece intentar de nuevo. */
export function QueryView<T>({ query: { data, isError, isFetching, refetch }, children }: QueryViewProps<T>) {
  const { t } = useLanguage();
  if (data !== undefined) return children(data);
  if (!isError) return <Loading />;
  return (
    <Panel>
      <Text role="alert" style={text.body}>
        {t('common.loadFailed')}
      </Text>
      <Button label={t('common.tryAgain')} busy={isFetching} onPress={() => refetch()} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  loading: { flexGrow: 1, padding: spacing.l },
});
