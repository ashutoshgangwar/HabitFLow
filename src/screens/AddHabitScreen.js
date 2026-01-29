import React, {useState} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {getHabits, saveHabits} from '../utils/storage';
import notifee, {TriggerType, RepeatFrequency} from '@notifee/react-native';
import {scale, verticalScale, moderateScale} from 'react-native-size-matters';

export default function AddHabitScreen({navigation}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('health');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('09:00');
  const [reminderFrequency, setReminderFrequency] = useState('daily');
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState('');
  const [amPm, setAmPm] = useState('AM');
  const [showAmPm, setShowAmPm] = useState(false);

  const categories = [
    {id: 'health', label: '🏃 Health & Fitness', color: '#4CAF50'},
    {id: 'learning', label: '📚 Learning', color: '#2196F3'},
    {id: 'productivity', label: '⚡ Productivity', color: '#FF9800'},
    {id: 'mindfulness', label: '🧘 Mindfulness', color: '#9C27B0'},
    {id: 'social', label: '👥 Social', color: '#E91E63'},
    {id: 'other', label: '🎯 Other', color: '#607D8B'},
  ];

  const reminderFrequencies = [
    {id: 'daily', label: 'Once daily', interval: 24},
    {id: 'every12hours', label: 'Every 12 hours', interval: 12},
    {id: 'every6hours', label: 'Every 6 hours', interval: 6},
    {id: 'every4hours', label: 'Every 4 hours', interval: 4},
    {id: 'every2hours', label: 'Every 2 hours', interval: 2},
    {id: 'every1hour', label: 'Every 1 hour', interval: 1},
  ];

  const validateHabit = () => {
    if (!name.trim()) {
      Alert.alert('Missing Information', 'Please enter a habit name.');
      return false;
    }

    if (name.trim().length < 2) {
      Alert.alert(
        'Invalid Name',
        'Habit name must be at least 2 characters long.',
      );
      return false;
    }

    return true;
  };

  const validateTime = time => {
    // Supports: 09:00, 9:00, 9 AM, 9:30 PM, 12 am
    const regex24 = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    const regex12 = /^(0?[1-9]|1[0-2])(:[0-5][0-9])?\s?(AM|PM)$/i;
    return regex24.test(time.trim()) || regex12.test(time.trim());
  };

  const checkDuplicateHabit = async habitName => {
    const habits = await getHabits();
    return habits.some(
      habit =>
        habit.name.toLowerCase().trim() === habitName.toLowerCase().trim(),
    );
  };

  const formatTime = () => {
    let [h, m = '00'] = time.split(':');
    h = parseInt(h, 10);
    m = parseInt(m, 10);

    if (h < 1 || h > 12 || m > 59) return '09:00';

    if (amPm === 'AM' && h === 12) h = 0;
    if (amPm === 'PM' && h !== 12) h += 12;

    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const scheduleReminder = async habitName => {
    if (!reminderEnabled) return;

    try {
      await notifee.requestPermission();

      await notifee.createChannel({
        id: 'habit-reminders',
        name: 'Habit Reminders',
      });

      const frequency = reminderFrequencies.find(
        f => f.id === reminderFrequency,
      );
      if (!frequency) return;

      const intervalHours = frequency.interval;
      let notificationsPerDay = 24 / intervalHours;

      if (notificationsPerDay > 12) {
        notificationsPerDay = 12;
      }

      for (let i = 0; i < notificationsPerDay; i++) {
        const formattedTime = formatTime(reminderTime);
        const [hours, minutes] = formattedTime.split(':').map(Number);

        const now = new Date();
        const reminderDate = new Date(now);

        const totalHours = (hours + i * intervalHours) % 24;
        reminderDate.setHours(totalHours, minutes, 0, 0);

        if (reminderDate <= now) {
          reminderDate.setDate(reminderDate.getDate() + 1);
        }

        await notifee.createTriggerNotification(
          {
            id: `${habitName.replace(/[^a-zA-Z0-9]/g, '_')}_${i}`,
            title: 'Habit Reminder',
            body: `Time to work on your habit: ${habitName} 🔥`,
            android: {
              channelId: 'habit-reminders',
            },
          },
          {
            type: TriggerType.TIMESTAMP,
            timestamp: reminderDate.getTime(),
            repeatFrequency: RepeatFrequency.DAILY, // ✅ FIXED
          },
        );
      }
    } catch (error) {
      console.error('Error scheduling reminder:', error);
      throw error;
    }
  };

  const addHabit = async () => {
    if (!validateHabit()) return;

    setLoading(true);

    try {
      // Check for duplicate habits
      const isDuplicate = await checkDuplicateHabit(name);
      if (isDuplicate) {
        Alert.alert(
          'Duplicate Habit',
          'You already have a habit with this name. Please choose a different name.',
          [{text: 'OK'}],
        );
        setLoading(false);
        return;
      }

      const habits = await getHabits();
      const newHabit = {
        id: Date.now(),
        name: name.trim(),
        description: description.trim(),
        category,
        reminderEnabled,
        reminderTime,
        reminderFrequency,
        createdAt: new Date().toISOString(),
        color: categories.find(cat => cat.id === category)?.color || '#607D8B',
      };

      habits.push(newHabit);
      await saveHabits(habits);

      // Try to schedule reminder if enabled (don't fail if it doesn't work)
      if (reminderEnabled) {
        try {
          await scheduleReminder(newHabit.name);
        } catch (reminderError) {
          console.error(
            'Failed to schedule reminder, but habit was created:',
            reminderError,
          );
          // Don't show error to user, habit is still created
        }
      }

      Alert.alert(
        'Habit Created! 🎉',
        `"${newHabit.name}" has been added to your habits. Stay consistent!`,
        [{text: 'Great!', onPress: () => navigation.goBack()}],
      );
    } catch (error) {
      console.error('Error adding habit:', error);
      Alert.alert('Error', 'Failed to create habit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Create New Habit</Text>
            <Text style={styles.headerSubtitle}>
              Build a better you, one habit at a time
            </Text>
          </View>

          {/* Habit Name */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Habit Name *</Text>
            <TextInput
              placeholder="e.g., Drink 8 glasses of water"
              value={name}
              onChangeText={setName}
              style={styles.textInput}
              maxLength={50}
              autoFocus
            />
            <Text style={styles.helperText}>{name.length}/50 characters</Text>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description (Optional)</Text>
            <TextInput
              placeholder="Add more details about your habit..."
              value={description}
              onChangeText={setDescription}
              style={[styles.textInput, styles.multilineInput]}
              multiline
              maxLength={200}
              textAlignVertical="top"
            />
            <Text style={styles.helperText}>
              {description.length}/200 characters
            </Text>
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category</Text>
            <View style={styles.categoryGrid}>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryButton,
                    category === cat.id && {backgroundColor: cat.color},
                  ]}
                  onPress={() => setCategory(cat.id)}>
                  <Text
                    style={[
                      styles.categoryText,
                      category === cat.id && styles.categoryTextSelected,
                    ]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Reminder Settings */}
          <View style={styles.section}>
            <View style={styles.reminderHeader}>
              <Text style={styles.sectionTitle}>Daily Reminder</Text>
              <TouchableOpacity
                style={[styles.toggle, reminderEnabled && styles.toggleEnabled]}
                onPress={() => setReminderEnabled(!reminderEnabled)}>
                <View
                  style={[
                    styles.toggleKnob,
                    reminderEnabled && styles.toggleKnobEnabled,
                  ]}
                />
              </TouchableOpacity>
            </View>

            {reminderEnabled && (
              <View style={styles.reminderTimeContainer}>
                <View style={styles.timeRow}>
                  <Text style={styles.reminderLabel}>Remind me at:</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <TextInput
                      value={time}
                      onChangeText={setTime}
                      placeholder="9:30"
                      keyboardType="default"
                      style={styles.timeInput}
                    />

                    <View style={styles.ampmWrapper}>
                      <TouchableOpacity
                        style={styles.ampmButton}
                        onPress={() => setShowAmPm(!showAmPm)}>
                        <Text style={styles.ampmText}>{amPm} ▾</Text>
                      </TouchableOpacity>

                      {showAmPm && (
                        <View style={styles.ampmDropdown}>
                          {['AM', 'PM'].map(v => (
                            <TouchableOpacity
                              key={v}
                              style={styles.ampmItem}
                              onPress={() => {
                                setAmPm(v);
                                setShowAmPm(false);
                              }}>
                              <Text style={styles.ampmItemText}>{v}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  </View>
                </View>
                <Text style={styles.reminderLabel}>Frequency:</Text>
                <View style={styles.frequencyContainer}>
                  {reminderFrequencies.map(freq => (
                    <TouchableOpacity
                      key={freq.id}
                      style={[
                        styles.frequencyButton,
                        reminderFrequency === freq.id &&
                          styles.frequencyButtonSelected,
                      ]}
                      onPress={() => setReminderFrequency(freq.id)}>
                      <Text
                        style={[
                          styles.frequencyText,
                          reminderFrequency === freq.id &&
                            styles.frequencyTextSelected,
                        ]}>
                        {freq.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => navigation.goBack()}
              disabled={loading}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.createButton,
                loading && styles.createButtonDisabled,
              ]}
              onPress={addHabit}
              disabled={loading}>
              <Text
                style={[
                  styles.createButtonText,
                  loading && styles.createButtonTextDisabled,
                ]}>
                {loading ? 'Creating...' : 'Create Habit'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: scale(20),
  },
  header: {
    marginBottom: verticalScale(24),
  },
  headerTitle: {
    fontSize: moderateScale(28),
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: verticalScale(8),
  },
  headerSubtitle: {
    fontSize: moderateScale(16),
    color: '#6C757D',
    lineHeight: moderateScale(22),
  },
  section: {
    marginBottom: verticalScale(24),
  },
  sectionTitle: {
    fontSize: moderateScale(18),
    fontWeight: '600',
    color: '#212529',
    marginBottom: verticalScale(12),
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: moderateScale(12),
    padding: scale(16),
    fontSize: moderateScale(16),
    backgroundColor: '#FFFFFF',
    color: '#212529',
  },
  multilineInput: {
    height: verticalScale(80),
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: moderateScale(12),
    color: '#6C757D',
    marginTop: verticalScale(4),
    textAlign: 'right',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
  },
  categoryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(16),
    minWidth: scale(140),
    alignItems: 'center',
  },
  categoryText: {
    fontSize: moderateScale(14),
    color: '#495057',
    fontWeight: '500',
  },
  categoryTextSelected: {
    color: '#FFFFFF',
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggle: {
    width: moderateScale(50),
    height: moderateScale(28),
    borderRadius: moderateScale(14),
    backgroundColor: '#DEE2E6',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleEnabled: {
    backgroundColor: '#4CAF50',
  },
  toggleKnob: {
    width: moderateScale(24),
    height: moderateScale(24),
    borderRadius: moderateScale(12),
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleKnobEnabled: {
    alignSelf: 'flex-end',
  },
  reminderTimeContainer: {
    marginTop: verticalScale(16),
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: verticalScale(12),
  },

  reminderLabel: {
    fontSize: moderateScale(16),
    color: '#495057',
    marginRight: scale(12),
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: moderateScale(8),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(10),
    fontSize: moderateScale(16),
    backgroundColor: '#FFF',
  },
  ampmWrapper: {
    marginLeft: scale(8),
    position: 'relative',
  },

  ampmButton: {
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: moderateScale(8),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(14),
    backgroundColor: '#FFF',
  },

  ampmText: {
    fontSize: moderateScale(16),
    fontWeight: '600',
  },

  ampmDropdown: {
    position: 'absolute',
    top: verticalScale(48),
    right: 0,
    width: scale(70),
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: moderateScale(8),
    zIndex: 999,
  },

  ampmItem: {
    padding: scale(10),
    alignItems: 'center',
  },

  ampmItemText: {
    fontSize: moderateScale(14),
  },
  frequencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: verticalScale(8),
    gap: scale(8),
  },
  frequencyButton: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(20),
    borderWidth: 1,
    borderColor: '#DEE2E6',
    backgroundColor: '#FFFFFF',
  },
  frequencyButtonSelected: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  frequencyText: {
    fontSize: moderateScale(14),
    color: '#495057',
  },
  frequencyTextSelected: {
    color: '#FFFFFF',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: verticalScale(32),
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    paddingVertical: verticalScale(16),
    alignItems: 'center',
    borderRadius: moderateScale(12),
  },
  cancelButtonText: {
    fontSize: moderateScale(16),
    color: '#6C757D',
    fontWeight: '500',
  },
  createButton: {
    flex: 2,
    backgroundColor: '#007AFF',
    paddingVertical: verticalScale(16),
    alignItems: 'center',
    borderRadius: moderateScale(12),
  },
  createButtonDisabled: {
    backgroundColor: '#B8D4F0',
  },
  createButtonText: {
    fontSize: moderateScale(16),
    color: '#FFFFFF',
    fontWeight: '600',
  },
  createButtonTextDisabled: {
    color: '#FFFFFF',
  },
});
