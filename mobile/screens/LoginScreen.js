// Man hinh dang nhap / dang xuat (LoginScreen)
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest, clearToken, saveToken } from '../api';

export default function LoginScreen({ navigation, user, onAuthChange }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  async function handleLogin() {
    try {
      const res = await apiRequest('/api/login', 'POST', { username: username.trim(), password: password });
      await saveToken(res.token);
      onAuthChange(res.user);
      setPassword('');
      navigation.navigate('Bảng điểm');
    } catch (err) {
      Alert.alert('Đăng nhập thất bại', err.message);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/logout', 'POST');
    } catch {}
    await clearToken();
    onAuthChange(null);
    Alert.alert('Thông báo', 'Đã đăng xuất.');
  }

  if (user) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.title}>Thông Tin Tài Khoản</Text>
          <Text style={styles.line}>Họ tên: {user.full_name}</Text>
          <Text style={styles.line}>Tên đăng nhập: {user.username}</Text>
          <Text style={styles.line}>Vai trò: {user.role === 'admin' ? 'Quản trị viên' : 'Học sinh'}</Text>
          <TouchableOpacity style={styles.btnDanger} onPress={handleLogout}>
            <Text style={styles.btnText}>Đăng Xuất</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      <View style={styles.card}>
        <Text style={styles.title}>Đăng Nhập</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Tên đăng nhập (HS001 hoặc admin)"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Mật khẩu"
          secureTextEntry
        />
        <TouchableOpacity style={styles.btn} onPress={handleLogin}>
          <Text style={styles.btnText}>Đăng Nhập</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>Mẫu: admin / Admin@123 | HS001..HS003 / 123456</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 18, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 12 },
  line: { fontSize: 14.5, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 12 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnDanger: { backgroundColor: '#DC2626', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
  hint: { marginTop: 12, fontSize: 12.5, color: '#64748B' },
});
