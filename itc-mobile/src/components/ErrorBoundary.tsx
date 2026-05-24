import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import * as Updates from 'expo-updates';
import { queryClient } from '../lib/queryClient';

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside mobile app:', error, errorInfo);
  }

  private handleReload = async () => {
    queryClient.clear();
    if (this.props.onReset) {
      this.props.onReset();
    }
    try {
      await Updates.reloadAsync();
    } catch (e) {
      // Fallback reset state if reloadAsync fails (e.g. in development mode)
      this.setState({ hasError: false });
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView className="flex-1 bg-slate-950 justify-center items-center px-6">
          <View className="items-center w-full max-w-sm bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-2xl">
            <Text className="text-5xl mb-6">⚠️</Text>
            <Text className="text-2xl font-cairoBold text-white text-center mb-3">
              لقد حدث خطأ غير متوقع
            </Text>
            <Text className="text-sm font-cairo text-slate-400 text-center mb-8 leading-6">
              واجه التطبيق مشكلة غير متوقعة. يرجى محاولة إعادة تشغيل التطبيق.
            </Text>
            <Pressable
              onPress={this.handleReload}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1.0 }] }]}
              className="w-full py-3.5 rounded-xl bg-blue-600 justify-center items-center shadow-lg shadow-blue-500/20"
            >
              <Text className="text-white font-cairoBold text-base">إعادة تشغيل التطبيق</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}
