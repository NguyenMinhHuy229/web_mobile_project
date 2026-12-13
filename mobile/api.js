// =====================================================================
// KET NOI API VOI MAY CHU EXPRESS & LUU TRU BAO MAT TREN DIEN THOAI
// - Luu JWT bang expo-secure-store (dung Slide 19 bai 11. Networking.pptx)
// - Luu dia chi Server IP bang AsyncStorage (dung bai 10. Data Storage.pptx)
// =====================================================================

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

// Mac dinh 10.0.2.2 la localhost cua may tinh khi chay tren Android Emulator.
// Khi chay tren dien thoai that qua Expo Go, doi sang http://<IP_WIFI_MAY_TINH>:3000 ngay tren Man hinh chinh.
export const DEFAULT_SERVER_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

const SERVER_URL_KEY = 'school_portal_server_url';
const TOKEN_KEY = 'school_portal_jwt_token';

export async function getServerUrl() {
  try {
    const saved = await AsyncStorage.getItem(SERVER_URL_KEY);
    return saved ? saved.replace(/\/+$/, '') : DEFAULT_SERVER_URL;
  } catch {
    return DEFAULT_SERVER_URL;
  }
}

export async function setServerUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  if (!clean) {
    await AsyncStorage.removeItem(SERVER_URL_KEY);
    return DEFAULT_SERVER_URL;
  }
  await AsyncStorage.setItem(SERVER_URL_KEY, clean);
  return clean;
}

export async function saveToken(token) {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getSavedToken() {
  try {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem(TOKEN_KEY);
    }
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearToken() {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Bo qua neu chua co token
  }
}

export async function apiRequest(path, options = {}) {
  const baseUrl = await getServerUrl();
  const token = await getSavedToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Không kết nối được tới máy chủ (${baseUrl}). Hãy kiểm tra server đã chạy và đúng IP Wi-Fi.`);
  }

  const data = await res.json().catch(() => ({ ok: false, message: 'Phản hồi từ máy chủ không hợp lệ.' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || `Lỗi máy chủ (${res.status})`);
  }
  return data;
}
