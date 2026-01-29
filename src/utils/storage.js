import AsyncStorage from '@react-native-async-storage/async-storage';

const HABITS_KEY = 'habits';
const COMPLETIONS_KEY = 'habit_completions';

// Get today's date in YYYY-MM-DD format
const getTodayDate = () => {
  const today = new Date();
  return today.toISOString().split('T')[0];
};

// Get date string for a specific date
const getDateString = (date) => {
  return date.toISOString().split('T')[0];
};

export const saveHabits = async (habits) => {
  await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(habits));
};

export const getHabits = async () => {
  const data = await AsyncStorage.getItem(HABITS_KEY);
  return data ? JSON.parse(data) : [];
};

// Save habit completion for a specific date
export const saveHabitCompletion = async (habitId, date = getTodayDate(), completed = true) => {
  const completions = await getHabitCompletions();
  const key = `${habitId}_${date}`;

  if (completed) {
    completions[key] = { habitId, date, completed: true, timestamp: Date.now() };
  } else {
    delete completions[key];
  }

  await AsyncStorage.setItem(COMPLETIONS_KEY, JSON.stringify(completions));
  return completions;
};

// Get all habit completions
export const getHabitCompletions = async () => {
  const data = await AsyncStorage.getItem(COMPLETIONS_KEY);
  return data ? JSON.parse(data) : {};
};

// Check if habit is completed for a specific date
export const isHabitCompleted = async (habitId, date = getTodayDate()) => {
  const completions = await getHabitCompletions();
  const key = `${habitId}_${date}`;
  return !!completions[key];
};

// Get completion streak for a habit
export const getHabitStreak = async (habitId) => {
  const completions = await getHabitCompletions();
  const today = new Date();
  let streak = 0;
  let currentDate = new Date(today);

  // Check backwards from today
  while (true) {
    const dateStr = getDateString(currentDate);
    const key = `${habitId}_${dateStr}`;

    if (completions[key]) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
};

// Get habit completion history for calendar
export const getHabitCompletionHistory = async (habitId) => {
  const completions = await getHabitCompletions();
  const history = {};

  Object.keys(completions).forEach(key => {
    if (key.startsWith(`${habitId}_`)) {
      const [, date] = key.split('_');
      history[date] = completions[key];
    }
  });

  return history;
};

// Get all completions for calendar view
export const getAllCompletionsForCalendar = async () => {
  const completions = await getHabitCompletions();
  const calendarData = {};

  Object.values(completions).forEach(completion => {
    if (!calendarData[completion.date]) {
      calendarData[completion.date] = [];
    }
    calendarData[completion.date].push(completion.habitId);
  });

  return calendarData;
};
