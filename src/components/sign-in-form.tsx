import { useState } from 'react';
import { Text } from 'react-native';

import { useLanguage } from '@/i18n';
import { resendConfirmation, signIn, type Problem } from '@/lib/auth';
import { useAction } from '@/lib/use-action';
import { isEmail } from '@/lib/validation';
import { text } from '@/theme';

import { Button } from './button';
import { EmailField, PasswordField, ProblemText } from './form';
import { SupportButton } from './support';

/** Entra con correo y contraseña. Al lograrlo cambia la sesión, y con ella la pantalla. */
export function SignInForm({ linkProblem }: { linkProblem?: Problem | null }) {
  const { t } = useLanguage();
  const { busy, problem, setProblem, run } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resent, setResent] = useState(false);

  const address = email.trim();
  const submit = () => {
    setResent(false);
    if (isEmail(address)) run(() => signIn(address, password));
    else setProblem('invalidEmail');
  };
  const shownProblem = problem ?? linkProblem;

  return (
    <>
      {shownProblem === 'otherDevice' ? (
        // El servidor ya confirmó el correo; lo único que no viaja a otro dispositivo es la sesión.
        <Text role="status" style={text.body}>
          {t('auth.confirmedElsewhere')}
        </Text>
      ) : (
        <ProblemText>{shownProblem && t(`problems.${shownProblem}`)}</ProblemText>
      )}
      {problem === 'suspended' && <SupportButton />}
      {problem === 'notConfirmed' && (
        <Button
          kind="plain"
          label={t('auth.resend')}
          busy={busy}
          onPress={async () => setResent(await run(() => resendConfirmation(address)))}
        />
      )}
      {resent && (
        <Text role="status" style={text.body}>
          {t('auth.resent')}
        </Text>
      )}
      <EmailField value={email} onChangeText={setEmail} />
      <PasswordField value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      <Button label={t('auth.signIn')} busy={busy} onPress={submit} />
      <Button kind="plain" label={t('auth.forgot')} href="/recuperar-senha" />
    </>
  );
}
