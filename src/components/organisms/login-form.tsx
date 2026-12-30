import { useSession } from '@/lib/auth-client';
import GoogleSigninButton from '../molecules/google-signin-button';
import GoogleSignoutButton from '../molecules/google-signout-button';
import NicknameField from '../molecules/nickname-field';
import TestLoginButtons from '../molecules/test-login-buttons';

const LoginForm = ({ testLogin = false }: { testLogin?: boolean }) => {
  const { data: session } = useSession();

  if (session) {
    return (
      <>
        <NicknameField />
        <GoogleSignoutButton />
      </>
    );
  }
  return (
    <>
      <GoogleSigninButton />
      {testLogin && <TestLoginButtons />}
    </>
  );
};

export default LoginForm;
