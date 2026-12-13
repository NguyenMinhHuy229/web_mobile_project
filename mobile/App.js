// =====================================================================
// FILE KHOI DONG MOBILE APP (EXPO SDK 58 + REACT NAVIGATION BOTTOM TABS)
// 4 tab tuong ung 1-1 voi 4 man hinh trong de bai:
//   1. Trang chu  2. Bang diem (+ Binh luan)  3. Lien he  4. Tai khoan (Dang nhap)
// =====================================================================

import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { apiRequest, getSavedToken } from './api';
import HomeScreen from './screens/HomeScreen';
import StudentScreen from './screens/StudentScreen';
import ContactScreen from './screens/ContactScreen';
import LoginScreen from './screens/LoginScreen';

const Tab = createBottomTabNavigator();

function TabIcon({ symbol, focused }) {
  return <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.55 }}>{symbol}</Text>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [selectedCode, setSelectedCode] = useState('HS001');

  // Tu dong khoi phuc phien dang nhap neu da co JWT luu trong expo-secure-store
  useEffect(() => {
    async function restoreSession() {
      const token = await getSavedToken();
      if (!token) return;
      try {
        const res = await apiRequest('/api/me');
        if (res.user) {
          setUser(res.user);
          if (res.user.student_code) setSelectedCode(res.user.student_code);
        }
      } catch {
        // Bo qua neu may chu chua bat hoac token het han
      }
    }
    restoreSession();
  }, []);

  function handleAuthChange(nextUser) {
    setUser(nextUser);
    if (nextUser && nextUser.student_code) {
      setSelectedCode(nextUser.student_code);
    } else if (nextUser && nextUser.role === 'admin') {
      setSelectedCode('HS001');
    }
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Tab.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#0F4C5C' },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: '700' },
            tabBarActiveTintColor: '#0F4C5C',
            tabBarInactiveTintColor: '#64748B',
          }}
        >
          <Tab.Screen
            name="Trang chủ"
            options={{
              title: 'THPT Chu Văn An',
              tabBarIcon: ({ focused }) => <TabIcon symbol="🏠" focused={focused} />,
            }}
          >
            {(props) => (
              <HomeScreen
                {...props}
                user={user}
                onSelectStudent={setSelectedCode}
              />
            )}
          </Tab.Screen>

          <Tab.Screen
            name="Bảng điểm"
            options={{
              title: 'Bảng Điểm & Bình Luận',
              tabBarIcon: ({ focused }) => <TabIcon symbol="📊" focused={focused} />,
            }}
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
            options={{
              title: 'Ý Kiến & Liên Hệ',
              tabBarIcon: ({ focused }) => <TabIcon symbol="✉️" focused={focused} />,
            }}
          >
            {(props) => <ContactScreen {...props} user={user} />}
          </Tab.Screen>

          <Tab.Screen
            name="Tài khoản"
            options={{
              title: user ? `Tài khoản (${user.username})` : 'Đăng Nhập',
              tabBarIcon: ({ focused }) => <TabIcon symbol="👤" focused={focused} />,
            }}
          >
            {(props) => (
              <LoginScreen
                {...props}
                user={user}
                onAuthChange={handleAuthChange}
              />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
