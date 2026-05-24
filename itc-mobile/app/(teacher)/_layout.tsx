import React from 'react';
import { Tabs } from 'expo-router';
import { BookOpen, CheckSquare, User, LogOut } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useLogout } from '../../src/hooks/useLogout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TeacherLayout() {
  const { logout } = useLogout();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#ea580c',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          height: insets.bottom > 0 ? 60 + insets.bottom : 64,
          paddingBottom: insets.bottom > 0 ? insets.bottom - 4 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: 'Cairo_400Regular',
          fontSize: 11,
        },
        headerStyle: {
          backgroundColor: '#ea580c',
        },
        headerTitleStyle: {
          fontFamily: 'Cairo_700Bold',
          color: '#ffffff',
        },
        headerTitleAlign: 'center',
        headerRight: () => (
          <Pressable onPress={logout} style={({ pressed }) => ({ marginRight: 16, padding: 4, opacity: pressed ? 0.75 : 1 })}>
            <LogOut color="#ffffff" size={20} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="myclasses"
        options={{
          title: 'حصصي',
          tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'تسجيل الحضور',
          tabBarIcon: ({ color, size }) => <CheckSquare color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'ملفي',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
