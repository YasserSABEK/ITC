import React from 'react';
import { Tabs } from 'expo-router';
import { Users, Calendar, CreditCard, LogOut } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useLogout } from '../../src/hooks/useLogout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SecretaryLayout() {
  const { logout } = useLogout();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#10b981',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#0f172a',
          backgroundColor: '#020617',
          height: insets.bottom > 0 ? 60 + insets.bottom : 64,
          paddingBottom: insets.bottom > 0 ? insets.bottom - 4 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: 'Cairo_400Regular',
          fontSize: 11,
        },
        headerStyle: {
          backgroundColor: '#020617',
          borderBottomWidth: 1,
          borderBottomColor: '#0f172a',
        },
        headerTitleStyle: {
          fontFamily: 'Cairo_700Bold',
          color: '#ffffff',
        },
        headerTitleAlign: 'center',
        headerRight: () => (
          <Pressable onPress={logout} style={({ pressed }) => ({ marginRight: 16, padding: 4, opacity: pressed ? 0.75 : 1 })}>
            <LogOut color="#f43f5e" size={20} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="students"
        options={{
          title: 'دليل الطلاب',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="subscriptions"
        options={{
          title: 'المراقبة والجدول',
          tabBarIcon: ({ color, size }) => <Calendar color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: 'الخزينة اليومية',
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
