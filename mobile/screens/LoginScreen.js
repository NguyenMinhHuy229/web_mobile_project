// =====================================================================
// MAN HINH DANG NHAP / DANG XUAT (LOGIN SCREEN)
// Goi POST /api/login, luu JWT vao expo-secure-store
// =====================================================================

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiRequest, clearToken, saveToken } from '../api';

export default function LoginScreen({ navigation, user, onAuthChange }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin() {
    if (!username.trim() || !password) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      await saveToken(res.token);
      onAuthChange(res.user);
      setPassword('');
      Alert.alert('Đăng nhập thành công', `Xin chào ${res.user.full_name}!`);
      navigation.navigate('Bảng điểm');
    } catch (err) {
      Alert.alert('Đăng nhập thất bại', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/logout', { method: 'POST' });
    } catch {
      // Van xoa token o may ke ca khi mat mang
    }
    await clearToken();
    onAuthChange(null);
    Alert.alert('Đã đăng xuất', 'Phiên đăng nhập đã được xóa an toàn.');
  }

  if (user) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>Thông Tin Tài Khoản</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Họ và tên:</Text>
            <Text style={styles.value}>{user.full_name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Tên đăng nhập:</Text>
            <Text style={styles.value}>{user.username}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Vai trò:</Text>
            <Text style={styles.roleBadge}>
              {user.role === 'admin' ? 'Quản trị viên (admin)' : 'Học sinh / Phụ huynh (user)'}
            </Text>
          </View>
          {user.student_code ? (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Mã học sinh:</Text>
              <Text style={styles.value}>{user.student_code}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Bảng điểm')}>
            <Text style={styles.btnText}>Mở Màn Hình Bảng Điểm</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dangerBtn} onPress={handleLogout}>
            <Text style={styles.btnText}>Đăng Xuất</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Đăng Nhập Hệ Thống</Text>
        <Text style={styles.subtitle}>
          Nhập tài khoản quản trị hoặc mã học sinh để xem bảng điểm và gửi bình luận.
        </Text>

        <Text style={styles.fieldLabel}>Tên đăng nhập / Mã học sinh</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Ví dụ: HS001 hoặc admin"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.fieldLabel}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Nhập mật khẩu"
          secureTextEntry
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Đăng Nhập</Text>}
        </TouchableOpacity>

        <View style={styles.demoBox}>
          <Text style={styles.demoTitle}>Tài khoản mẫu dùng thử:</Text>
          <Text style={styles.demoLine}>• Quản trị viên: admin / Admin@123</Text>
          <Text style={styles.demoLine}>• Học sinh: HS001, HS002, HS003 / 123456</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  title: { fontSize: 20, fontWeight: '800', color: '#0F4C5C', marginBottom: 6 },
  subtitle: { fontSize: 13.5, color: '#64748B', marginBottom: 16, lineHeight: 20 },
  fieldLabel: { fontSize: 13.5, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
  },
  primaryBtn: {
    backgroundColor: '#0F4C5C',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  dangerBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  label: { fontSize: 14, color: '#64748B' },
  value: { fontSize: 14.5, fontWeight: '700', color: '#1E293B' },
  roleBadge: {
    backgroundColor: '#FEF3C7',
    color: '#B45309',
    fontWeight: '700',
    fontSize: 12.5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  demoBox: {
    marginTop: 18,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94A3B8',
  },
  demoTitle: { fontWeight: '700', color: '#0F4C5C', marginBottom: 4 },
  demoLine: { fontSize: 13, color: '#334155', marginTop: 2 },
});
