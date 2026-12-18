// MAN HINH BANG DIEM THEO MA HOC SINH + BINH LUAN & DANH GIA
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../api';

export default function StudentScreen({ navigation, user, selectedCode, onSelectStudent }) {
  const [semester, setSemester] = useState('HK1');
  const [data, setData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  // Xac dinh ma hoc sinh can xem
  let activeCode = null;
  if (user) {
    if (user.role === 'admin') {
      activeCode = selectedCode || 'HS001';
    } else {
      activeCode = user.student_code;
    }
  }

  useEffect(() => {
    if (user) {
      setAuthorName(user.full_name || '');
    } else {
      setAuthorName('');
    }
    setAuthorEmail('');
  }, [user?.username, user?.full_name]);

  async function loadStudent() {
    if (!user) {
      setData(null);
      setStudents([]);
      return;
    }

    setLoading(true);
    try {
      let targetCode = activeCode;

      if (user.role === 'admin') {
        const listRes = await apiRequest('/api/admin/students');
        const list = listRes.students || [];
        setStudents(list);

        if (list.length === 0) {
          setData(null);
          return;
        }

        // Kiem tra ma dang chon co ton tai trong danh sach khong
        let exists = false;
        for (let i = 0; i < list.length; i++) {
          if (list[i].student_code === targetCode) exists = true;
        }
        if (!exists) {
          targetCode = list[0].student_code;
          onSelectStudent(targetCode);
        }
      }

      if (!targetCode) return;
      const res = await apiRequest('/api/students/' + encodeURIComponent(targetCode));
      setData(res);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudent();
  }, [user, activeCode]);

  async function handleComment() {
    if (!authorName.trim() || !authorEmail.trim() || !content.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ tên, email và nội dung.');
      return;
    }

    setSending(true);
    try {
      const body = {
        author_name: authorName.trim(),
        author_email: authorEmail.trim(),
        rating: rating,
        content: content.trim(),
      };
      const res = await apiRequest('/api/students/' + encodeURIComponent(activeCode) + '/comments', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      Alert.alert('Thành công', res.message);
      setContent('');
      await loadStudent();
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSending(false);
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

  const gradeList = data && data.grades ? data.grades[semester] || [] : [];
  const summary = data && data.summary ? data.summary[semester] : null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body}>
      {user.role === 'admin' && students.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.label}>Chọn mã học sinh (Quản trị):</Text>
          <View style={styles.rowWrap}>
            {students.map((s) => {
              const isSelected = s.student_code === activeCode;
              return (
                <TouchableOpacity
                  key={s.student_code}
                  style={[styles.chip, isSelected && styles.chipActive]}
                  onPress={() => onSelectStudent(s.student_code)}
                >
                  <Text style={isSelected ? styles.chipTextActive : styles.chipText}>
                    {s.student_code}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {loading && !data ? (
        <ActivityIndicator size="large" color="#0F4C5C" style={{ marginTop: 32 }} />
      ) : data ? (
        <>
          <View style={styles.card}>
            <Text style={styles.title}>{data.student.full_name} ({data.student.student_code})</Text>
            <Text style={styles.muted}>Lớp: {data.student.class_name} • Năm học: {data.student.school_year}</Text>

            <View style={styles.rowWrap}>
              {['HK1', 'HK2'].map((sem) => {
                const isSelected = semester === sem;
                return (
                  <TouchableOpacity
                    key={sem}
                    style={[styles.chip, isSelected && styles.chipActive]}
                    onPress={() => setSemester(sem)}
                  >
                    <Text style={isSelected ? styles.chipTextActive : styles.chipText}>
                      {sem === 'HK1' ? 'Học kỳ 1' : 'Học kỳ 2'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.tHead}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>Môn học</Text>
              <Text style={styles.th}>TX</Text>
              <Text style={styles.th}>GK</Text>
              <Text style={styles.th}>CK</Text>
              <Text style={styles.th}>ĐTB</Text>
            </View>

            {gradeList.map((g) => (
              <View key={g.id} style={styles.tRow}>
                <Text style={[styles.td, { flex: 2, textAlign: 'left', fontWeight: '600' }]}>{g.subject_name}</Text>
                <Text style={styles.td}>{g.tx_score.toFixed(1)}</Text>
                <Text style={styles.td}>{g.midterm_score.toFixed(1)}</Text>
                <Text style={styles.td}>{g.final_score.toFixed(1)}</Text>
                <Text style={[styles.td, { fontWeight: 'bold', color: '#0F4C5C' }]}>{g.avg_score.toFixed(2)}</Text>
              </View>
            ))}

            {summary ? (
              <Text style={styles.summary}>
                ĐTB {semester}: {summary.avg ?? '--'} — Xếp loại: {summary.rank}
              </Text>
            ) : null}
          </View>

          {user.role === 'user' ? (
            <View style={styles.card}>
              <Text style={styles.title}>Gửi Bình Luận &amp; Đánh Giá</Text>
              <TextInput style={styles.input} value={authorName} onChangeText={setAuthorName} placeholder="Tên của bạn *" />
              <TextInput
                style={styles.input}
                value={authorEmail}
                onChangeText={setAuthorEmail}
                placeholder="Email liên hệ *"
                autoCapitalize="none"
              />
              <View style={styles.rowWrap}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.chip, rating === s && styles.starActive]}
                    onPress={() => setRating(s)}
                  >
                    <Text style={styles.chipText}>★ {s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                value={content}
                onChangeText={setContent}
                placeholder="Nhập bình luận hoặc góp ý về điểm..."
                multiline
              />
              <TouchableOpacity style={styles.btn} onPress={handleComment} disabled={sending}>
                {sending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Gửi bình luận</Text>}
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.title}>Bình Luận Công Khai ({data.comments.length})</Text>
            {data.comments.length === 0 ? (
              <Text style={styles.muted}>Chưa có bình luận nào.</Text>
            ) : (
              data.comments.map((c) => (
                <View key={c.id} style={styles.comment}>
                  <Text style={styles.commentHead}>
                    {c.author_name} — <Text style={styles.stars}>{'★'.repeat(c.rating)}</Text>
                  </Text>
                  <Text style={styles.muted}>{c.author_email}</Text>
                  <Text>{c.content}</Text>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7F9' },
  body: { padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#DCE3EA' },
  title: { fontSize: 16.5, fontWeight: 'bold', color: '#0F4C5C', marginBottom: 8 },
  label: { fontSize: 13.5, fontWeight: '600', marginBottom: 8, color: '#1E293B' },
  muted: { fontSize: 12.5, color: '#64748B', marginBottom: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#E2E8F0' },
  chipActive: { backgroundColor: '#0F4C5C' },
  starActive: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#D97706' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  chipTextActive: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  tHead: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 8, borderRadius: 6 },
  th: { flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: 12.5, color: '#0F4C5C' },
  tRow: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  td: { flex: 1, textAlign: 'center', fontSize: 13, color: '#1E293B' },
  summary: { marginTop: 10, fontWeight: 'bold', color: '#0F4C5C', fontSize: 14 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 10 },
  btn: { backgroundColor: '#0F4C5C', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold' },
  comment: { backgroundColor: '#F8FAFC', borderRadius: 8, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  commentHead: { fontWeight: 'bold', color: '#1E293B' },
  stars: { color: '#D97706' },
});
