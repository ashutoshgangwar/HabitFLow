import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Text,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { moderateScale, scale, verticalScale } from 'react-native-size-matters';
import { getHabits, getAllCompletionsForCalendar, getHabitCompletionHistory } from '../utils/storage';

export default function CalendarScreen({ navigation }) {
  const [habits, setHabits] = useState([]);
  const [markedDates, setMarkedDates] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDateHabits, setSelectedDateHabits] = useState([]);
  const [loading, setLoading] = useState(true);
 


  useEffect(() => {
    loadCalendarData();
  }, []);

  const loadCalendarData = async () => {
    try {
      const [habitsData, completionsData] = await Promise.all([
        getHabits(),
        getAllCompletionsForCalendar()
      ]);

      setHabits(habitsData);

      // Create marked dates for calendar
      const calendarMarkedDates = {};

      Object.entries(completionsData).forEach(([date, habitIds]) => {
        const completedCount = habitIds.length;
        const totalHabits = habitsData.length;

        // Color coding based on completion percentage
        let dotColor = '#FF6B6B'; // Red for low completion
        if (completedCount === totalHabits) {
          dotColor = '#4CAF50'; // Green for full completion
        } else if (completedCount >= totalHabits * 0.5) {
          dotColor = '#FFC107'; // Yellow for partial completion
        }

        calendarMarkedDates[date] = {
          marked: true,
          dotColor,
          selected: date === selectedDate,
          selectedColor: '#007AFF',
        };
      });

      setMarkedDates(calendarMarkedDates);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onDayPress = async (day) => {
    const dateString = day.dateString;
    setSelectedDate(dateString);

    try {
      // Get habits completed on this date
      const completedHabits = [];
      const completionsData = await getAllCompletionsForCalendar();

      if (completionsData[dateString]) {
        const completedHabitIds = completionsData[dateString];
        const completedHabitsData = habits.filter(habit =>
          completedHabitIds.includes(habit.id)
        );
        completedHabits.push(...completedHabitsData);
      }

      setSelectedDateHabits(completedHabits);

      // Update marked dates to show selection
      const updatedMarkedDates = { ...markedDates };
      Object.keys(updatedMarkedDates).forEach(date => {
        updatedMarkedDates[date] = {
          ...updatedMarkedDates[date],
          selected: date === dateString,
        };
      });
      setMarkedDates(updatedMarkedDates);
    } catch (error) {
      console.error('Error loading date details:', error);
    }
  };

  const getCompletionStats = () => {
    const totalDays = Object.keys(markedDates).length;
    const fullCompletionDays = Object.values(markedDates).filter(
      day => day.dotColor === '#4CAF50'
    ).length;
    const partialCompletionDays = Object.values(markedDates).filter(
      day => day.dotColor === '#FFC107'
    ).length;

    return { totalDays, fullCompletionDays, partialCompletionDays };
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const { totalDays, fullCompletionDays, partialCompletionDays } = getCompletionStats();

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading calendar...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Habit Calendar</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{totalDays}</Text>
          <Text style={styles.statLabel}>Active Days</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{fullCompletionDays}</Text>
          <Text style={styles.statLabel}>Perfect Days</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{partialCompletionDays}</Text>
          <Text style={styles.statLabel}>Partial Days</Text>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Legend:</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
            <Text style={styles.legendText}>All habits completed</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FFC107' }]} />
            <Text style={styles.legendText}>Some habits completed</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FF6B6B' }]} />
            <Text style={styles.legendText}>Few habits completed</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Calendar */}
        <View style={styles.calendarContainer}>
          <Calendar
            markedDates={markedDates}
            onDayPress={onDayPress}
            theme={{
              backgroundColor: '#FFFFFF',
              calendarBackground: '#FFFFFF',
              textSectionTitleColor: '#212529',
              selectedDayBackgroundColor: '#007AFF',
              selectedDayTextColor: '#FFFFFF',
              todayTextColor: '#007AFF',
              dayTextColor: '#212529',
              textDisabledColor: '#D9E3F0',
              dotColor: '#007AFF',
              selectedDotColor: '#FFFFFF',
              arrowColor: '#007AFF',
              monthTextColor: '#212529',
              indicatorColor: '#007AFF',
              textDayFontSize: moderateScale(16),
              textMonthFontSize: moderateScale(18),
              textDayHeaderFontSize: moderateScale(14),
            }}
            style={styles.calendar}
          />
        </View>

        {/* Selected Date Details */}
        {selectedDate && (
          <View style={styles.dateDetailsContainer}>
            <Text style={styles.dateDetailsTitle}>
              {formatDate(selectedDate)}
            </Text>

            {selectedDateHabits.length > 0 ? (
              <View style={styles.completedHabitsContainer}>
                <Text style={styles.completedHabitsTitle}>
                  ✅ Completed Habits ({selectedDateHabits.length})
                </Text>
                {selectedDateHabits.map(habit => (
                  <View key={habit.id} style={styles.completedHabitItem}>
                    <Text style={[styles.completedHabitText, { color: habit.color }]}>
                      {habit.name}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <Text style={styles.noDataText}>No habits completed on this day</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: moderateScale(16),
    color: '#6C757D',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: scale(20),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    paddingVertical: verticalScale(8),
    paddingHorizontal: scale(12),
  },
  backButtonText: {
    fontSize: moderateScale(16),
    color: '#007AFF',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: moderateScale(20),
    fontWeight: 'bold',
    color: '#212529',
  },
  placeholder: {
    width: scale(60),
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    margin: scale(20),
    marginTop: 0,
    borderRadius: moderateScale(12),
    padding: scale(20),
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: moderateScale(24),
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: verticalScale(4),
  },
  statLabel: {
    fontSize: moderateScale(12),
    color: '#6C757D',
    textAlign: 'center',
  },
  legendContainer: {
    backgroundColor: '#FFFFFF',
    margin: scale(20),
    marginTop: 0,
    borderRadius: moderateScale(12),
    padding: scale(16),
  },
  legendTitle: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: '#212529',
    marginBottom: verticalScale(12),
  },
  legendItems: {
    gap: verticalScale(8),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: moderateScale(12),
    height: moderateScale(12),
    borderRadius: moderateScale(6),
    marginRight: scale(12),
  },
  legendText: {
    fontSize: moderateScale(14),
    color: '#495057',
  },
  scrollContainer: {
    flex: 1,
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    margin: scale(20),
    marginTop: 0,
    borderRadius: moderateScale(12),
    overflow: 'hidden',
  },
  calendar: {
    borderRadius: moderateScale(12),
  },
  dateDetailsContainer: {
    backgroundColor: '#FFFFFF',
    margin: scale(20),
    marginTop: 0,
    borderRadius: moderateScale(12),
    padding: scale(20),
    marginBottom: verticalScale(40),
  },
  dateDetailsTitle: {
    fontSize: moderateScale(18),
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: verticalScale(16),
  },
  completedHabitsContainer: {
    marginTop: verticalScale(8),
  },
  completedHabitsTitle: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: verticalScale(12),
  },
  completedHabitItem: {
    backgroundColor: '#F8FFF8',
    padding: scale(12),
    borderRadius: moderateScale(8),
    marginBottom: verticalScale(8),
    borderWidth: 1,
    borderColor: '#E8F5E8',
  },
  completedHabitText: {
    fontSize: moderateScale(16),
    fontWeight: '500',
  },
  noDataContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(20),
  },
  noDataText: {
    fontSize: moderateScale(16),
    color: '#6C757D',
    fontStyle: 'italic',
  },
});