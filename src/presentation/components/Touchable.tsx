import { ReactNode, useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { motion } from '../theme/tokens';

/**
 * Área tocável com resposta visual: encolhe levemente e escurece ao pressionar.
 * Base de botões, linhas de lista e chips.
 */
export function Touchable({ children, style, scaleTo = 0.97, pressedOpacity = 0.85, disabled, ...props }: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Escala ao pressionar (1 desliga o efeito). */
  scaleTo?: number;
  pressedOpacity?: number;
}) {
  const pressed = useRef(new Animated.Value(0)).current;
  const animate = (to: number) =>
    Animated.timing(pressed, { toValue: to, duration: to ? motion.fast * 0.6 : motion.fast, useNativeDriver: true }).start();
  return (
    <Pressable
      {...props}
      disabled={disabled}
      onPressIn={(e) => { animate(1); props.onPressIn?.(e); }}
      onPressOut={(e) => { animate(0); props.onPressOut?.(e); }}>
      <Animated.View
        style={[style, {
          opacity: disabled ? 0.45 : pressed.interpolate({ inputRange: [0, 1], outputRange: [1, pressedOpacity] }),
          transform: [{ scale: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] }) }],
        }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
