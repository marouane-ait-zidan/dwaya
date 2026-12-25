import { Redirect } from 'expo-router';
import { useApp } from '../src/state/AppContext';

export default function Index() {
  const { settings } = useApp();
  return <Redirect href={settings.onboarded ? '/today' : '/welcome'} />;
}
