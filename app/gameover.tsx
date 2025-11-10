import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, Animated } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFonts, Orbitron_700Bold, Orbitron_400Regular } from '@expo-google-fonts/orbitron';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COLORS = {
  background: '#1A1A2E',
  primary: '#FFFFFF',
  glow: '#00FFFF',
  secondary: '#666',
};

const HIGH_SCORE_KEY = '@snaketetra_high_score';

export default function GameOverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const score = params.score ? parseInt(params.score as string, 10) : 0;
  const [highScore, setHighScore] = useState(0);
  const [primaryButtonScale] = useState(new Animated.Value(1));
  const [secondaryButtonScale] = useState(new Animated.Value(1));

  const [fontsLoaded] = useFonts({
    Orbitron_700Bold,
    Orbitron_400Regular,
  });

  useEffect(() => {
    loadHighScore();
  }, []);

  const loadHighScore = async () => {
    try {
      const savedScore = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      if (savedScore !== null) {
        setHighScore(parseInt(savedScore, 10));
      }
    } catch (error) {
      console.error('Failed to load high score:', error);
    }
  };

  const handleStartOver = () => {
    // Animate button press
    Animated.sequence([
      Animated.timing(primaryButtonScale, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(primaryButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Replace current screen with game screen to reset state
      router.replace('/game');
    });
  };

  const handleMainMenu = () => {
    // Animate button press
    Animated.sequence([
      Animated.timing(secondaryButtonScale, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(secondaryButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Navigate back to main menu
      router.replace('/');
    });
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Game Over Title */}
      <Text style={styles.gameOverText}>GAME OVER</Text>

      {/* Score Display */}
      <View style={styles.scoresContainer}>
        <View style={styles.scoreRow}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
        </View>
        <View style={styles.scoreRow}>
          <Text style={styles.highScoreLabel}>HIGH SCORE</Text>
          <Text style={styles.highScoreValue}>{highScore}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        {/* Start Over Button - Primary */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleStartOver}
        >
          <Animated.View
            style={[
              styles.primaryButton,
              {
                transform: [{ scale: primaryButtonScale }],
              },
            ]}
          >
            <Text style={styles.primaryButtonText}>START OVER</Text>
          </Animated.View>
        </TouchableOpacity>

        {/* Main Menu Button - Secondary */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleMainMenu}
        >
          <Animated.View
            style={[
              styles.secondaryButton,
              {
                transform: [{ scale: secondaryButtonScale }],
              },
            ]}
          >
            <Text style={styles.secondaryButtonText}>MAIN MENU</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gameOverText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 42,
    color: COLORS.primary,
    letterSpacing: 6,
    marginBottom: 60,
  },
  scoresContainer: {
    marginBottom: 60,
    alignItems: 'center',
  },
  scoreRow: {
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreLabel: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 14,
    color: COLORS.primary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  scoreValue: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 36,
    color: COLORS.primary,
    letterSpacing: 2,
  },
  highScoreLabel: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 14,
    color: COLORS.glow,
    letterSpacing: 2,
    marginBottom: 8,
  },
  highScoreValue: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 28,
    color: COLORS.glow,
    letterSpacing: 2,
  },
  buttonsContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 60,
    paddingVertical: 18,
    borderRadius: 16,
    shadowColor: COLORS.glow,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.8,
    shadowRadius: 16,
    elevation: 10,
    minWidth: 280,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 20,
    color: COLORS.background,
    letterSpacing: 4,
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 60,
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
    minWidth: 280,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 20,
    color: COLORS.primary,
    letterSpacing: 4,
    textAlign: 'center',
  },
});
