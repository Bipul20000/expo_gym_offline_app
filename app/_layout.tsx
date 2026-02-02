import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import * as NavigationBar from 'expo-navigation-bar';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { WorkoutProvider } from '@/context/WorkoutContext';

function RootLayoutNav() {
  return (
    <ThemeProvider value={DarkTheme}>
      <WorkoutProvider>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack>
        <StatusBar hidden={true} />
      </WorkoutProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    const setupImmersiveMode = async () => {
      await NavigationBar.setVisibilityAsync("hidden");
      await NavigationBar.setBehaviorAsync("overlay-swipe");
    };
    setupImmersiveMode();

    const checkOnboarding = async () => {
      try {
        const hasLaunched = await AsyncStorage.getItem('hasLaunched');
        if (hasLaunched === null) {
          router.replace('/onboarding');
        }
      } catch (e) {
        console.error('Error checking onboarding status:', e);
      }
    };

    // customizable delay to ensure nav is ready, 
    // though usually useEffect is enough
    checkOnboarding();
  }, []);

  return <RootLayoutNav />;
}
