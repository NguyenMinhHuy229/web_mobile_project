// Ket noi REST API cho Mobile App
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Tu dong lay IP may tinh tu Expo Go (chay duoc ca may ao Android lan dien thoai that!)
const expoHost = Constants.expoConfig && Constants.expoConfig.hostUri
  ? Constants.expoConfig.hostUri.split(':')[0]
  : (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');

export const SERVER_URL = 'http://' + expoHost + ':3000';

let authToken = null;

export function setToken(token) {
  authToken = token;
}

// Ham goi API don gian
export async function apiRequest(path, method, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = 'Bearer ' + authToken;
  }

  const options = { method: method || 'GET', headers: headers };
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
