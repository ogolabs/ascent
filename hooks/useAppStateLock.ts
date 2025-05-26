import { useEffect, useState, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const useAppStateLock = () => {
  const [appStateVisible, setAppStateVisible] = useState(AppState.currentState);
  const lockTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleAppStateChange = async (nextAppState: string) => {
      const biometricsEnabled = await SecureStore.getItemAsync('biometricsEnabled');
      
      // Set the app state for UI changes
      setAppStateVisible(nextAppState as typeof appStateVisible);

      if (biometricsEnabled !== 'true') return;
      
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Start 30-second timer when app goes to background
        lockTimerRef.current = setTimeout(async () => {
          await SecureStore.setItemAsync('isLocked', 'true');
        }, 15000) as unknown as NodeJS.Timeout; // 15 seconds
      } else if (nextAppState === 'active') {
        // Clear the timer if app comes back to foreground
        if (lockTimerRef.current) {
          clearTimeout(lockTimerRef.current);
          lockTimerRef.current = null;
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
      subscription.remove();
    };
  }, []);

  return { appStateVisible };
};