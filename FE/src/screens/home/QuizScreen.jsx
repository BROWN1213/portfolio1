import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { useIsFocused, useFocusEffect } from "@react-navigation/native";

/** --- API 베이스 --- */
const API_BASE = Platform.OS === "android" ? "http://10.0.2.2:8080" : "http://localhost:8080";

/** --- 설정값 --- */
const TOTAL_QUESTIONS = 10;
const DURATION_MS = 15000; // 15s per question

/** 금액 표시(원 단위) */
const formatWon = (amount) => `${Number(amount || 0).toLocaleString()}원`;

export default function QuizScreen() {
  const isFocused = useIsFocused();

  /** 서버에서 받아온 퀴즈들 (index별 캐시) */
  const [questions, setQuestions] = useState(
    Array.from({ length: TOTAL_QUESTIONS }).map(() => null)
  );
  /** 현재 문항/선택/채점 */
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState(null); // optionId (서버의 옵션 id)
  const [answers, setAnswers] = useState(
    Array.from({ length: TOTAL_QUESTIONS }).map(() => ({
      selectedOptionId: null,
      isCorrect: null,
      reward: 0,
    }))
  );

  /** 제출 중복 방지(전체 퀴즈 세션) */
  const [submitted, setSubmitted] = useState(false);

  /** 상단 진행바 (1 -> 0 = 남은 비율), 남은시간은 ref로 관리해 리렌더 루프 방지 */
  const bar = useRef(new Animated.Value(1)).current;
  const remainingMsRef = useRef(DURATION_MS);

  /** 결과 모달 */
  const [resultOpen, setResultOpen] = useState(false);
  const [earned, setEarned] = useState(0);
  const modalOpacity = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.95)).current;

  /** 로딩/에러 */
  const [loadingQ, setLoadingQ] = useState(false);
  const [errorQ, setErrorQ] = useState(null);

  /** 진행바 width */
  const barWidth = bar.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  /** ----- API ----- */
  const fetchNextQuiz = useCallback(async () => {
    setErrorQ(null);
    setLoadingQ(true);
    try {
      const res = await fetch(`${API_BASE}/quizzes/next`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const q = await res.json();
      // 기대 응답:
      // { id, question, options: [{id,label}, ...] }
      setQuestions((prev) => {
        const next = [...prev];
        next[qIndex] = q;
        return next;
      });
      // 기존 선택 초기화
      setSelected(null);
    } catch (e) {
      setErrorQ(e.message || "퀴즈를 불러오지 못했습니다.");
    } finally {
      setLoadingQ(false);
    }
  }, [qIndex]);

  const postAnswer = useCallback(
    async (quizId, optionId) => {
      try {
        const res = await fetch(`${API_BASE}/quizzes/${quizId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ optionId }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        // 기대 응답: { isCorrect: true/false, reward: number, cashAfter: number }
        return json;
      } catch (e) {
        // 서버 에러가 나면 보상 0, 오답 처리
        return { isCorrect: false, reward: 0 };
      }
    },
    []
  );

  /** 타이머 재생 */
  const startTimer = useCallback(
    (ms) => {
      const duration = typeof ms === "number" ? ms : remainingMsRef.current;
      bar.stopAnimation();
      bar.setValue(duration / DURATION_MS);
      Animated.timing(bar, {
        toValue: 0,
        duration,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) {
          remainingMsRef.current = 0;
          handleTimeUp();
        }
      });
    },
    [bar]
  );

  /** 타이머 일시정지(화면 벗어날 때/모달 뜰 때/제출 시) */
  const pauseTimer = useCallback(() => {
    bar.stopAnimation((val) => {
      if (typeof val === "number") {
        const left = Math.max(0, Math.round(val * DURATION_MS));
        remainingMsRef.current = left;
      }
    });
  }, [bar]);

  /** 포커스 인/아웃에 따라 타이머 제어 */
  useFocusEffect(
    useCallback(() => {
      if (!resultOpen && !submitted) startTimer();
      return () => {
        pauseTimer();
      };
    }, [startTimer, pauseTimer, resultOpen, submitted])
  );

  /** 문제 변경 시: 서버에서 문제 로드 + 타이머 초기화 후 시작 */
  useEffect(() => {
    setSelected(answers[qIndex].selectedOptionId);
    remainingMsRef.current = DURATION_MS;

    // 아직 로드되지 않은 문제면 서버에서 받아오기
    if (!questions[qIndex]) {
      fetchNextQuiz();
    }

    if (isFocused && !submitted && !resultOpen) {
      startTimer(DURATION_MS);
    } else {
      pauseTimer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, isFocused, submitted, resultOpen]);

  /** 타임업 처리 */
  const handleTimeUp = async () => {
    // 선택이 없으면 오답 처리(서버 호출 안 함)
    if (answers[qIndex].isCorrect === null) {
      if (selected == null) {
        setAnswers((prev) => {
          const next = [...prev];
          next[qIndex] = { selectedOptionId: null, isCorrect: false, reward: 0 };
          return next;
        });
      } else {
        await gradeCurrent(); // 선택이 있으면 서버에 채점
      }
    }
    if (qIndex >= TOTAL_QUESTIONS - 1) {
      onSubmit(true); // 마지막 문제에서 타임업 → 제출
    } else {
      setQIndex((i) => i + 1);
    }
  };

  /** 현재 문제 채점(서버 호출) */
  const gradeCurrent = useCallback(async () => {
    const quiz = questions[qIndex];
    if (!quiz) return; // 안전망
    if (selected == null) return; // 선택 없으면 처리 안 함

    const result = await postAnswer(quiz.id, selected);
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = {
        selectedOptionId: selected,
        isCorrect: !!result?.isCorrect,
        reward: Number(result?.reward || 0),
      };
      return next;
    });
  }, [postAnswer, qIndex, questions, selected]);

  const onSelect = (optionId) => setSelected(optionId);

  const onPrev = () => qIndex > 0 && setQIndex(qIndex - 1);

  const onNext = async () => {
    // 현재 문항 채점(선택이 있을 때만 서버호출)
    if (answers[qIndex].isCorrect === null) {
      if (selected != null) {
        await gradeCurrent();
      } else {
        // 선택 안 하고 넘어가면 오답 처리
        setAnswers((prev) => {
          const next = [...prev];
          next[qIndex] = { selectedOptionId: null, isCorrect: false, reward: 0 };
          return next;
        });
      }
    }

    if (qIndex < TOTAL_QUESTIONS - 1) {
      setQIndex(qIndex + 1);
    } else {
      onSubmit(false);
    }
  };

  /** 제출(최종 팝업) */
  const onSubmit = (byTimeout = false) => {
    if (submitted) return;
    setSubmitted(true);

    // 팝업 뜨면 타이머 즉시 멈춤
    pauseTimer();

    // 남아 있는 문항이 채점 전이면 오답으로 확정
    setAnswers((prev) => {
      const next = prev.map((a) =>
        a.isCorrect === null ? { selectedOptionId: null, isCorrect: false, reward: 0 } : a
      );
      // 총 보상 합
      const totalReward = next.reduce((sum, a) => sum + Number(a.reward || 0), 0);
      setEarned(totalReward);
      return next;
    });

    // 다음 라운드(초기화): 타이머는 재생하지 않고 값만 리셋
    prepareNextRound();

    // 팝업은 퀴즈 화면에서만 표시
    if (isFocused) {
      setResultOpen(true);
      openResult();
    }
  };

  /** 다음 라운드 준비(값만 초기화) */
  const prepareNextRound = () => {
    bar.stopAnimation();
    bar.setValue(1);
    remainingMsRef.current = DURATION_MS;

    setQIndex(0);
    setSelected(null);
    setQuestions(Array.from({ length: TOTAL_QUESTIONS }).map(() => null));
    setAnswers(
      Array.from({ length: TOTAL_QUESTIONS }).map(() => ({
        selectedOptionId: null,
        isCorrect: null,
        reward: 0,
      }))
    );
  };

  /** 모달 애니메이션 */
  const openResult = () => {
    Animated.parallel([
      Animated.timing(modalOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(modalScale, { toValue: 1, friction: 7, useNativeDriver: true }),
    ]).start();
  };
  const closeResult = () => {
    setSubmitted(false); // 다시 시작 가능
    Animated.parallel([
      Animated.timing(modalOpacity, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.timing(modalScale, { toValue: 0.95, duration: 160, useNativeDriver: true }),
    ]).start(() => setResultOpen(false));
    // 재진입 시(포커스 인) 또는 문제 세팅 시 타이머가 자동으로 재생됨
  };

  /** 통계 */
  const { correctCount, wrongCount } = useMemo(() => {
    let c = 0,
      w = 0;
    answers.forEach((a) => {
      if (a.isCorrect === true) c += 1;
      else if (a.isCorrect === false) w += 1;
    });
    return { correctCount: c, wrongCount: w };
  }, [answers]);

  /** 현재 퀴즈 객체 */
  const q = questions[qIndex];
  const isLast = qIndex === TOTAL_QUESTIONS - 1;

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView contentContainerStyle={s.inner} showsVerticalScrollIndicator={false}>
        {/* 제목 */}
        <Text style={s.pageTitle}>퀴즈</Text>

        {/* 타이머 바 */}
        <View style={s.timerWrap}>
          <Animated.View style={[s.timerFill, { width: barWidth }]} />
        </View>

        {/* 문제 카드 */}
        <View style={s.card}>
          <View style={s.qBadge}>
            <Text style={s.qBadgeTx}>#{qIndex + 1}</Text>
          </View>

          {/* 본문 */}
          {loadingQ && !q ? (
            <View style={{ paddingVertical: 30, alignItems: "center" }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: "#6b7280", fontWeight: "700" }}>
                문제를 불러오는 중…
              </Text>
            </View>
          ) : errorQ && !q ? (
            <View style={{ paddingVertical: 30, alignItems: "center" }}>
              <Text style={{ color: "#d32f2f", fontWeight: "800" }}>{errorQ}</Text>
              <TouchableOpacity onPress={fetchNextQuiz} style={[s.submitBtn, { marginTop: 12 }]}>
                <Text style={s.submitTx}>다시 시도</Text>
              </TouchableOpacity>
            </View>
          ) : q ? (
            <>
              <Text style={s.qText}>{q.question}</Text>
              <View style={{ marginTop: 16 }}>
                {q.options?.map((op) => {
                  const chosen = selected === op.id;
                  return (
                    <TouchableOpacity
                      key={op.id}
                      style={[s.option, chosen && s.optionOn]}
                      onPress={() => onSelect(op.id)}
                      activeOpacity={0.85}
                      disabled={submitted}
                    >
                      <Text style={[s.optionTx, chosen && s.optionTxOn]}>{op.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <Text style={s.qText}>불러올 문제가 없습니다.</Text>
          )}
        </View>

        {/* 네비게이션 */}
        <View style={s.navRow}>
          <TouchableOpacity
            style={[s.navBtn, s.navPrev, qIndex === 0 && { opacity: 0.4 }]}
            onPress={onPrev}
            disabled={qIndex === 0 || submitted}
            activeOpacity={0.85}
          >
            <Text style={s.navPrevTx}>이전</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.navBtn, s.navNext]}
            onPress={onNext}
            activeOpacity={0.85}
            disabled={submitted || !q} // 문제 로딩 실패 시 방지
          >
            <Text style={s.navNextTx}>{isLast ? "마지막" : "다음"}</Text>
          </TouchableOpacity>
        </View>

        {/* 제출 */}
        <TouchableOpacity
          style={[s.submitBtn, submitted && { opacity: 0.6 }]}
          onPress={() => onSubmit(false)}
          activeOpacity={0.9}
          disabled={submitted}
        >
          <Text style={s.submitTx}>퀴즈 제출</Text>
        </TouchableOpacity>

        {/* 통계 */}
        <View style={s.stats}>
          <View style={s.statBox}>
            <Text style={s.statTitle}>맞힌 문제</Text>
            <Text style={s.statNumCorrect}>
              {correctCount}
              <Text style={s.statUnit}>개</Text>
            </Text>
          </View>
          <View style={s.divider} />
          <View style={s.statBox}>
            <Text style={s.statTitle}>틀린 문제</Text>
            <Text style={s.statNumWrong}>
              {wrongCount}
              <Text style={s.statUnit}>개</Text>
            </Text>
          </View>
          <View style={s.divider} />
          <View style={s.statBox}>
            <Text style={s.statTitle}>획득 금액</Text>
            <Text style={s.statNumDefault}>
              {formatWon(answers.reduce((sum, a) => sum + Number(a.reward || 0), 0))}
            </Text>
          </View>
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>

      {/* 결과 모달 — 퀴즈 화면일 때만 보이도록 */}
      <Modal transparent visible={isFocused && resultOpen} animationType="none" statusBarTranslucent>
        <TouchableWithoutFeedback onPress={closeResult}>
          <Animated.View style={[s.backdrop, { opacity: modalOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View style={[s.resultCard, { opacity: modalOpacity, transform: [{ scale: modalScale }] }]}>
          <Text style={s.resultTitle}>퀴즈 완료</Text>
          <Text style={s.resultMoney}>{formatWon(earned)}</Text>
          <Text style={s.resultSub}>을(를) 버셨습니다.</Text>

          <TouchableOpacity style={s.resultBtn} onPress={closeResult} activeOpacity={0.9}>
            <Text style={s.resultBtnTx}>확인</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>
    </SafeAreaView>
  );
}

/* ---- 스타일 ---- */
const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#fff" },
  inner: { padding: 16, paddingBottom: 24 },

  pageTitle: { fontSize: 22, fontWeight: "900", textAlign: "center", color: "#111", marginBottom: 12 },

  /* timer */
  timerWrap: {
    height: 28,
    borderRadius: 14,
    backgroundColor: "#eee",
    overflow: "hidden",
    marginBottom: 14,
  },
  timerFill: {
    height: "100%",
    backgroundColor: "#ff3855",
    borderRadius: 14,
  },

  /* card */
  card: {
    borderRadius: 16,
    backgroundColor: "#f5f6f7",
    padding: 16,
    marginBottom: 16,
  },
  qBadge: {
    alignSelf: "center",
    backgroundColor: "#111",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 6,
  },
  qBadgeTx: { color: "#fff", fontWeight: "900" },
  qText: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111",
    textAlign: "center",
    lineHeight: 28,
  },

  option: {
    height: 54,
    borderRadius: 12,
    backgroundColor: "#111",
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionOn: { backgroundColor: "#F4B400" },
  optionTx: { color: "#fff", fontSize: 16, fontWeight: "800" },
  optionTxOn: { color: "#111" },

  /* nav */
  navRow: { flexDirection: "row", gap: 16, marginBottom: 12 },
  navBtn: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 1 },
    }),
  },
  navPrev: { backgroundColor: "#eee" },
  navNext: { backgroundColor: "#F4B400" },
  navPrevTx: { fontSize: 18, fontWeight: "900", color: "#111" },
  navNextTx: { fontSize: 18, fontWeight: "900", color: "#fff" },

  /* submit */
  submitBtn: {
    height: 62,
    borderRadius: 18,
    backgroundColor: "#F4B400",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  submitTx: { color: "#fff", fontSize: 18, fontWeight: "900" },

  /* stats */
  stats: {
    marginTop: 16,
    backgroundColor: "#f7f8fa",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  statBox: { flex: 1, alignItems: "center" },
  statTitle: { color: "#6b7280", fontWeight: "800", marginBottom: 6 },
  statUnit: { fontSize: 16, fontWeight: "800", color: "#6b7280" },
  statNumCorrect: { fontSize: 36, fontWeight: "900", color: "#ff3855" },
  statNumWrong: { fontSize: 36, fontWeight: "900", color: "#2b66ff" },
  statNumDefault: { fontSize: 36, fontWeight: "900", color: "#111" },
  divider: { width: 1, height: 42, backgroundColor: "#eaecef" },

  /* result modal */
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  resultCard: {
    position: "absolute",
    left: 24,
    right: 24,
    top: "35%",
    borderRadius: 18,
    backgroundColor: "#fff",
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: "center",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } },
      android: { elevation: 8 },
    }),
  },
  resultTitle: { fontSize: 18, fontWeight: "800", color: "#ff3855", marginBottom: 6 },
  resultMoney: { fontSize: 42, fontWeight: "900", color: "#111", marginVertical: 4 },
  resultSub: { fontSize: 16, fontWeight: "700", color: "#111" },
  resultBtn: {
    marginTop: 14,
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: "#F4B400",
    alignItems: "center",
    justifyContent: "center",
  },
  resultBtnTx: { color: "#fff", fontWeight: "900" },
});
