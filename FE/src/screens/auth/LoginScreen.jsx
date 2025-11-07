import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AuthProviderButton from '../../components/auth/AuthProviderButton';

/**
 * 백엔드 API 기본 URL
 * - .env를 쓰면 process.env.EXPO_PUBLIC_API_BASE(or REACT_APP_API_BASE)로 바꿔도 됩니다.
 * - iOS 시뮬레이터: http://localhost:8080
 * - Android 에뮬레이터: http://10.0.2.2:8080
 */
const API_BASE = 'http://localhost:8080';

/**
 * 공통 POST JSON 유틸
 */
async function postJson(path, body, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
    body: JSON.stringify(body),
  });

  // 상태코드별 분기
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  return { ok: res.ok, status: res.status, data };
}

export default function LoginScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

  /**
   * 📌 소셜 로그인 이후 백엔드 사용자 등록
   * - 실제로는 구글/카카오 SDK 통해 받은 토큰/프로필을 넘겨야 합니다.
   * - 여기선 데모 데이터를 body로 전송합니다.
   * - 서버 스펙(예상):
   *   POST /users/register
   *   Content-Type: application/json
   *   Body 예:
   *   {
   *     "provider": "GOOGLE" | "KAKAO",
   *     "providerId": "소셜측 유저ID",
   *     "email": "이메일",
   *     "name": "이름",
   *     "avatarUrl": "프로필URL(옵션)"
   *   }
   *   정상: 201(생성) 또는 200(이미 처리)
   *   이미 가입: 409(CONFLICT)이라면 로그인으로 간주하고 통과 처리
   */
  const registerUser = async (payload) => {
    return postJson('/users/register', payload);
  };

  const afterAuthNavigate = () => {
    // 로그인 완료 후 홈 스택으로 이동
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  };

  // TODO: 실제 로그인 SDK 붙이기
  const handleGoogleLogin = async () => {
    if (loading) return;
    setLoading(true);
    try {
      // 1) 실제 구글 로그인 SDK로 토큰/프로필을 받아온다고 가정
      // const { id, email, name, photo } = await GoogleSignin.signIn(); 등
      const mock = {
        provider: 'GOOGLE',
        providerId: 'google-uid-demo-123',
        email: 'demo.google@mockit.io',
        name: 'Mockit Google',
        avatarUrl: 'https://picsum.photos/200',
      };

      // 2) 백엔드 사용자 등록 호출
      const { ok, status, data } = await registerUser(mock);

      if (ok || status === 201 || status === 200) {
        afterAuthNavigate();
      } else if (status === 409) {
        // 이미 가입 → 로그인으로 간주
        afterAuthNavigate();
      } else {
        console.warn('Register failed:', status, data);
        Alert.alert('로그인 실패', `서버 응답 코드: ${status}`);
      }
    } catch (e) {
      console.warn('Google login error', e);
      Alert.alert('로그인 오류', '구글 로그인 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleKakaoLogin = async () => {
    if (loading) return;
    setLoading(true);
    try {
      // 1) 실제 카카오 로그인 SDK로 토큰/프로필을 받아온다고 가정
      const mock = {
        provider: 'KAKAO',
        providerId: 'kakao-uid-demo-456',
        email: 'demo.kakao@mockit.io',
        name: 'Mockit Kakao',
        avatarUrl: 'https://picsum.photos/201',
      };

      // 2) 백엔드 사용자 등록 호출
      const { ok, status, data } = await registerUser(mock);

      if (ok || status === 201 || status === 200) {
        afterAuthNavigate();
      } else if (status === 409) {
        // 이미 가입 → 로그인으로 간주
        afterAuthNavigate();
      } else {
        console.warn('Register failed:', status, data);
        Alert.alert('로그인 실패', `서버 응답 코드: ${status}`);
      }
    } catch (e) {
      console.warn('Kakao login error', e);
      Alert.alert('로그인 오류', '카카오 로그인 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.wrap}>
      <View style={s.inner}>
        {/* 로고 */}
        <View style={s.logoBox}>
          <Image
            source={require('../../assets/images/auth/logo_mockit.png')}
            style={s.logoImage}
            resizeMode="contain"
          />
          {/* <Text style={s.logoText}>Mockit</Text> */}
        </View>

        {/* 소셜 로그인 버튼들 */}
        <View style={s.buttons}>
          <AuthProviderButton
            label={loading ? '처리 중...' : 'Google 계정으로 계속하기'}
            icon={require('../../assets/images/auth/google.png')}
            onPress={handleGoogleLogin}
            disabled={loading}
          />
          <View style={{ height: 12 }} />
          <AuthProviderButton
            label={loading ? '처리 중...' : 'Kakao 계정으로 계속하기'}
            icon={require('../../assets/images/auth/kakao.png')}
            onPress={handleKakaoLogin}
            disabled={loading}
          />
        </View>

        {/* 안내 문구 */}
        <Text style={s.caption}>
          계속을 클릭하면 당사의 서비스 이용 약관 및 개인정보 처리방침에 동의하는 것으로 간주됩니다.
        </Text>

        {loading && (
          <View style={s.loading}>
            <ActivityIndicator size="small" />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* 로고 영역 */
  logoBox: { width: '100%', alignItems: 'center', marginBottom: 40 },
  logoImage: { width: 180, height: 72 },
  logoText: {
    fontSize: 44,
    fontWeight: '900',
    color: '#111',
  },

  /* 버튼 묶음 */
  buttons: { width: '100%' },

  /* 안내문구 */
  caption: {
    marginTop: 18,
    textAlign: 'center',
    color: '#9AA0A6',
    fontSize: 12,
    lineHeight: 18,
  },

  loading: { marginTop: 12 },
});
