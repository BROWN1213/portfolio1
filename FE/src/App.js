// src/App.js
import * as React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// screens
import LoginScreen from './screens/auth/LoginScreen.jsx';
import HomeScreen from './screens/home/HomeScreen.jsx';
import StockListScreen from './screens/home/StockListScreen.jsx';
import StockGraphScreen from './screens/home/StockGraphScreen.jsx';
import LearningScreen from './screens/home/LearningScreen.jsx';
import QuizScreen from './screens/home/QuizScreen.jsx';
import RankingScreen from './screens/home/RankingScreen.jsx';
import MyPageScreen from './screens/home/MyPageScreen.jsx';

// tab icon
import TabIcon from './components/tabs/TabIcon.jsx';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/** 1) 홈 스택 */
function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Learning" component={LearningScreen} />
      {/* 홈에서 탐색/연습으로 들어가는 사용 시에도 유지 */}
      <Stack.Screen name="Explore" component={StockListScreen} />
      <Stack.Screen name="Practice" component={StockGraphScreen} />
    </Stack.Navigator>
  );
}

/** 2) 탐색 탭 전용 스택  ← 새로 추가! */
function ExploreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StockList" component={StockListScreen} />
      <Stack.Screen name="Practice" component={StockGraphScreen} />
    </Stack.Navigator>
  );
}

/** 3) 메인 탭 */
function MainTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarShowLabel: false }}>
      <Tab.Screen
        name="HomeTab"
        component={HomeStack}
        options={{ tabBarIcon: ({ focused }) => <TabIcon focused={focused} imageName="tab_home" /> }}
      />
      <Tab.Screen
        name="ExploreTab"
        component={ExploreStack}  // ✅ 탐색 탭도 스택으로!
        options={{ tabBarIcon: ({ focused }) => <TabIcon focused={focused} imageName="tab_compass" /> }}
      />
      <Tab.Screen
        name="Quiz"
        component={QuizScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon focused={focused} imageName="tab_quiz" /> }}
      />
      <Tab.Screen
        name="Ranking"
        component={RankingScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon focused={focused} imageName="tab_rank" /> }}
      />
      <Tab.Screen
        name="MyPage"
        component={MyPageScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon focused={focused} imageName="tab_mypage" /> }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
