// =====================================================================
// MAN HINH CHINH (HOME SCREEN)
// Hien thi gioi thieu truong, loi tat xem bang diem, chon ma HS (admin) & cai dat IP may chu
// =====================================================================

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiRequest, getServerUrl, setServerUrl } from '../api';

export default function HomeScreen({ navigation, user, onSelectStudent }) {
  const [info, setInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [serverInput, setServerInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadData() {
    try {
      const currentUrl = await getServerUrl();
      setServerInput(currentUrl);

      const infoRes = await apiRequest('/api/info');
      setInfo(infoRes.info);

      if (user && user.role === 'admin') {
        const stRes = await apiRequest('/api/admin/students');
        setStudents(stRes.students || []);
      } else {
        setStudents([]);
      }
    } catch (err) {
      setInfo(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user]);

  async function handleSaveServer() {
    const saved = await setServerUrl(serverInput);
    setServerInput(saved);
    try {
      const res = await apiRequest('/api/info');
      setInfo(res.info);
      Alert.alert('Kết nối thành công', `Đã kết nối tới máy chủ:\n${saved}`);
      loadData();
    } catch (err) {
      Alert.alert('Chưa kết nối được', err.message);
    }
  }

  function openStudent(code) {
    onSelectStudent(code);
    navigation.navigate('Bảng điểm');
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
        />
      }
    >
      {/* Banner dau trang */}
      <View style={styles.hero}>
        <Text style={styles.badge}>NĂM HỌC 2026 – 2027</Text>
        <Text style={styles.heroTitle}>THPT Chu Văn An</Text>
        <Text style={styles.heroSub}>Ứng dụng Tra cứu &amp; Quản lý Điểm Phổ Thông</Text>
        {loading ? (
          <ActivityIndicator color="#FDE68A" style={{ marginTop: 12 }} />
        ) : (
          <Text style={styles.heroDesc}>
            {info?.home_intro || 'Chưa kết nối tới máy chủ. Vui lòng kiểm tra địa chỉ Server bên dưới.'}
          </Text>
        )}
      </View>

      {/* The trang thai tai khoan & loi tat */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Truy Cập Nhanh</Text>
        {user ? (
          <>
            <Text style={styles.welcome}>
              Xin chào <Text style={styles.bold}>{user.full_name}</Text> ({user.role === 'admin' ? 'Quản trị viên' : `Mã HS: ${user.student_code}`})
            </Text>
            {user.role === 'user' && user.student_code ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => openStudent(user.student_code)}>
                <Text style={styles.primaryBtnText}>Xem Bảng Điểm Của Tôi ({user.student_code})</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.muted}>Chọn mã học sinh để xem bảng điểm &amp; bình luận:</Text>
                {students.map((s) => (
                  <TouchableOpacity
                    key={s.student_code}
                    style={styles.studentRow}
                    onPress={() => openStudent(s.student_code)}
                  >
                    <View>
                      <Text style={styles.studentCode}>{s.student_code} — {s.full_name}</Text>
                      <Text style={styles.muted}>Lớp {s.class_name} &bull; {s.school_year}</Text>
                    </View>
                    <Text style={styles.linkText}>Xem &rarr;</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={styles.muted}>Đăng nhập bằng mã học sinh hoặc tài khoản quản trị để xem bảng điểm và gửi đánh giá.</Text>
            <TouchableOpacity style={styles.accentBtn} onPress={() => navigation.navigate('Tài khoản')}>
              <Text style={styles.primaryBtnText}>Đi tới Đăng nhập</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* The thong tin 8 mon & lien he */}
      <View style={styles.rowCards}>
        <View style={styles.miniCard}>
          <Text style={styles.miniNum}>8</Text>
          <Text style={styles.miniLabel}>Môn học chuẩn</Text>
        </View>
        <View style={styles.miniCard}>
          <Text style={styles.miniNum}>HK1 / HK2</Text>
          <Text style={styles.miniLabel}>3 cột điểm TT22</Text>
        </View>
      </View>

      {/* O cau hinh dia chi Server IP cho Expo Go */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Cấu Hình Địa Chỉ Máy Chủ (Server API)</Text>
        <Text style={styles.muted}>
          Android Emulator dùng mặc định http://10.0.2.2:3000. Điện thoại thật dùng IP Wi-Fi của máy tính (ví dụ: http://192.168.1.10:3000).
        </Text>
        <TextInput
          style={styles.input}
          value={serverInput}
          onChangeText={setServerInput}
          placeholder="http://10.0.2.2:3000"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleSaveServer}>
          <Text style={styles.secondaryBtnText}>Lưu &amp; Kiểm Tra Kết Nối</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  hero: {
    backgroundColor: '#0F4C5C',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(217,119,6,0.28)',
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 14, color: '#BAE6FD', marginTop: 2, marginBottom: 10 },
  heroDesc: { fontSize: 13.5, color: '#E2E8F0', lineHeight: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F4C5C', marginBottom: 8 },
  welcome: { fontSize: 14.5, color: '#1E293B', marginBottom: 12 },
  bold: { fontWeight: '700' },
  muted: { fontSize: 13, color: '#64748B', marginBottom: 8, lineHeight: 19 },
  primaryBtn: {
    backgroundColor: '#0F4C5C',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  accentBtn: {
    backgroundColor: '#D97706',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#1E293B', fontWeight: '700', fontSize: 14 },
  studentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  studentCode: { fontSize: 14.5, fontWeight: '700', color: '#1E293B' },
  linkText: { color: '#0F4C5C', fontWeight: '700' },
  rowCards: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  miniCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderTopWidth: 3,
    borderTopColor: '#D97706',
  },
  miniNum: { fontSize: 18, fontWeight: '800', color: '#0F4C5C' },
  miniLabel: { fontSize: 12.5, color: '#64748B', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
});
