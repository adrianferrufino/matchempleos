import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputKeyPressEvent } from 'react-native';

import { Touchable } from '@/components/touchable';
import { useLanguage } from '@/i18n';
import { useSendMessage } from '@/lib/deals';
import { bento, colors, spacing } from '@/theme';

const isWeb = Platform.OS === 'web';
// En el teléfono el cuadro crece solo con lo que se escribe. En la web hay que pedirlo.
const oneRow = isWeb && { rows: 1 };
const growing = isWeb && ({ fieldSizing: 'content' } as object);

/** Con teclado físico, Enter envía y Shift + Enter baja de línea. En el teléfono, Enter baja de línea. */
function isSendKey({ nativeEvent }: TextInputKeyPressEvent) {
  if (!isWeb || nativeEvent.key !== 'Enter') return false;
  const { shiftKey, isComposing } = nativeEvent as unknown as KeyboardEvent;
  return !shiftKey && !isComposing && window.matchMedia('(pointer: fine)').matches;
}

export function Composer({ dealId, onSend }: { dealId: string; onSend: () => void }) {
  const { t } = useLanguage();
  const { mutate } = useSendMessage();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [body, setBody] = useState('');

  const send = () => {
    if (!body.trim()) return;
    mutate({ id: crypto.randomUUID(), dealId, body: body.trim() });
    setBody('');
    onSend();
    input.current?.focus(); // En la web, tocar el botón le quita el foco.
  };

  return (
    <View style={styles.composer}>
      <TextInput
        ref={input}
        aria-label={t('chat.message')}
        placeholder={t('chat.message')}
        placeholderTextColor={colors.textMuted}
        value={body}
        onChangeText={setBody}
        onKeyPress={(event) => {
          if (!isSendKey(event)) return;
          event.preventDefault();
          send();
        }}
        multiline
        maxLength={1000}
        {...oneRow}
        style={[styles.input, growing]}
      />
      <Touchable aria-label={t('chat.send')} onPress={send} style={styles.send}>
        <SendHorizontal color={colors.onPrimary} size={22} />
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.s },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 132,
    paddingHorizontal: bento.padding,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: bento.radius,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
  },
  send: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: bento.radius,
    backgroundColor: colors.primary,
  },
});
