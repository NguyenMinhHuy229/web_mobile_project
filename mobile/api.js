// =====================================================================
// KET NOI API VOI MAY CHU EXPRESS & LUU JWT BAO MAT (expo-secure-store)
// Neu chay tren dien thoai that qua Expo Go: doi 10.0.2.2 thanh IP Wi-Fi may tinh
// =====================================================================

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const SERVER_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

const TOKEN_KEY = 'school_portal_jwt';

export async function saveToken(token) {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getSavedToken() {
  try {
    if (Platform.OS === 'web') return null;
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearToken() {
  try {
    if (Platform.OS === 'web') return;
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Bo qua neu chua co token
  }
}

export async function apiRequest(path, options = {}) {
  const token = await getSavedToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${SERVER_URL}${path}`, {
      credentials: 'omit',
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Không kết nối được tới máy chủ (${SERVER_URL}). Hãy kiểm tra server đã bật.`);
  }

  const data = await res.json().catch(() => ({ ok: false, message: 'Phản hồi không hợp lệ.' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || `Lỗi máy chủ (${res.status})`);
  }
  return data;
}
