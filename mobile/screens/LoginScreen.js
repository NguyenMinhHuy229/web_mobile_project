// MAN HINH DANG NHAP / DANG XUAT (LOGIN SCREEN)
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest, clearToken, saveToken } from '../api';

export default function LoginScreen({ navigation, user, onAuthChange }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!username.trim() || !password) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên đăng nhập và mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      await saveToken(res.token);
      onAuthChange(res.user);
      setPassword('');
      navigation.navigate('Bảng điểm');
    } catch (err) {
      Alert.alert('Đăng nhập thất bại', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/logout', { method: 'POST' });
    } catch {
      // Van xoa token tren dien thoai
    }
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
          <Text style={styles.line}>Vai trò: {user.role === 'admin' ? 'Quản trị viên (admin)' : 'Học sinh (user)'}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Bảng điểm')}>
            <Text style={styles.btnText}>Xem Bảng Điểm</Text>
          </TouchableOpacity>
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
        <Text style={styles.label}>Tên đăng nhập (hoặc Mã học sinh)</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="HS001 hoặc admin"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Nhập mật khẩu"
          secureTextEntry
        />

        <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Đăng Nhập</Text>}
        </TouchableOpacity>

        <Text style={styles.hint}>
          Tài khoản mẫu: admin / Admin@123 • Học sinh: HS001, HS002, HS003 / 123456
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 18, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 19, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 12 },
  label: { fontSize: 13.5, fontWeight: '600', marginBottom: 6, color: '#1E293B' },
  line: { fontSize: 14.5, marginBottom: 8, color: '#1E293B' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14.5, marginBottom: 12 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnDanger: { backgroundColor: '#DC2626', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14.5 },
  hint: { marginTop: 14, fontSize: 12.5, color: '#64748B', lineHeight: 19 },
});
