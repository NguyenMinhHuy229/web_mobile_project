// Man hinh chinh (HomeScreen)
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function HomeScreen({ navigation, user, onSelectStudent }) {
  const [intro, setIntro] = useState('Đang tải...');
  const [students, setStudents] = useState([]);

  useEffect(() => {
    apiRequest('/api/info')
      .then((res) => setIntro(res.info.home_intro))
      .catch(() => setIntro('Hệ thống Quản lý Điểm Trường Phổ Thông.'));

    if (user && user.role === 'admin') {
      apiRequest('/api/admin/overview')
        .then((res) => setStudents(res.students))
        .catch(() => setStudents([]));
    } else {
      setStudents([]);
    }
  }, [user]);

  function openStudent(code) {
    onSelectStudent(code);
    navigation.navigate('Bảng điểm');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Hệ Thống Quản Lý Điểm Trường Phổ Thông</Text>
        <Text style={styles.heroText}>{intro}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Tra Cứu Nhanh</Text>
        {!user ? (
          <TouchableOpacity style={styles.btnAccent} onPress={() => navigation.navigate('Tài khoản')}>
            <Text style={styles.btnText}>Đăng nhập xem điểm</Text>
          </TouchableOpacity>
        ) : user.role === 'user' ? (
          <TouchableOpacity style={styles.btn} onPress={() => openStudent(user.student_code)}>
            <Text style={styles.btnText}>Xem Bảng Điểm ({user.student_code})</Text>
          </TouchableOpacity>
        ) : (
          students.map((s) => (
            <TouchableOpacity key={s.student_code} style={styles.row} onPress={() => openStudent(s.student_code)}>
              <Text style={styles.rowText}>{s.student_code} — {s.full_name} ({s.class_name})</Text>
              <Text style={styles.link}>Xem &rarr;</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Quy Chế Tính Điểm</Text>
        <Text style={styles.muted}>ĐTB môn = (Thường xuyên ×1 + Giữa kỳ ×2 + Cuối kỳ ×3) / 6.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>8 Môn Học Phổ Thông</Text>
        <Text style={styles.muted}>Toán học, Ngữ văn, Tiếng Anh, Vật lý, Hóa học, Sinh học, Lịch sử, Tin học.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Hướng Dẫn Tra Cứu</Text>
        <Text style={styles.muted}>Đăng nhập bằng mã học sinh (HS001, HS002, HS003) để xem điểm Học kỳ 1, Học kỳ 2 và gửi bình luận đánh giá.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  hero: { backgroundColor: '#0F4C5C', borderRadius: 10, padding: 18, marginBottom: 14 },
  heroTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 8 },
  heroText: { fontSize: 13.5, color: '#E2E8F0', lineHeight: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  muted: { fontSize: 13.5, color: '#475569' },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnAccent: { backgroundColor: '#D97706', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  rowText: { fontSize: 14, color: '#1E293B' },
  link: { color: '#0F4C5C', fontWeight: 'bold' },
});
