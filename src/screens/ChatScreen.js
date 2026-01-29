import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Keyboard,
} from 'react-native';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';

export default function ChatScreen() {
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef();

  // Scroll to bottom whenever chat updates
  useEffect(() => {
    if (flatListRef.current) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [chat]);

  const sendMessage = async () => {
    if (!message.trim()) return;

    const userMessage = { role: 'user', content: message.trim() };
    setChat(prev => [...prev, userMessage]);
    setMessage('');
    setLoading(true);
    Keyboard.dismiss(); // hide keyboard

    try {
      const res = await fetch('http://10.54.240.173:3000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage.content }),
      });
      const data = await res.json();
      setChat(prev => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      console.error(err);
      setChat(prev => [
        ...prev,
        { role: 'assistant', content: 'Error connecting to server.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }) => (
    <View
      style={[
        styles.bubble,
        item.role === 'user' ? styles.userBubble : styles.aiBubble,
      ]}
    >
      <Text style={item.role === 'user' ? styles.userText : styles.aiText}>
        {item.content}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? verticalScale(100) : verticalScale(70)}
      >
        {/* Chat messages */}
        <FlatList
          ref={flatListRef}
          data={chat}
          keyExtractor={(_, i) => i.toString()}
          renderItem={renderMessage}
          contentContainerStyle={{ paddingVertical: verticalScale(10), paddingBottom: verticalScale(100) }}
          showsVerticalScrollIndicator={false}
        />

        {/* Loading indicator */}
        {loading && <Text style={styles.typing}>AI is typing...</Text>}

        {/* Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={message}
            onChangeText={setMessage}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
            <Text style={styles.sendText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F6FA', padding: verticalScale(10) },
  container: { flex: 1 },
  bubble: {
    maxWidth: '80%',
    padding: moderateScale(12),
    marginVertical: verticalScale(4),
    borderRadius: moderateScale(20),
  },
  userBubble: {
    backgroundColor: '#007AFF',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 0,
  },
  aiBubble: {
    backgroundColor: '#E5E5EA',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 0,
  },
  userText: { color: '#fff', fontSize: moderateScale(16) },
  aiText: { color: '#000', fontSize: moderateScale(16) },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(10),
    marginBottom: verticalScale(20),
    paddingVertical: verticalScale(5),
    backgroundColor: '#F4F6FA',
    borderTopWidth: 1,
    borderTopColor: '#ccc',
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: moderateScale(25),
    paddingHorizontal: scale(15),
    height: verticalScale(50),
    borderWidth: 1,
    borderColor: '#ccc',
  },
  sendButton: {
    marginLeft: scale(10),
    backgroundColor: '#007AFF',
    borderRadius: moderateScale(25),
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(12),
  },
  sendText: { color: '#fff', fontWeight: 'bold', fontSize: moderateScale(14) },
  typing: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: '#555',
    marginBottom: verticalScale(5),
    fontSize: moderateScale(14),
  },
});
