// MAN HINH Y KIEN VA LIEN HE (CONTACT SCREEN)
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function ContactScreen({ user }) {
  const [info, setInfo] = useState(null);
  const [senderName, setSenderName] = useState(user?.full_name || '');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setSenderName(user?.full_name || '');
  }, [user?.username, user?.full_name]);

  useEffect(() => {
    apiRequest('/api/info')
      .then((res) => setInfo(res.info))
      .catch(() => setInfo(null));
  }, []);

  async function handleSubmit() {
    if (!senderName.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ họ tên, email và nội dung.');
      return;
    }
    setSending(true);
    try {
      const res = await apiRequest('/api/contacts', {
        method: 'POST',
        body: JSON.stringify({
          sender_name: senderName.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      Alert.alert('Thành công', res.message);
      setMessage('');
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      <View style={styles.card}>
        <Text style={styles.title}>Giới Thiệu &amp; Liên Hệ</Text>
        <Text style={styles.text}>{info?.about_intro || 'Hệ thống Quản lý Điểm Trường Phổ Thông.'}</Text>
        <Text style={styles.contact}>{info?.contact_info || 'Phòng Giáo vụ — Email: giaovu@school.edu.vn'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Gửi Ý Kiến Liên Hệ</Text>
        <TextInput style={styles.input} value={senderName} onChangeText={setSenderName} placeholder="Họ và tên *" />
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email liên hệ *"
          autoCapitalize="none"
        />
        <TextInput
          style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
          value={message}
          onChangeText={setMessage}
          placeholder="Nội dung ý kiến / câu hỏi..."
          multiline
        />
        <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={sending}>
          {sending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Gửi liên hệ</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 17, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  text: { fontSize: 13.5, color: '#334155', lineHeight: 20, marginBottom: 10 },
  contact: { fontSize: 13, color: '#0F4C5C', backgroundColor: '#F0F9FF', padding: 10, borderRadius: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 10 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
});
