// Man hinh bang diem theo ma hoc sinh + binh luan & danh gia (StudentScreen)
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function StudentScreen({ navigation, user, selectedCode, onSelectStudent }) {
  const [semester, setSemester] = useState('HK1');
  const [data, setData] = useState(null);
  const [students, setStudents] = useState([]);

  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');

  const code = user ? (user.role === 'admin' ? selectedCode : user.student_code) : null;

  useEffect(() => {
    setAuthorName(user ? user.full_name : '');
    setAuthorEmail('');
  }, [user]);

  async function loadData() {
    if (!user) return;
    try {
      if (user.role === 'admin') {
        const listRes = await apiRequest('/api/admin/students');
        setStudents(listRes.students);
      }
      const res = await apiRequest('/api/students/' + code);
      setData(res);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, [user, code]);

  async function handleComment() {
    try {
      const res = await apiRequest('/api/students/' + code + '/comments', 'POST', {
        author_name: authorName.trim(),
        author_email: authorEmail.trim(),
        rating: rating,
        content: content.trim(),
      });
      Alert.alert('Thành công', res.message);
      setContent('');
      loadData();
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Vui lòng đăng nhập để xem bảng điểm</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Tài khoản')}>
          <Text style={styles.btnText}>Đi tới Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!data) {
    return <View style={styles.center}><Text>Đang tải bảng điểm...</Text></View>;
  }

  const list = data.grades[semester];
  const sum = data.summary[semester];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      {user.role === 'admin' ? (
        <View style={styles.card}>
          <Text style={styles.muted}>Chọn mã học sinh:</Text>
          <View style={styles.row}>
            {students.map((s) => (
              <TouchableOpacity
                key={s.student_code}
                style={[styles.chip, s.student_code === code && styles.chipActive]}
                onPress={() => onSelectStudent(s.student_code)}
              >
                <Text style={s.student_code === code ? styles.white : styles.dark}>{s.student_code}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.title}>{data.student.full_name} ({data.student.student_code})</Text>
        <Text style={styles.muted}>Lớp: {data.student.class_name}</Text>

        <View style={styles.row}>
          <TouchableOpacity style={[styles.chip, semester === 'HK1' && styles.chipActive]} onPress={() => setSemester('HK1')}>
            <Text style={semester === 'HK1' ? styles.white : styles.dark}>Học kỳ 1</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.chip, semester === 'HK2' && styles.chipActive]} onPress={() => setSemester('HK2')}>
            <Text style={semester === 'HK2' ? styles.white : styles.dark}>Học kỳ 2</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tHead}>
          <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>Môn</Text>
          <Text style={styles.th}>TX</Text>
          <Text style={styles.th}>GK</Text>
          <Text style={styles.th}>CK</Text>
          <Text style={styles.th}>ĐTB</Text>
        </View>
        {list.map((g) => (
          <View key={g.id} style={styles.tRow}>
            <Text style={[styles.td, { flex: 2, textAlign: 'left' }]}>{g.subject_name}</Text>
            <Text style={styles.td}>{g.tx_score.toFixed(1)}</Text>
            <Text style={styles.td}>{g.midterm_score.toFixed(1)}</Text>
            <Text style={styles.td}>{g.final_score.toFixed(1)}</Text>
            <Text style={[styles.td, { fontWeight: 'bold' }]}>{g.avg_score.toFixed(2)}</Text>
          </View>
        ))}
        <Text style={styles.summary}>ĐTB {semester}: {sum.avg} ({sum.rank})</Text>
      </View>

      {user.role === 'user' ? (
        <View style={styles.card}>
          <Text style={styles.title}>Bình Luận &amp; Đánh Giá</Text>
          <TextInput style={styles.input} value={authorName} onChangeText={setAuthorName} placeholder="Tên của bạn" />
          <TextInput style={styles.input} value={authorEmail} onChangeText={setAuthorEmail} placeholder="Email" autoCapitalize="none" />
          <View style={styles.row}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity key={s} style={[styles.chip, rating === s && styles.starActive]} onPress={() => setRating(s)}>
                <Text>★ {s}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.input} value={content} onChangeText={setContent} placeholder="Nội dung bình luận..." multiline />
          <TouchableOpacity style={styles.btn} onPress={handleComment}>
            <Text style={styles.btnText}>Gửi bình luận</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.title}>Bình Luận Công Khai ({data.comments.length})</Text>
        {data.comments.map((c) => (
          <View key={c.id} style={styles.comment}>
            <Text style={{ fontWeight: 'bold' }}>{c.author_name} ({'★'.repeat(c.rating)})</Text>
            <Text style={styles.muted}>{c.author_email}</Text>
            <Text>{c.content}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  muted: { fontSize: 12.5, color: '#64748B', marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: '#E2E8F0' },
  chipActive: { backgroundColor: '#0F4C5C' },
  starActive: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#D97706' },
  white: { color: '#FFFFFF', fontWeight: 'bold' },
  dark: { color: '#1E293B', fontWeight: 'bold' },
  tHead: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 8 },
  th: { flex: 1, textAlign: 'center', fontWeight: 'bold', color: '#0F4C5C' },
  tRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  td: { flex: 1, textAlign: 'center' },
  summary: { marginTop: 10, fontWeight: 'bold', color: '#0F4C5C' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 10 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
  comment: { backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, marginBottom: 8 },
});
