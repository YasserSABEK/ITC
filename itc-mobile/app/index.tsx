import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthSession } from '../src/hooks/useAuthSession';

export default function RootIndex() {
  const router = useRouter();
  const { sessionState, userRole } = useAuthSession();

  useEffect(() => {
    if (sessionState === 'authenticated' && userRole) {
      // Redirect to the appropriate portal landing tab
      if (userRole === 'superadmin') {
        router.replace('/(superadmin)/classes');
      } else if (userRole === 'secretary') {
        router.replace('/(secretary)/students');
      } else if (userRole === 'teacher') {
        router.replace('/(teacher)/myclasses');
      } else if (userRole === 'student') {
        router.replace('/(student)/timetable');
      }
    } else if (sessionState === 'unauthenticated' || sessionState === 'error') {
      router.replace('/login');
    }
  }, [sessionState, userRole]);

  return (
    <View className="flex-1 justify-center items-center bg-slate-950">
      <ActivityIndicator size="large" color="#3b82f6" />
    </View>
  );
}
