import React from 'react';
import { Pressable, Text, ActivityIndicator, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LinearGradientProps } from 'expo-linear-gradient';

interface GradientButtonProps extends PressableProps {
  loading?: boolean;
  colors?: LinearGradientProps['colors'];
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  gradientStyle?: StyleProp<ViewStyle>;
}

const GradientButton: React.FC<GradientButtonProps> = ({
  loading = false,
  colors = ['#4c669f', '#3b5998', '#192f6a'],
  children,
  style,
  containerStyle,
  gradientStyle,
  disabled,
  ...props
}) => {
  return (
    <Pressable
      style={({ pressed }) => [
        { width: '100%', marginBottom: 16 },
        containerStyle,
        pressed ? { opacity: 0.9 } : null
      ]}
      disabled={disabled || loading}
      {...props}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          {
            paddingVertical: 12,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
          },
          gradientStyle,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Text style={{ color: 'white', fontWeight: '600' }}>{children}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
};

export default GradientButton;