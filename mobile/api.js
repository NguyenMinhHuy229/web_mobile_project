// Ket noi REST API va luu JWT bang expo-secure-store (Slide 19 bai 11. Networking)
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Neu chay tren dien thoai that qua Expo Go: doi 10.0.2.2 thanh IP Wi-Fi may tinh
export const SERVER_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

const TOKEN_KEY = 'user_jwt_token';

export async function saveToken(token) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getSavedToken() {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// Ham goi API don gian (Slide 6-7 bai 11. Networking)
export async function apiRequest(path, method, body) {
  const token = await getSavedToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  const options = { method: method || 'GET', headers: headers, credentials: 'omit' };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(SERVER_URL + path, options);
  const data = await res.json();
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || 'Lỗi kết nối máy chủ.');
  }
  return data;
}
