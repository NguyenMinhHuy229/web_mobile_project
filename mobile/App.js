// =====================================================================
// FILE CHINH MOBILE APP (4 TAB TUONG UNG 4 MAN HINH DE BAI)
// =====================================================================

import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { apiRequest, clearToken, getSavedToken } from './api';
import HomeScreen from './screens/HomeScreen';
import StudentScreen from './screens/StudentScreen';
import ContactScreen from './screens/ContactScreen';
import LoginScreen from './screens/LoginScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [selectedCode, setSelectedCode] = useState('HS001');

  useEffect(() => {
    async function restoreSession() {
      const token = await getSavedToken();
      if (!token) return;
      try {
        const res = await apiRequest('/api/me');
        if (res.user) {
          setUser(res.user);
          if (res.user.student_code) setSelectedCode(res.user.student_code);
        } else {
          await clearToken();
        }
      } catch {
        // Bo qua neu may chu chua bat
      }
    }
    restoreSession();
  }, []);

  function handleAuthChange(nextUser) {
    setUser(nextUser);
    if (nextUser?.student_code) setSelectedCode(nextUser.student_code);
    else if (nextUser?.role === 'admin') setSelectedCode('HS001');
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Tab.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#0F4C5C' },
            headerTintColor: '#FFFFFF',
            tabBarActiveTintColor: '#0F4C5C',
          }}
        >
          <Tab.Screen
            name="Trang chủ"
            options={{ title: 'Quản Lý Điểm Phổ Thông', tabBarIcon: () => <Text>🏠</Text> }}
          >
            {(props) => <HomeScreen {...props} user={user} onSelectStudent={setSelectedCode} />}
          </Tab.Screen>

          <Tab.Screen
            name="Bảng điểm"
            options={{ title: 'Bảng Điểm & Bình Luận', tabBarIcon: () => <Text>📊</Text> }}
          >
            {(props) => (
              <StudentScreen
                {...props}
                user={user}
                selectedCode={selectedCode}
                onSelectStudent={setSelectedCode}
              />
            )}
          </Tab.Screen>

          <Tab.Screen
            name="Liên hệ"
            options={{ title: 'Ý Kiến & Liên Hệ', tabBarIcon: () => <Text>✉️</Text> }}
          >
            {(props) => <ContactScreen {...props} user={user} />}
          </Tab.Screen>

          <Tab.Screen
            name="Tài khoản"
            options={{ title: user ? `Tài khoản (${user.username})` : 'Đăng Nhập', tabBarIcon: () => <Text>👤</Text> }}
          >
            {(props) => <LoginScreen {...props} user={user} onAuthChange={handleAuthChange} />}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
