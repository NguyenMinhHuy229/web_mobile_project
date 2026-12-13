// =====================================================================
// MAN HINH Y KIEN VA LIEN HE (CONTACT SCREEN)
// Tai thong tin truong tu GET /api/info & gui y kien qua POST /api/contacts
// =====================================================================

import React, { useEffect, useState } from 'react';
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
import { apiRequest } from '../api';

export default function ContactScreen({ user }) {
  const [info, setInfo] = useState(null);
  const [senderName, setSenderName] = useState(user?.full_name || '');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSenderName(user?.full_name || '');
  }, [user?.username, user?.full_name]);

  useEffect(() => {
    apiRequest('/api/info')
      .then((res) => setInfo(res.info))
      .catch(() => setInfo(null));
  }, []);

  async function handleSubmit() {
    if (!senderName.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ họ tên, email và nội dung liên hệ.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/contacts', {
        method: 'POST',
        body: JSON.stringify({
          sender_name: senderName.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      Alert.alert('Đã gửi thành công', res.message || 'Cảm ơn bạn đã gửi ý kiến tới nhà trường!');
      setMessage('');
    } catch (err) {
      Alert.alert('Lỗi gửi liên hệ', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Giới Thiệu Trường THPT Chu Văn An</Text>
        <Text style={styles.body}>
          {info?.about_intro || 'Hệ thống quản lý và tra cứu điểm phổ thông trực tuyến.'}
        </Text>
        <View style={styles.contactBox}>
          <Text style={styles.contactLabel}>Thông tin liên hệ:</Text>
          <Text style={styles.contactText}>
            {info?.contact_info || 'Số 10 Thụy Khuê, Tây Hồ, Hà Nội | Email: giaovu@thptchuvanan.edu.vn'}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Gửi Ý Kiến &amp; Liên Hệ</Text>
        <Text style={styles.muted}>Tin nhắn của bạn sẽ được lưu trực tiếp về Ban Giám Hiệu.</Text>

        <Text style={styles.label}>Họ và tên *</Text>
        <TextInput
          style={styles.input}
          value={senderName}
          onChangeText={setSenderName}
          placeholder="Nhập họ tên của bạn"
        />

        <Text style={styles.label}>Email liên hệ *</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="example@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Nội dung ý kiến *</Text>
        <TextInput
          style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
          value={message}
          onChangeText={setMessage}
          placeholder="Nhập câu hỏi, góp ý hoặc yêu cầu hỗ trợ..."
          multiline
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Gửi Ý Kiến Liên Hệ</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  title: { fontSize: 18, fontWeight: '800', color: '#0F4C5C', marginBottom: 8 },
  body: { fontSize: 14, color: '#334155', lineHeight: 21, marginBottom: 12 },
  muted: { fontSize: 13, color: '#64748B', marginBottom: 14 },
  contactBox: {
    backgroundColor: '#F0F9FF',
    borderLeftWidth: 4,
    borderLeftColor: '#0F4C5C',
    padding: 12,
    borderRadius: 8,
  },
  contactLabel: { fontSize: 13, fontWeight: '700', color: '#0F4C5C', marginBottom: 4 },
  contactText: { fontSize: 13.5, color: '#1E293B', lineHeight: 20 },
  label: { fontSize: 13.5, fontWeight: '600', color: '#1E293B', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  primaryBtn: {
    backgroundColor: '#0F4C5C',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
