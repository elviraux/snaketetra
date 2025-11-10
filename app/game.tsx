import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Dimensions,
  PanResponder,
} from 'react-native';
import { useFonts, Orbitron_700Bold } from '@expo-google-fonts/orbitron';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DirectionalPad from '../components/DirectionalPad';
import { addScoreToLeaderboard, isTopScore } from '../utils/leaderboard';

const COLORS = {
  background: '#1A1A2E',
  primary: '#FFFFFF',
  gridLine: '#00FFFF',
  snake: '#39FF14',
  food: '#FF00FF',
};

const HIGH_SCORE_KEY = '@snaketetra_high_score';

// Game configuration
const GRID_SIZE = 20; // 20x20 grid
const INITIAL_SPEED = 150; // ms per move
const POINTS_PER_FOOD = 10; // Points earned per food eaten

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Position = { x: number; y: number };

interface GameState {
  snake: Position[];
  direction: Direction;
  food: Position;
  score: number;
  speed: number;
  gameOver: boolean;
}

export default function GameScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    Orbitron_700Bold,
  });

  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  // Reserve space for score (80px), controls (140px), and padding
  const availableHeight = screenHeight - 220;
  const cellSize = Math.floor(Math.min(screenWidth - 20, availableHeight) / GRID_SIZE);
  const gridWidth = cellSize * GRID_SIZE;
  const gridHeight = cellSize * GRID_SIZE;

  const [gameState, setGameState] = useState<GameState>(() => initializeGame());
  const gameLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextDirectionRef = useRef<Direction>('RIGHT');
  const currentDirectionRef = useRef<Direction>('RIGHT'); // Track the actual current direction

  // Initialize game state
  function initializeGame(): GameState {
    const startX = Math.floor(GRID_SIZE / 2);
    const startY = Math.floor(GRID_SIZE / 2);
    const initialSnake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];

    return {
      snake: initialSnake,
      direction: 'RIGHT',
      food: spawnFood(initialSnake),
      score: 0,
      speed: INITIAL_SPEED,
      gameOver: false,
    };
  }

  // Spawn food at random empty position
  function spawnFood(snake: Position[]): Position {
    const emptyPositions: Position[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnake = snake.some(segment => segment.x === x && segment.y === y);
        if (!isSnake) {
          emptyPositions.push({ x, y });
        }
      }
    }
    if (emptyPositions.length === 0) {
      return { x: 0, y: 0 }; // Fallback (shouldn't happen)
    }
    return emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
  }

  // Validate and set new direction (prevent 180-degree turns)
  const setDirection = useCallback((newDirection: Direction) => {
    const current = currentDirectionRef.current;

    // Check if new direction is opposite to current direction
    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };

    // Only allow direction change if it's not opposite to current direction
    if (opposites[current] !== newDirection) {
      nextDirectionRef.current = newDirection;
    }
  }, []);

  // Pan responder for swipe controls
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderRelease: (_, gestureState) => {
        const { dx, dy } = gestureState;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        // Ignore small movements
        if (absX < 10 && absY < 10) return;

        if (absX > absY) {
          // Horizontal swipe
          if (dx > 0) {
            setDirection('RIGHT');
          } else {
            setDirection('LEFT');
          }
        } else {
          // Vertical swipe
          if (dy > 0) {
            setDirection('DOWN');
          } else {
            setDirection('UP');
          }
        }
      },
    })
  ).current;

  // Handle button press for directional pad
  const handleDirectionPress = useCallback((direction: Direction) => {
    setDirection(direction);
  }, [setDirection]);

  // Game loop - Classic Snake mechanics
  const gameLoop = useCallback(() => {
    setGameState(prevState => {
      if (prevState.gameOver) return prevState;

      const newDirection = nextDirectionRef.current;

      // Validate direction change one more time against current game state
      const opposites: Record<Direction, Direction> = {
        UP: 'DOWN',
        DOWN: 'UP',
        LEFT: 'RIGHT',
        RIGHT: 'LEFT',
      };

      // Use current direction from state if new direction is invalid
      const validDirection = opposites[prevState.direction] === newDirection
        ? prevState.direction
        : newDirection;

      // Update the current direction ref for next input validation
      currentDirectionRef.current = validDirection;

      const head = prevState.snake[0];
      let newHead: Position;

      // Calculate new head position
      switch (validDirection) {
        case 'UP':
          newHead = { x: head.x, y: head.y - 1 };
          break;
        case 'DOWN':
          newHead = { x: head.x, y: head.y + 1 };
          break;
        case 'LEFT':
          newHead = { x: head.x - 1, y: head.y };
          break;
        case 'RIGHT':
          newHead = { x: head.x + 1, y: head.y };
          break;
      }

      // Check wall collision
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        return { ...prevState, gameOver: true };
      }

      // Check self collision (check against body, not including the tail which will move)
      const willCollide = prevState.snake.slice(0, -1).some(
        segment => segment.x === newHead.x && segment.y === newHead.y
      );

      if (willCollide) {
        return { ...prevState, gameOver: true };
      }

      // Check if food is eaten
      const ateFood = newHead.x === prevState.food.x && newHead.y === prevState.food.y;

      let newSnake: Position[];
      let newFood = prevState.food;
      let newScore = prevState.score;

      if (ateFood) {
        // Grow snake: add new head, keep all segments including tail
        newSnake = [newHead, ...prevState.snake];
        newFood = spawnFood(newSnake);
        newScore += POINTS_PER_FOOD;
      } else {
        // Move snake: add new head, remove tail
        newSnake = [newHead, ...prevState.snake.slice(0, -1)];
      }

      return {
        ...prevState,
        snake: newSnake,
        direction: validDirection,
        food: newFood,
        score: newScore,
        gameOver: false,
      };
    });
  }, []);

  // Handle game over
  const handleGameOver = useCallback(async () => {
    try {
      const savedScore = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      const currentHighScore = savedScore ? parseInt(savedScore, 10) : 0;

      // Update high score if needed
      if (gameState.score > currentHighScore) {
        await AsyncStorage.setItem(HIGH_SCORE_KEY, gameState.score.toString());
      }

      // Check if score qualifies for leaderboard and add it
      const qualifiesForLeaderboard = await isTopScore(gameState.score);
      let newScoreId: string | undefined;

      if (qualifiesForLeaderboard && gameState.score > 0) {
        // Add to leaderboard and get the entry ID
        const entryId = await addScoreToLeaderboard(gameState.score);
        if (entryId) {
          newScoreId = entryId;
        }
      }

      // Navigate to game over screen after a short delay
      setTimeout(() => {
        router.push({
          pathname: '/gameover',
          params: {
            score: gameState.score.toString(),
            newScoreId: newScoreId || '',
          },
        });
      }, 1000);
    } catch (error) {
      console.error('Failed to save high score:', error);
    }
  }, [gameState.score, router]);

  // Setup game loop
  useEffect(() => {
    if (gameState.gameOver) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
      handleGameOver();
      return;
    }

    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }

    gameLoopRef.current = setInterval(gameLoop, gameState.speed);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameState.speed, gameState.gameOver, gameLoop, handleGameOver]);

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      <StatusBar barStyle="light-content" />

      {/* Score Display */}
      <View style={styles.scoreContainer}>
        <Text style={styles.scoreText}>SCORE: {gameState.score}</Text>
      </View>

      {/* Game Grid */}
      <View
        style={[
          styles.gridContainer,
          { width: gridWidth, height: gridHeight },
        ]}
      >
        {/* Grid Lines */}
        {Array.from({ length: GRID_SIZE + 1 }).map((_, i) => (
          <React.Fragment key={`grid-${i}`}>
            {/* Horizontal lines */}
            <View
              style={[
                styles.gridLine,
                styles.horizontalLine,
                { top: i * cellSize, width: gridWidth },
              ]}
            />
            {/* Vertical lines */}
            <View
              style={[
                styles.gridLine,
                styles.verticalLine,
                { left: i * cellSize, height: gridHeight },
              ]}
            />
          </React.Fragment>
        ))}

        {/* Snake Body */}
        {gameState.snake.map((segment, index) => (
          <View
            key={`snake-${index}`}
            style={[
              styles.cell,
              styles.snakeCell,
              {
                left: segment.x * cellSize + 1,
                top: segment.y * cellSize + 1,
                width: cellSize - 2,
                height: cellSize - 2,
              },
            ]}
          />
        ))}

        {/* Food */}
        <View
          style={[
            styles.cell,
            styles.foodCell,
            {
              left: gameState.food.x * cellSize + 2,
              top: gameState.food.y * cellSize + 2,
              width: cellSize - 4,
              height: cellSize - 4,
            },
          ]}
        />
      </View>

      {/* Directional Controls */}
      <DirectionalPad
        onDirectionPress={handleDirectionPress}
        currentDirection={gameState.direction}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scoreContainer: {
    position: 'absolute',
    top: 60,
    alignItems: 'center',
  },
  scoreText: {
    fontFamily: 'Orbitron_700Bold',
    fontSize: 24,
    color: COLORS.primary,
    letterSpacing: 2,
  },
  gridContainer: {
    position: 'relative',
    backgroundColor: COLORS.background,
  },
  gridLine: {
    position: 'absolute',
    backgroundColor: COLORS.gridLine,
    opacity: 0.15,
  },
  horizontalLine: {
    height: 1,
  },
  verticalLine: {
    width: 1,
  },
  cell: {
    position: 'absolute',
  },
  snakeCell: {
    backgroundColor: COLORS.snake,
    shadowColor: COLORS.snake,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
  foodCell: {
    backgroundColor: COLORS.food,
    borderRadius: 100,
    shadowColor: COLORS.food,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 5,
  },
});
