import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useId, useState, type PropsWithChildren } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '@/i18n';
import { bento, colors, spacing, text } from '@/theme';

import { Touchable } from './touchable';

/** Hoja casi opaca: en los formularios importa más leer que ver el fondo. */
export function Panel({ children }: PropsWithChildren) {
  return <View style={styles.panel}>{children}</View>;
}

/** Los lectores de pantalla lo leen apenas aparece. */
export function ProblemText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Text role="alert" style={styles.problem}>
      {children}
    </Text>
  );
}

type FieldProps = Omit<TextInputProps, 'style'> & { label: string; hint?: string; problem?: string | null };

export function Field({ label, hint, problem, children, ...input }: PropsWithChildren<FieldProps>) {
  const id = useId();
  // Solo la web entiende estos atributos; en el teléfono no hacen nada.
  const webOnly = { 'aria-describedby': hint ? id : undefined, 'aria-invalid': !!problem };
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          aria-label={label}
          placeholderTextColor={colors.textMuted}
          {...input}
          {...webOnly}
          style={[styles.input, input.multiline && styles.multiline, !!problem && styles.inputProblem]}
        />
        {children}
      </View>
      {hint && (
        <Text id={id} style={text.small}>
          {hint}
        </Text>
      )}
      <ProblemText>{problem}</ProblemText>
    </View>
  );
}

export function EmailField(props: Pick<TextInputProps, 'value' | 'onChangeText' | 'onSubmitEditing'>) {
  const { t } = useLanguage();
  return (
    <Field label={t('auth.email')} inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect={false} {...props} />
  );
}

type PasswordFieldProps = Pick<TextInputProps, 'value' | 'onChangeText' | 'onSubmitEditing'> & {
  /** Al crear una contraseña, el dispositivo propone una segura. */
  isNew?: boolean;
};

export function PasswordField({ isNew, ...props }: PasswordFieldProps) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field
      label={t(isNew ? 'auth.newPassword' : 'auth.password')}
      hint={isNew ? t('auth.passwordHint') : undefined}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      autoCapitalize="none"
      autoCorrect={false}
      secureTextEntry={!visible}
      {...props}
    >
      <Touchable
        aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
        onPress={() => setVisible(!visible)}
        style={styles.reveal}
      >
        <Icon color={colors.textMuted} size={22} />
      </Touchable>
    </Field>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: bento.radius,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  field: { gap: spacing.xs },
  label: { ...text.body, fontWeight: '600' },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: bento.innerRadius,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  inputProblem: { borderColor: colors.danger },
  reveal: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  problem: { color: colors.danger, fontSize: 15, lineHeight: 21, fontWeight: '600' },
});
