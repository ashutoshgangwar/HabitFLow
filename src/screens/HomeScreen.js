import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import * as Progress from 'react-native-progress';
import {scale, verticalScale, moderateScale} from 'react-native-size-matters';
import {
  getHabits,
  saveHabits,
  isHabitCompleted,
  saveHabitCompletion,
  getHabitStreak,
} from '../utils/storage';

export default function HomeScreen({navigation}) {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completedToday, setCompletedToday] = useState(new Set());

  useEffect(() => {
    loadHabits();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadHabits();
    });
    return unsubscribe;
  }, [navigation]);

  const loadHabits = async () => {
    try {
      const habitsData = await getHabits();
      const completionStatuses = new Set();

      const habitsWithStreaks = await Promise.all(
        habitsData.map(async habit => {
          const streak = await getHabitStreak(habit.id);
          const completed = await isHabitCompleted(habit.id);
          if (completed) completionStatuses.add(habit.id);
          return {...habit, currentStreak: streak};
        }),
      );

      setHabits(habitsWithStreaks);
      setCompletedToday(completionStatuses);
    } catch (error) {
      console.error('Error loading habits:', error);
      Alert.alert('Error', 'Failed to load habits');
    } finally {
      setLoading(false);
    }
  };

  const toggleHabitCompletion = async habitId => {
    try {
      const currentlyCompleted = completedToday.has(habitId);
      const newCompleted = !currentlyCompleted;

      await saveHabitCompletion(habitId, undefined, newCompleted);

      const newCompletedToday = new Set(completedToday);
      if (newCompleted) newCompletedToday.add(habitId);
      else newCompletedToday.delete(habitId);
      setCompletedToday(newCompletedToday);

      await loadHabits();

      const habit = habits.find(h => h.id === habitId);
      if (habit) {
        Alert.alert(
          newCompleted ? 'Great job! 🔥' : 'Habit unmarked',
          newCompleted
            ? `You've completed "${habit.name}" today!`
            : `"${habit.name}" has been unmarked for today.`,
        );
      }
    } catch (error) {
      console.error('Error toggling habit:', error);
      Alert.alert('Error', 'Failed to update habit completion');
    }
  };

  const deleteHabit = habitId => {
    Alert.alert(
      'Delete Habit',
      'Are you sure you want to delete this habit? This will also delete all completion history.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const updatedHabits = habits.filter(h => h.id !== habitId);
              await saveHabits(updatedHabits);
              setHabits(updatedHabits);
              setCompletedToday(prev => {
                const newSet = new Set(prev);
                newSet.delete(habitId);
                return newSet;
              });
            } catch (error) {
              console.error('Error deleting habit:', error);
              Alert.alert('Error', 'Failed to delete habit');
            }
          },
        },
      ],
    );
  };

  const renderHabitCard = ({item}) => {
    const isCompleted = completedToday.has(item.id);
    const progress = Math.min(item.currentStreak / 30, 1);

    return (
      <TouchableOpacity
        style={[styles.card, isCompleted && styles.completedCard]}
        onPress={() => toggleHabitCompletion(item.id)}
        onLongPress={() => deleteHabit(item.id)}
        activeOpacity={0.7}>
        <View style={styles.cardHeader}>
          <Text style={[styles.title, isCompleted && styles.completedText]}>
            {item.name}
          </Text>
          <View
            style={[
              styles.statusIndicator,
              isCompleted && styles.completedIndicator,
            ]}
          />
        </View>

        <View style={styles.streakContainer}>
          <Text
            style={[styles.streakText, isCompleted && styles.completedText]}>
            🔥 Current Streak: {item.currentStreak} days
          </Text>
          <Text
            style={[
              styles.bestStreakText,
              isCompleted && styles.completedText,
            ]}>
            🏆 Best: {item.currentStreak} days
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <Progress.Bar
            progress={progress}
            width={200}
            height={8}
            color={isCompleted ? '#4CAF50' : '#2196F3'}
            unfilledColor="#E0E0E0"
            borderWidth={0}
            borderRadius={4}
          />
          <Text
            style={[styles.progressText, isCompleted && styles.completedText]}>
            {item.currentStreak}/30 days goal
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>🎯</Text>
      <Text style={styles.emptyTitle}>No habits yet!</Text>
      <Text style={styles.emptySubtitle}>
        Start building better habits by adding your first one below.
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your habits...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View style={{flex: 1}}>
          <Text style={styles.headerTitle}>My Habits</Text>
          <Text style={styles.headerSubtitle}>
            {completedToday.size} of {habits.length} completed today
          </Text>
        </View>

        <TouchableOpacity
          style={styles.chatTab}
              onPress={() => navigation.navigate('Chat')}>
          <Text style={styles.chatTabText}>Chat</Text>
        </TouchableOpacity>
      </View>

      {/* Habits List */}
      <FlatList
        data={habits}
        keyExtractor={item => item.id.toString()}
        renderItem={renderHabitCard}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={
          habits.length === 0 ? styles.emptyListContainer : styles.listContainer
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.calendarBtn}
          onPress={() => navigation.navigate('Calendar')}>
          <Text style={styles.calendarBtnText}>📅 View Calendar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddHabit')}>
          <Text style={styles.addBtnText}>+ Add New Habit</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F8F9FA'},
  header: {
    padding: scale(20),
    paddingBottom: verticalScale(10),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: moderateScale(28),
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: verticalScale(4),
  },
  headerSubtitle: {fontSize: moderateScale(16), color: '#6C757D'},
  chatTab: {
    backgroundColor: '#007AFF',
    paddingVertical: verticalScale(6),
    paddingHorizontal: scale(16),
    borderRadius: moderateScale(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: scale(10),
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  chatTabText: {color: '#fff', fontWeight: 'bold', fontSize: moderateScale(14)},

  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {fontSize: moderateScale(16), color: '#6C757D'},

  listContainer: {padding: scale(20)},
  emptyListContainer: {flex: 1, justifyContent: 'center', padding: scale(20)},
  emptyContainer: {alignItems: 'center', paddingVertical: verticalScale(40)},
  emptyEmoji: {fontSize: moderateScale(64), marginBottom: verticalScale(16)},
  emptyTitle: {
    fontSize: moderateScale(24),
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: moderateScale(16),
    color: '#6C757D',
    textAlign: 'center',
    lineHeight: moderateScale(22),
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: scale(20),
    marginBottom: verticalScale(12),
    borderRadius: moderateScale(16),
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  completedCard: {borderColor: '#4CAF50', backgroundColor: '#F8FFF8'},
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  title: {
    fontSize: moderateScale(18),
    fontWeight: '600',
    color: '#212529',
    flex: 1,
  },
  completedText: {color: '#4CAF50', textDecorationLine: 'line-through'},
  statusIndicator: {
    width: moderateScale(12),
    height: moderateScale(12),
    borderRadius: moderateScale(6),
    backgroundColor: '#DEE2E6',
  },
  completedIndicator: {backgroundColor: '#4CAF50'},
  streakContainer: {marginBottom: verticalScale(12)},
  streakText: {
    fontSize: moderateScale(14),
    color: '#495057',
    marginBottom: verticalScale(2),
  },
  bestStreakText: {fontSize: moderateScale(12), color: '#6C757D'},
  progressContainer: {alignItems: 'center'},
  progressText: {
    fontSize: moderateScale(12),
    color: '#6C757D',
    marginTop: verticalScale(6),
  },

  bottomContainer: {
    padding: scale(20),
    paddingTop: verticalScale(10),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E9ECEF',
  },
  calendarBtn: {
    backgroundColor: '#F8F9FA',
    paddingVertical: verticalScale(14),
    paddingHorizontal: scale(20),
    alignItems: 'center',
    borderRadius: moderateScale(12),
    marginBottom: verticalScale(12),
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  calendarBtnText: {
    color: '#495057',
    fontSize: moderateScale(16),
    fontWeight: '500',
  },
  addBtn: {
    backgroundColor: '#007AFF',
    paddingVertical: verticalScale(16),
    paddingHorizontal: scale(20),
    alignItems: 'center',
    borderRadius: moderateScale(12),
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: moderateScale(16),
    fontWeight: '600',
  },
});
