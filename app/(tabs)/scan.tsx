import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  useAnimatedProps,
  cancelAnimation,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSecurity, ScanResult } from "@/contexts/SecurityContext";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 220;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function ScanRing({ progress, isScanning }: { progress: number; isScanning: boolean }) {
  const animProgress = useSharedValue(0);
  const rotation = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (isScanning) {
      animProgress.value = withTiming(progress, { duration: 300 });
      rotation.value = withRepeat(withTiming(360, { duration: 2000, easing: Easing.linear }), -1, false);
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      cancelAnimation(rotation);
      cancelAnimation(pulseScale);
      animProgress.value = withTiming(progress > 0 ? 1 : 0, { duration: 500 });
      pulseScale.value = withTiming(1, { duration: 300 });
    }
  }, [isScanning, progress]);

  const progressProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - animProgress.value),
  }));

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <Animated.View style={[scanStyles.ringContainer, containerStyle]}>
      <Svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}>
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={Colors.dark.surfaceLight}
          strokeWidth={RING_STROKE}
          fill="transparent"
        />
        <AnimatedCircle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          stroke={Colors.dark.primary}
          strokeWidth={RING_STROKE}
          fill="transparent"
          strokeDasharray={RING_CIRCUMFERENCE}
          animatedProps={progressProps}
          strokeLinecap="round"
          rotation="-90"
          origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
        />
      </Svg>
      <View style={scanStyles.ringInner}>
        {isScanning ? (
          <>
            <Ionicons name="scan" size={36} color={Colors.dark.primary} />
            <Text style={scanStyles.ringPercent}>{Math.round(progress * 100)}%</Text>
            <Text style={scanStyles.ringLabel}>Scanning</Text>
          </>
        ) : (
          <>
            <Ionicons name="shield-checkmark" size={40} color={Colors.dark.primary} />
            <Text style={scanStyles.ringLabel}>Ready</Text>
          </>
        )}
      </View>
    </Animated.View>
  );
}

const scanStyles = StyleSheet.create({
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  ringInner: {
    position: "absolute",
    alignItems: "center",
    gap: 4,
  },
  ringPercent: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    marginTop: 4,
  },
  ringLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
});

