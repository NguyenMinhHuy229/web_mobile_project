// MAN HINH CHINH (HOME SCREEN)
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function HomeScreen({ navigation, user, onSelectStudent }) {
  const [info, setInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest('/api/info');
        setInfo(res.info);
        if (user?.role === 'admin') {
          const st = await apiRequest('/api/admin/students');
          setStudents(st.students || []);
        } else {
          setStudents([]);
        }
      } catch {
        setInfo(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  function openStudent(code) {
    onSelectStudent(code);
    navigation.navigate('Bảng điểm');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Hệ Thống Quản Lý Điểm Trường Phổ Thông</Text>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" style={{ marginTop: 10 }} />
        ) : (
          <Text style={styles.heroText}>
            {info?.home_intro || 'Tra cứu bảng điểm 8 môn học và gửi phản hồi trực tiếp trên điện thoại.'}
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Tra Cứu Nhanh</Text>
        {!user ? (
          <>
            <Text style={styles.muted}>Đăng nhập bằng mã học sinh hoặc tài khoản quản trị để xem bảng điểm.</Text>
            <TouchableOpacity style={styles.btnAccent} onPress={() => navigation.navigate('Tài khoản')}>
              <Text style={styles.btnText}>Đăng nhập ngay</Text>
            </TouchableOpacity>
          </>
        ) : user.role === 'user' ? (
          <>
            <Text style={styles.muted}>Xin chào {user.full_name} (Mã HS: {user.student_code})</Text>
            <TouchableOpacity style={styles.btn} onPress={() => openStudent(user.student_code)}>
              <Text style={styles.btnText}>Xem Bảng Điểm Của Tôi</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.muted}>Xin chào Quản trị viên. Chọn mã học sinh để xem bảng điểm:</Text>
            {students.map((s) => (
              <TouchableOpacity key={s.student_code} style={styles.row} onPress={() => openStudent(s.student_code)}>
                <Text style={styles.rowTitle}>{s.student_code} — {s.full_name} ({s.class_name})</Text>
                <Text style={styles.link}>Xem &rarr;</Text>
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Quy Chế Tính Điểm</Text>
        <Text style={styles.muted}>
          Điểm trung bình mỗi môn được tính từ 3 đầu điểm: Thường xuyên (×1), Giữa kỳ (×2), Cuối kỳ (×3), chia 6.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  hero: { backgroundColor: '#0F4C5C', borderRadius: 12, padding: 18, marginBottom: 14 },
  heroTitle: { fontSize: 19, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 8 },
  heroText: { fontSize: 13.5, color: '#E2E8F0', lineHeight: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  muted: { fontSize: 13.5, color: '#475569', marginBottom: 10, lineHeight: 20 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnAccent: { backgroundColor: '#D97706', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14.5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  rowTitle: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  link: { color: '#0F4C5C', fontWeight: 'bold' },
});
