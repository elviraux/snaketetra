import React, { useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  button: '#FFFFFF',
  buttonPressed: '#00FFFF',
  background: '#1A1A2E',
  glow: '#00FFFF',
};

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

interface DirectionalPadProps {
  onDirectionPress: (direction: Direction) => void;
  currentDirection: Direction;
}

interface DirectionButtonProps {
  direction: Direction;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled: boolean;
  style?: object;
}

function DirectionButton({ direction, icon, onPress, disabled, style }: DirectionButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (disabled) return;

    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (disabled) return;

    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const shadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  return (
    <TouchableOpacity
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      activeOpacity={1}
      disabled={disabled}
      style={[styles.buttonWrapper, style]}
    >
      <Animated.View
        style={[
          styles.button,
          {
            transform: [{ scale: scaleAnim }],
            opacity: disabled ? 0.3 : 1,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.buttonGlow,
            {
              opacity: shadowOpacity,
            },
          ]}
        />
        <Ionicons name={icon} size={32} color={COLORS.button} />
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function DirectionalPad({ onDirectionPress, currentDirection }: DirectionalPadProps) {
  const handlePress = (direction: Direction) => {
    onDirectionPress(direction);
  };

  // Check if direction is opposite (for disabled state)
  const isOpposite = (direction: Direction): boolean => {
    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };
    return opposites[currentDirection] === direction;
  };

  return (
    <View style={styles.container}>
      <View style={styles.dpad}>
        {/* Up Button */}
        <DirectionButton
          direction="UP"
          icon="arrow-up"
          onPress={() => handlePress('UP')}
          disabled={isOpposite('UP')}
          style={styles.upButton}
        />

        {/* Left and Right Buttons */}
        <View style={styles.middleRow}>
          <DirectionButton
            direction="LEFT"
            icon="arrow-back"
            onPress={() => handlePress('LEFT')}
            disabled={isOpposite('LEFT')}
            style={styles.leftButton}
          />
          <View style={styles.centerSpace} />
          <DirectionButton
            direction="RIGHT"
            icon="arrow-forward"
            onPress={() => handlePress('RIGHT')}
            disabled={isOpposite('RIGHT')}
            style={styles.rightButton}
          />
        </View>

        {/* Down Button */}
        <DirectionButton
          direction="DOWN"
          icon="arrow-down"
          onPress={() => handlePress('DOWN')}
          disabled={isOpposite('DOWN')}
          style={styles.downButton}
        />
      </View>
    </View>
  );
}

const BUTTON_SIZE = 70;
const BUTTON_SPACING = 8;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  dpad: {
    width: BUTTON_SIZE * 3 + BUTTON_SPACING * 2,
    alignItems: 'center',
  },
  buttonWrapper: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: COLORS.button,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  buttonGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.glow,
    borderRadius: 10,
    opacity: 0,
  },
  upButton: {
    marginBottom: BUTTON_SPACING,
  },
  downButton: {
    marginTop: BUTTON_SPACING,
  },
  middleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  leftButton: {},
  rightButton: {},
  centerSpace: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
});