function ScanResultView({ result }: { result: ScanResult }) {
  const fadeIn = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = withTiming(1, { duration: 600 });
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
  }));

  return (
    <Animated.View style={[styles.resultsSection, animStyle]}>
      <Text style={styles.resultTitle}>Scan Complete</Text>

      <View style={styles.resultStatsRow}>
        <View style={styles.resultStat}>
          <Text style={styles.resultStatValue}>{result.totalScanned}</Text>
          <Text style={styles.resultStatLabel}>Items Scanned</Text>
        </View>
        <View style={[styles.resultStatDivider]} />
        <View style={styles.resultStat}>
          <Text style={[styles.resultStatValue, { color: result.threatsFound > 0 ? Colors.dark.danger : Colors.dark.primary }]}>
            {result.threatsFound}
          </Text>
          <Text style={styles.resultStatLabel}>Threats Found</Text>
        </View>
        <View style={[styles.resultStatDivider]} />
        <View style={styles.resultStat}>
          <Text style={styles.resultStatValue}>{result.scanDuration.toFixed(1)}s</Text>
          <Text style={styles.resultStatLabel}>Duration</Text>
        </View>
      </View>

      {result.threats.length > 0 && (
        <View style={styles.threatsList}>
          <Text style={styles.threatsListTitle}>Detected Threats</Text>
          {result.threats.map((threat) => (
            <View key={threat.id} style={styles.threatItem}>
              <View
                style={[
                  styles.threatDot,
                  {
                    backgroundColor:
                      threat.severity === "critical" ? Colors.dark.danger : threat.severity === "high" ? Colors.dark.warning : Colors.dark.accent,
                  },
                ]}
              />
              <View style={styles.threatItemInfo}>
                <Text style={styles.threatItemTitle}>{threat.title}</Text>
                <Text style={styles.threatItemSeverity}>
                  {threat.severity.toUpperCase()} {threat.app ? `- ${threat.app}` : ""}
                </Text>
              </View>
              <View
                style={[
                  styles.severityBadge,
                  {
                    backgroundColor:
                      threat.severity === "critical"
                        ? Colors.dark.dangerGlow
                        : threat.severity === "high"
                        ? Colors.dark.warningGlow
                        : Colors.dark.accentGlow,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.severityText,
                    {
                      color:
                        threat.severity === "critical" ? Colors.dark.danger : threat.severity === "high" ? Colors.dark.warning : Colors.dark.accent,
                    },
                  ]}
                >
                  {threat.severity}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const { isScanning, scanProgress, startScan, lastScan } = useSecurity();
  const [currentResult, setCurrentResult] = useState<ScanResult | null>(null);

  const handleScan = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setCurrentResult(null);
    const result = await startScan();
    setCurrentResult(result);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 + webBottomInset }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Security Scan</Text>
          <Text style={styles.headerSub}>AI-powered deep analysis of your device</Text>
        </View>

        <View style={styles.scanSection}>
          <ScanRing progress={scanProgress} isScanning={isScanning} />

          <Pressable
            onPress={handleScan}
            disabled={isScanning}
            style={({ pressed }) => [styles.scanButton, isScanning && styles.scanButtonDisabled, pressed && !isScanning && { opacity: 0.85 }]}
          >
            <LinearGradient
              colors={isScanning ? [Colors.dark.surfaceLight, Colors.dark.surfaceLight] : [Colors.dark.primary, Colors.dark.primaryDim]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.scanGradient}
            >
              <Ionicons name={isScanning ? "hourglass" : "scan"} size={20} color={isScanning ? Colors.dark.textSecondary : Colors.dark.background} />
              <Text style={[styles.scanButtonText, isScanning && { color: Colors.dark.textSecondary }]}>
                {isScanning ? "Scanning..." : "Start Full Scan"}
              </Text>
            </LinearGradient>
          </Pressable>
        </View>

        <View style={styles.scanTypesSection}>
          <Text style={styles.sectionTitle}>Scan Coverage</Text>
          {[
            { icon: "bug" as const, label: "Malware Detection", desc: "Identifies malicious code and spyware" },
            { icon: "eye-off" as const, label: "Privacy Analysis", desc: "Checks for unauthorized data access" },
            { icon: "key" as const, label: "Permission Audit", desc: "Reviews app permission usage" },
            { icon: "wifi" as const, label: "Network Security", desc: "Scans for vulnerable connections" },
            { icon: "fish" as const, label: "Phishing Protection", desc: "Detects phishing attempts" },
          ].map((item, i) => (
            <View key={i} style={styles.scanTypeRow}>
              <View style={styles.scanTypeIcon}>
                <Ionicons name={item.icon} size={18} color={Colors.dark.accent} />
              </View>
              <View style={styles.scanTypeInfo}>
                <Text style={styles.scanTypeLabel}>{item.label}</Text>
                <Text style={styles.scanTypeDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={20} color={Colors.dark.primary} />
            </View>
          ))}
        </View>

        {currentResult && <ScanResultView result={currentResult} />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  scanSection: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 28,
  },
  scanButton: {
    borderRadius: 16,
    overflow: "hidden",
  },
  scanButtonDisabled: {
    opacity: 0.7,
  },
  scanGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 32,
    height: 52,
    borderRadius: 16,
  },
  scanButtonText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.background,
  },
  scanTypesSection: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 14,
  },
  scanTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  scanTypeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.dark.accentGlow,
    justifyContent: "center",
    alignItems: "center",
  },
  scanTypeInfo: {
    flex: 1,
  },
  scanTypeLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  scanTypeDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    marginTop: 1,
  },
  resultsSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  resultTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    marginBottom: 16,
  },
  resultStatsRow: {
    flexDirection: "row",
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 20,
    marginBottom: 16,
  },
  resultStat: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  resultStatValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  resultStatLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  resultStatDivider: {
    width: 1,
    backgroundColor: Colors.dark.border,
    marginVertical: 4,
  },
  threatsList: {
    gap: 8,
  },
  threatsListTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 6,
  },
  threatItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 14,
    gap: 10,
  },
  threatDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  threatItemInfo: {
    flex: 1,
    gap: 2,
  },
  threatItemTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  threatItemSeverity: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
