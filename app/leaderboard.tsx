import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Animated,
  FlatList,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFonts, Orbitron_700Bold, Orbitron_400Regular } from '@expo-google-fonts/orbitron';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLeaderboard, formatDate, LeaderboardEntry } from '../utils/leaderboard';

const COLORS = {
  background: '#1A1A2E',
  primary: '#FFFFFF',
  glow: '#00FFFF',
  highlight: '#FF00FF', // Neon pink for personal best
  rank: '#39FF14', // Neon green
};

const HIGH_SCORE_KEY = '@snaketetra_high_score';

interface LeaderboardRowProps {
  item: LeaderboardEntry;
  index: number;
  personalBest: number;
  newScoreId: string | undefined;
  glowAnim: Animated.Value;
}

function LeaderboardRow({ item, index, personalBest, newScoreId, glowAnim }: LeaderboardRowProps) {
  const isPersonalBest = item.score === personalBest;
  const isNewScore = item.id === newScoreId;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Staggered animation for each row
    const delay = index * 100;

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  const glowOpacity = isNewScore
    ? glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 1],
      })
    : 0;

  return (
    <Animated.View
      style={[
        styles.leaderboardRow,
        isPersonalBest && styles.personalBestRow,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {isNewScore && (
        <Animated.View
          style={[
            styles.newScoreGlow,
            {
              opacity: glowOpacity,
            },
          ]}
        />
      )}
      <Text
        style={[
          styles.rankText,
          isPersonalBest && styles.personalBestText,
        ]}
      >
        {index + 1}
      </Text>
      <Text
        style={[
          styles.scoreText,
          isPersonalBest && styles.personalBestText,
        ]}
      >
        {item.score}
      </Text>
      <Text
        style={[
          styles.dateText,
          isPersonalBest && styles.personalBestText,
        ]}
      >
        {formatDate(item.date)}
      </Text>
    </Animated.View>
  );
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const newScoreId = params.newScoreId as string | undefined;

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [personalBest, setPersonalBest] = useState<number>(0);
  const [fontsLoaded] = useFonts({
    Orbitron_700Bold,
    Orbitron_400Regular,
  });

  const [backButtonScale] = useState(new Animated.Value(1));
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadLeaderboard();
  }, []);

  useEffect(() => {
    // Pulsing glow animation for new high score
    if (newScoreId) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [newScoreId, glowAnim]);

  const loadLeaderboard = async () => {
    try {
      const scores = await getLeaderboard();
      setLeaderboard(scores);

      const savedHighScore = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      if (savedHighScore) {
        setPersonalBest(parseInt(savedHighScore, 10));
      }
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    }
  };

  const handleBack = () => {
    Animated.sequence([
      Animated.timing(backButtonScale, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(backButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.back();
    });
  };

  const renderLeaderboardItem = ({ item, index }: { item: LeaderboardEntry; index: number }) => {
    return (
      <LeaderboardRow
        item={item}
        index={index}
        personalBest={personalBest}
        newScoreId={newScoreId}
        glowAnim={glowAnim}
      />
    );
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

      {/* Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>TOP SCORES</Text>
      </View>

      {/* Leaderboard List */}
      <View style={styles.leaderboardContainer}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.headerText}>RANK</Text>
          <Text style={styles.headerText}>SCORE</Text>
          <Text style={styles.headerText}>DATE</Text>
        </View>

        {/* Scores */}
        {leaderboard.length > 0 ? (
          <FlatList
            data={leaderboard}
            renderItem={renderLeaderboardItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No scores yet</Text>
            <Text style={styles.emptySubtext}>Play a game to get started!</Text>
          </View>
        )}
      </View>

      {/* Back Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleBack}
        style={styles.backButtonContainer}
      >
        <Animated.View
          style={[
            styles.backButton,
            {
              transform: [{ scale: backButtonScale }],
            },
          ]}
        >
          <Text style={styles.backButtonText}>BACK</Text>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 36,
    color: COLORS.primary,
    letterSpacing: 6,
    textShadowColor: COLORS.glow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  leaderboardContainer: {
    flex: 1,
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.glow,
    marginBottom: 10,
  },
  headerText: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 12,
    color: COLORS.glow,
    letterSpacing: 2,
    flex: 1,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 20,
  },
  leaderboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginVertical: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  personalBestRow: {
    backgroundColor: 'rgba(255, 0, 255, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.highlight,
  },
  newScoreGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.glow,
    opacity: 0.2,
  },
  rankText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 20,
    color: COLORS.rank,
    letterSpacing: 1,
    flex: 1,
    textAlign: 'center',
  },
  scoreText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 24,
    color: COLORS.primary,
    letterSpacing: 1,
    flex: 1,
    textAlign: 'center',
  },
  dateText: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 14,
    color: COLORS.primary,
    letterSpacing: 1,
    flex: 1,
    textAlign: 'center',
  },
  personalBestText: {
    color: COLORS.highlight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 20,
    color: COLORS.primary,
    letterSpacing: 2,
    marginBottom: 10,
  },
  emptySubtext: {
    fontFamily: 'Orbitron_400Regular',
    fontSize: 14,
    color: COLORS.glow,
    letterSpacing: 1,
  },
  backButtonContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  backButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 50,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
    minWidth: 200,
    alignItems: 'center',
  },
  backButtonText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 18,
    color: COLORS.primary,
    letterSpacing: 4,
  },
});
