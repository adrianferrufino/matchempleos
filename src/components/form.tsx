import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useId, useState, type PropsWithChildren } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage, type TranslationKey } from '@/i18n';
import { codeOf } from '@/lib/errors';
import { bento, colors, spacing, text } from '@/theme';

import { Touchable } from './touchable';

/** Hoja para formularios y avisos. */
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

type SaveProblemProps = {
  error: Error | null;
  /** Qué decir si eso ya no se puede hacer. */
  gone?: TranslationKey;
  /** Qué decir si no se sabe el motivo. Casi siempre es la conexión. */
  failed?: TranslationKey;
};

/** Explica por qué no se guardó algo, según el código que devolvió el servidor. */
export function SaveProblem({ error, gone = 'common.gone', failed = 'common.saveFailed' }: SaveProblemProps) {
  const { t } = useLanguage();
  if (!error) return null;
  const explanations: Record<string, string> = {
    P0002: t(gone), // Ya no está disponible.
    '22023': t(gone), // Todavía no, o ya es tarde.
    PT422: t('common.forbiddenWord', { word: 'details' in error ? error.details : '' }),
    PT429: t('common.tooMany'),
  };
  return <ProblemText>{explanations[codeOf(error)] ?? t(failed)}</ProblemText>;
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
    backgroundColor: colors.sheet,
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
