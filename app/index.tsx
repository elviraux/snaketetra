import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  StatusBar,
} from 'react-native';
import { useFonts, Orbitron_400Regular, Orbitron_700Bold, Orbitron_900Black } from '@expo-google-fonts/orbitron';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

const COLORS = {
  background: '#1A1A2E',
  primary: '#FFFFFF',
  glow: '#00D9FF',
};

const HIGH_SCORE_KEY = '@snaketetra_high_score';

export default function MainMenu() {
  const router = useRouter();
  const [highScore, setHighScore] = useState(0);
  const [buttonScale] = useState(new Animated.Value(1));
  const [leaderboardButtonScale] = useState(new Animated.Value(1));
  const [glowAnim] = useState(new Animated.Value(0));

  // Load Orbitron font
  const [fontsLoaded] = useFonts({
    Orbitron_400Regular,
    Orbitron_700Bold,
    Orbitron_900Black,
  });

  // Load high score from storage
  useEffect(() => {
    loadHighScore();
  }, []);

  // Animated glow effect
  useEffect(() => {
    if (fontsLoaded) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [fontsLoaded, glowAnim]);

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

  const handlePlayPress = () => {
    // Scale down animation
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Navigate to game screen after animation
      router.push('/game');
    });
  };

  const handleLeaderboardPress = () => {
    // Scale down animation
    Animated.sequence([
      Animated.timing(leaderboardButtonScale, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(leaderboardButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Navigate to leaderboard screen after animation
      router.push('/leaderboard');
    });
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Title with glow effect */}
      <View style={styles.titleContainer}>
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: glowOpacity,
              textShadowColor: COLORS.glow,
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 20,
            },
          ]}
        >
          Snaketetra
        </Animated.Text>
      </View>

      {/* Play Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePlayPress}
        >
          <Animated.View
            style={[
              styles.playButton,
              {
                transform: [{ scale: buttonScale }],
              },
            ]}
          >
            <Text style={styles.playButtonText}>PLAY</Text>
          </Animated.View>
        </TouchableOpacity>

        {/* Leaderboard Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleLeaderboardPress}
          style={styles.leaderboardButtonWrapper}
        >
          <Animated.View
            style={[
              styles.leaderboardButton,
              {
                transform: [{ scale: leaderboardButtonScale }],
              },
            ]}
          >
            <Text style={styles.leaderboardButtonText}>LEADERBOARD</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* High Score Display */}
      <View style={styles.highScoreContainer}>
        <Text style={styles.highScoreLabel}>HIGH SCORE</Text>
        <Text style={styles.highScoreValue}>{highScore}</Text>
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
  titleContainer: {
    marginBottom: 80,
  },
  title: {
    fontFamily: 'Orbitron_900Black',
    fontSize: 42,
    color: COLORS.primary,
    letterSpacing: 3,
    textAlign: 'center',
  },
  buttonContainer: {
    marginBottom: 60,
    alignItems: 'center',
  },
  playButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 80,
    paddingVertical: 20,
    borderRadius: 16,
    shadowColor: COLORS.glow,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.8,
    shadowRadius: 16,
    elevation: 10,
  },
  playButtonText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 32,
    color: COLORS.background,
    letterSpacing: 6,
    textAlign: 'center',
  },
  leaderboardButtonWrapper: {
    marginTop: 20,
  },
  leaderboardButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 50,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: COLORS.glow,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.8,
    shadowRadius: 16,
    elevation: 10,
  },
  leaderboardButtonText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 18,
    color: COLORS.background,
    letterSpacing: 3,
    textAlign: 'center',
  },
  highScoreContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  highScoreLabel: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 16,
    color: COLORS.glow,
    letterSpacing: 3,
    marginBottom: 8,
  },
  highScoreValue: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 36,
    color: COLORS.primary,
    letterSpacing: 2,
  },
});
