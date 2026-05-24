import React, { useEffect } from 'react';
import { View, Text, Modal, Pressable, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { NavigationIndependentTree } from '@react-navigation/native';
import { X } from 'lucide-react-native';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export function BottomSheet({ isOpen, onClose, title, children }: BottomSheetProps) {
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);
  const [visible, setVisible] = React.useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      opacity.value = withTiming(1, { duration: 200 });
      translateY.value = withSpring(0, {
        damping: 15,
        stiffness: 100,
        mass: 0.8,
      });
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 }, (isFinished) => {
        if (isFinished) {
          runOnJS(setVisible)(false);
        }
      });
    }
  }, [isOpen]);

  const handleDismiss = () => {
    onClose();
  };

  const backdropStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  const sheetStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <NavigationIndependentTree>
      <View className="flex-1 justify-end">
        {/* Semi-transparent backdrop */}
        <Animated.View style={backdropStyle} className="absolute inset-0 bg-black/60">
          <Pressable className="flex-1" onPress={handleDismiss} />
        </Animated.View>

        {/* Sliding Panel */}
        <Animated.View
          style={sheetStyle}
          className="w-full max-h-[85%] bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 shadow-2xl pb-10"
        >
          {/* Drag Handle indicator */}
          <View className="items-center py-3">
            <View className="w-12 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
          </View>

          {/* Header */}
          <View className="flex-row items-center justify-between px-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            {/* Close button on left */}
            <Pressable
              onPress={handleDismiss}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.9 : 1 }] }]}
              className="p-1 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <X size={20} className="text-slate-500 dark:text-slate-400" />
            </Pressable>

            {/* Arabic Title on right */}
            {title ? (
              <Text className="text-lg font-cairoBold text-slate-800 dark:text-slate-100 text-right">
                {title}
              </Text>
            ) : (
              <View />
            )}
          </View>

          {/* Sheet Body Content */}
          <View className="px-6 pt-4">{children}</View>
        </Animated.View>
      </View>
      </NavigationIndependentTree>
    </Modal>
  );
}
