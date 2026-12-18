// Man hinh y kien va lien he (ContactScreen)
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function ContactScreen({ user }) {
  const [info, setInfo] = useState({ about_intro: '', contact_info: '' });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setName(user ? user.full_name : '');
  }, [user]);

  useEffect(() => {
    apiRequest('/api/info')
      .then((res) => setInfo(res.info))
      .catch(() => {});
  }, []);

  async function handleSubmit() {
    try {
      const res = await apiRequest('/api/contacts', 'POST', {
        sender_name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      Alert.alert('Thành công', res.message);
      setMessage('');
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      <View style={styles.card}>
        <Text style={styles.title}>Giới Thiệu &amp; Liên Hệ</Text>
        <Text style={styles.text}>{info.about_intro}</Text>
        <Text style={styles.contact}>{info.contact_info}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Gửi Ý Kiến Liên Hệ</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Họ và tên" />
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" />
        <TextInput style={[styles.input, { minHeight: 80 }]} value={message} onChangeText={setMessage} placeholder="Nội dung ý kiến..." multiline />
        <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
          <Text style={styles.btnText}>Gửi liên hệ</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 17, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  text: { fontSize: 13.5, color: '#334155', marginBottom: 10 },
  contact: { fontSize: 13, color: '#0F4C5C', backgroundColor: '#F0F9FF', padding: 10, borderRadius: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 10 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
});
