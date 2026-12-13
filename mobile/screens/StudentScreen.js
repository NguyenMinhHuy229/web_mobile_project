// =====================================================================
// MAN HINH HIEN THI NOI DUNG (BANG DIEM THEO MA HOC SINH) + BINH LUAN & DANH GIA
// Dong bo 100% qua API GET /api/students/:code va POST /api/students/:code/comments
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
import { apiRequest } from '../api';

export default function StudentScreen({ navigation, user, selectedCode, onSelectStudent }) {
  const [semester, setSemester] = useState('HK1');
  const [data, setData] = useState(null);
  const [adminStudents, setAdminStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // State form binh luan & danh gia (4 truong theo rubric)
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeCode = user ? (user.role === 'admin' ? selectedCode || 'HS001' : user.student_code) : null;

  useEffect(() => {
    setAuthorName(user ? user.full_name || '' : '');
    setAuthorEmail('');
  }, [user?.username, user?.full_name]);

  async function loadStudent() {
    if (!user) {
      setData(null);
      setAdminStudents([]);
      return;
    }
    setLoading(true);
    try {
      let targetCode = activeCode;

      // Neu la admin: tai danh sach hoc sinh truoc de chon fallback neu ma mac dinh HS001 da bi xoa
      if (user.role === 'admin') {
        const listRes = await apiRequest('/api/admin/students');
        const list = listRes.students || [];
        setAdminStudents(list);
        if (list.length === 0) {
          setData(null);
          return;
        }
        if (!list.some((s) => s.student_code === targetCode)) {
          targetCode = list[0].student_code;
          onSelectStudent(targetCode);
        }
      }

      if (!targetCode) {
        setData(null);
        return;
      }

      const res = await apiRequest(`/api/students/${encodeURIComponent(targetCode)}`);
      setData(res);
    } catch (err) {
      Alert.alert('Lỗi tải bảng điểm', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadStudent();
  }, [user, activeCode]);

  async function handleSubmitComment() {
    if (!authorName.trim() || !authorEmail.trim() || !content.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ tên, email và nội dung bình luận.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/students/${encodeURIComponent(activeCode)}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          author_name: authorName.trim(),
          author_email: authorEmail.trim(),
          rating,
          content: content.trim(),
        }),
      });
      Alert.alert('Thành công', res.message || 'Đã gửi bình luận và đánh giá!');
      setContent('');
      await loadStudent();
    } catch (err) {
      Alert.alert('Không gửi được bình luận', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.emptyTitle}>Vui lòng đăng nhập để xem bảng điểm</Text>
        <Text style={styles.muted}>Hệ thống bảo vệ bảng điểm theo từng mã học sinh.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Tài khoản')}>
          <Text style={styles.btnText}>Đăng nhập ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const gradeList = data?.grades?.[semester] || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadStudent();
          }}
        />
      }
    >
      {/* Thanh chon nhanh ma HS danh rieng cho admin */}
      {user.role === 'admin' && adminStudents.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.smallHeading}>Chuyển nhanh mã học sinh (Quyền Quản trị):</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
            {adminStudents.map((s) => (
              <TouchableOpacity
                key={s.student_code}
                style={[styles.chip, s.student_code === activeCode && styles.chipActive]}
                onPress={() => onSelectStudent(s.student_code)}
              >
                <Text style={[styles.chipText, s.student_code === activeCode && styles.chipTextActive]}>
                  {s.student_code} ({s.class_name})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {loading && !data ? (
        <ActivityIndicator size="large" color="#0F4C5C" style={{ marginTop: 40 }} />
      ) : data ? (
        <>
          {/* Ho so hoc sinh */}
          <View style={styles.card}>
            <Text style={styles.studentName}>{data.student.full_name}</Text>
            <Text style={styles.muted}>
              Mã HS: {data.student.student_code} &bull; Lớp: {data.student.class_name} &bull; Năm học: {data.student.school_year}
            </Text>

            <View style={styles.summaryRow}>
              <View style={styles.summaryBox}>
                <Text style={styles.sumLabel}>ĐTB HK1</Text>
                <Text style={styles.sumVal}>{data.summary.HK1.avg ?? '--'}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.sumLabel}>ĐTB HK2</Text>
                <Text style={styles.sumVal}>{data.summary.HK2.avg ?? '--'}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.sumLabel}>Cả năm</Text>
                <Text style={styles.sumVal}>
                  {data.summary.year.avg ?? '--'} ({data.summary.year.rank})
                </Text>
              </View>
            </View>
          </View>

          {/* Bang diem theo HK1 / HK2 */}
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Bảng Điểm 8 Môn</Text>
              <View style={styles.semTabs}>
                {['HK1', 'HK2'].map((sem) => (
                  <TouchableOpacity
                    key={sem}
                    style={[styles.semBtn, semester === sem && styles.semBtnActive]}
                    onPress={() => setSemester(sem)}
                  >
                    <Text style={[styles.semText, semester === sem && styles.semTextActive]}>{sem}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.tableHead}>
              <Text style={[styles.th, { flex: 2 }]}>Môn học</Text>
              <Text style={styles.th}>TX</Text>
              <Text style={styles.th}>GK</Text>
              <Text style={styles.th}>CK</Text>
              <Text style={styles.th}>ĐTB</Text>
            </View>

            {gradeList.length === 0 ? (
              <Text style={styles.muted}>Chưa có điểm cho {semester}.</Text>
            ) : (
              gradeList.map((g) => (
                <View key={g.id} style={styles.tableRow}>
                  <Text style={[styles.tdSubject, { flex: 2 }]}>{g.subject_name}</Text>
                  <Text style={styles.td}>{Number(g.tx_score).toFixed(1)}</Text>
                  <Text style={styles.td}>{Number(g.midterm_score).toFixed(1)}</Text>
                  <Text style={styles.td}>{Number(g.final_score).toFixed(1)}</Text>
                  <Text style={styles.tdAvg}>{Number(g.avg_score).toFixed(2)}</Text>
                </View>
              ))
            )}

            {data.student.teacher_note ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Nhận xét GVCN:</Text>
                <Text style={styles.noteText}>{data.student.teacher_note}</Text>
              </View>
            ) : null}
          </View>

          {/* Form gui binh luan & danh gia (Diem cong Mobile) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Bình Luận &amp; Đánh Giá Bảng Điểm</Text>
            <TextInput
              style={styles.input}
              value={authorName}
              onChangeText={setAuthorName}
              placeholder="Tên người gửi *"
            />
            <TextInput
              style={styles.input}
              value={authorEmail}
              onChangeText={setAuthorEmail}
              placeholder="Email liên hệ *"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.smallHeading}>Chọn điểm đánh giá (1 – 5 sao):</Text>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  style={[styles.starBtn, rating >= star && styles.starBtnActive]}
                  onPress={() => setRating(star)}
                >
                  <Text style={[styles.starText, rating >= star && styles.starTextActive]}>★ {star}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              value={content}
              onChangeText={setContent}
              placeholder="Nhập ý kiến phản hồi hoặc yêu cầu phúc khảo..."
              multiline
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitComment} disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.btnText}>Gửi Bình Luận &amp; Đánh Giá</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Danh sach binh luan cong khai */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Bình Luận Công Khai ({data.comments.length})</Text>
            {data.comments.length === 0 ? (
              <Text style={styles.muted}>Chưa có bình luận nào.</Text>
            ) : (
              data.comments.map((c) => (
                <View key={c.id} style={styles.commentItem}>
                  <View style={styles.commentTop}>
                    <Text style={styles.commentAuthor}>{c.author_name}</Text>
                    <Text style={styles.commentStars}>
                      {'★'.repeat(c.rating)}{'☆'.repeat(5 - c.rating)}
                    </Text>
                  </View>
                  <Text style={styles.commentEmail}>{c.author_email}</Text>
                  <Text style={styles.commentBody}>{c.content}</Text>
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
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#F8FAFC' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0F4C5C', marginBottom: 8, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  studentName: { fontSize: 20, fontWeight: '800', color: '#0F4C5C' },
  muted: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 10 },
  smallHeading: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 },
  chip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: '#0F4C5C', borderColor: '#0F4C5C' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  chipTextActive: { color: '#FFFFFF' },
  summaryRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  summaryBox: {
    flex: 1,
    backgroundColor: '#F0F9FF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  sumLabel: { fontSize: 11.5, color: '#64748B' },
  sumVal: { fontSize: 13.5, fontWeight: '800', color: '#0F4C5C', marginTop: 2 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F4C5C', marginBottom: 8 },
  semTabs: { flexDirection: 'row', gap: 6 },
  semBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#E2E8F0' },
  semBtnActive: { backgroundColor: '#0F4C5C' },
  semText: { fontWeight: '700', color: '#1E293B', fontSize: 13 },
  semTextActive: { color: '#FFFFFF' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  th: { flex: 1, fontWeight: '700', fontSize: 12.5, color: '#0A3642', textAlign: 'center' },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    alignItems: 'center',
  },
  tdSubject: { fontWeight: '600', color: '#1E293B', fontSize: 13.5 },
  td: { flex: 1, textAlign: 'center', color: '#334155', fontSize: 13 },
  tdAvg: { flex: 1, textAlign: 'center', fontWeight: '800', color: '#0F4C5C', fontSize: 13.5 },
  noteBox: {
    marginTop: 12,
    backgroundColor: '#FEFCE8',
    borderLeftWidth: 3,
    borderLeftColor: '#D97706',
    padding: 10,
    borderRadius: 6,
  },
  noteLabel: { fontSize: 12.5, fontWeight: '700', color: '#92400E' },
  noteText: { fontSize: 13, color: '#334155', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  starRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  starBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  starBtnActive: { backgroundColor: '#FEF3C7', borderColor: '#D97706' },
  starText: { fontSize: 13, color: '#64748B', fontWeight: '700' },
  starTextActive: { color: '#B45309' },
  primaryBtn: {
    backgroundColor: '#0F4C5C',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14.5 },
  commentItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  commentTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  commentAuthor: { fontWeight: '700', color: '#1E293B', fontSize: 14 },
  commentStars: { color: '#D97706', fontSize: 14 },
  commentEmail: { fontSize: 12, color: '#64748B', marginVertical: 3 },
  commentBody: { fontSize: 13.5, color: '#1E293B', lineHeight: 19 },
});
