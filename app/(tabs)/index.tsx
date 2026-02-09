import React, { useEffect } from "react";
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
import { router } from "expo-router";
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
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSecurity } from "@/contexts/SecurityContext";
import { useAuth } from "@/contexts/AuthContext";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SCORE_SIZE = 160;
const SCORE_STROKE = 10;
const SCORE_RADIUS = (SCORE_SIZE - SCORE_STROKE) / 2;
const SCORE_CIRCUMFERENCE = 2 * Math.PI * SCORE_RADIUS;

function ScoreRing({ score }: { score: number }) {
  const animValue = useSharedValue(0);

  useEffect(() => {
    animValue.value = withDelay(500, withTiming(score / 100, { duration: 1500, easing: Easing.out(Easing.cubic) }));
  }, [score]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: SCORE_CIRCUMFERENCE * (1 - animValue.value),
  }));

  const scoreColor = score >= 80 ? Colors.dark.primary : score >= 50 ? Colors.dark.warning : Colors.dark.danger;

  return (
    <View style={ringStyles.container}>
      <Svg width={SCORE_SIZE} height={SCORE_SIZE} viewBox={`0 0 ${SCORE_SIZE} ${SCORE_SIZE}`}>
        <Circle
          cx={SCORE_SIZE / 2}
          cy={SCORE_SIZE / 2}
          r={SCORE_RADIUS}
          stroke={Colors.dark.surfaceLight}
          strokeWidth={SCORE_STROKE}
          fill="transparent"
        />
        <AnimatedCircle
          cx={SCORE_SIZE / 2}
          cy={SCORE_SIZE / 2}
          r={SCORE_RADIUS}
          stroke={scoreColor}
          strokeWidth={SCORE_STROKE}
          fill="transparent"
          strokeDasharray={SCORE_CIRCUMFERENCE}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation="-90"
          origin={`${SCORE_SIZE / 2}, ${SCORE_SIZE / 2}`}
        />
      </Svg>
      <View style={ringStyles.scoreInner}>
        <Text style={[ringStyles.scoreValue, { color: scoreColor }]}>{score}</Text>
        <Text style={ringStyles.scoreLabel}>Score</Text>
      </View>
    </View>
  );
}

const ringStyles = StyleSheet.create({
  container: {
    width: SCORE_SIZE,
    height: SCORE_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  scoreInner: {
    position: "absolute",
    alignItems: "center",
  },
  scoreValue: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  scoreLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    marginTop: -2,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
});

interface QuickActionProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  glowColor: string;
  onPress: () => void;
  delay: number;
}

function QuickAction({ icon, label, color, glowColor, onPress, delay }: QuickActionProps) {
  const fadeIn = useSharedValue(0);
  const slideUp = useSharedValue(20);

  useEffect(() => {
    fadeIn.value = withDelay(delay, withTiming(1, { duration: 500 }));
    slideUp.value = withDelay(delay, withSpring(0, { damping: 15, stiffness: 90 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }],
  }));

  return (
    <Animated.View style={[{ flex: 1 }, animStyle]}>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={({ pressed }) => [styles.quickAction, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
      >
        <View style={[styles.quickActionIcon, { backgroundColor: glowColor }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  color: string;
  delay: number;
}

function StatCard({ icon, value, label, color, delay }: StatCardProps) {
  const fadeIn = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = withDelay(delay, withTiming(1, { duration: 600 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
  }));

  return (
    <Animated.View style={[styles.statCard, animStyle]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { securityScore, threats, apps, lastScan, isScanning, startScan, requestPermissions } = useSecurity();
  const { user } = useAuth();

  const unresolvedThreats = threats.filter((t) => !t.resolved);
  const dangerousApps = apps.filter((a) => a.riskLevel === "dangerous");

  const headerFade = useSharedValue(0);
  useEffect(() => {
    headerFade.value = withTiming(1, { duration: 600 });
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerFade.value,
  }));

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const statusText = securityScore >= 80 ? "Protected" : securityScore >= 50 ? "At Risk" : "Vulnerable";
  const statusColor = securityScore >= 80 ? Colors.dark.primary : securityScore >= 50 ? Colors.dark.warning : Colors.dark.danger;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 + webBottomInset }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Animated.View style={[styles.header, headerStyle]}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.username || "User"}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
            </View>
          </View>
          <Pressable style={styles.profileButton}>
            <Ionicons name="person-circle" size={36} color={Colors.dark.textSecondary} />
          </Pressable>
        </Animated.View>

        <View style={styles.scoreSection}>
          <ScoreRing score={securityScore} />
          <Text style={styles.securityLabel}>Security Score</Text>
          <Text style={styles.securitySub}>
            {securityScore >= 80
              ? "Your device is well protected"
              : securityScore >= 50
              ? "Some issues need attention"
              : "Critical issues detected"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon="bug"
            value={String(unresolvedThreats.length)}
            label="Threats"
            color={unresolvedThreats.length > 0 ? Colors.dark.danger : Colors.dark.primary}
            delay={600}
          />
          <StatCard
            icon="apps"
            value={String(apps.length)}
            label="Monitored"
            color={Colors.dark.accent}
            delay={700}
          />
          <StatCard
            icon="warning"
            value={String(dangerousApps.length)}
            label="Risky Apps"
            color={dangerousApps.length > 0 ? Colors.dark.warning : Colors.dark.primary}
            delay={800}
          />
        </View>

        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsRow}>
            <QuickAction
              icon="scan"
              label="Quick Scan"
              color={Colors.dark.primary}
              glowColor={Colors.dark.primaryGlow}
              onPress={() => router.push("/(tabs)/scan")}
              delay={900}
            />
            <QuickAction
              icon="key"
              label="Permissions"
              color={Colors.dark.accent}
              glowColor={Colors.dark.accentGlow}
              onPress={async () => {
                 try {
                   await requestPermissions();
                 } catch (e) {
                   console.log("Permission request failed", e);
                 }
              }}
              delay={1000}
            />
            <QuickAction
              icon="shield-checkmark"
              label="Alerts"
              color={Colors.dark.warning}
              glowColor={Colors.dark.warningGlow}
              onPress={() => router.push("/(tabs)/alerts")}
              delay={1100}
            />
          </View>
        </View>

        {unresolvedThreats.length > 0 && (
          <View style={styles.recentThreatsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Threats</Text>
              <Pressable onPress={() => router.push("/(tabs)/alerts")}>
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            </View>
            {unresolvedThreats.slice(0, 3).map((threat) => (
              <View key={threat.id} style={styles.threatCard}>
                <View
                  style={[
                    styles.threatSeverity,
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
                  <Ionicons
                    name={
                      threat.type === "malware"
                        ? "bug"
                        : threat.type === "privacy"
                        ? "eye-off"
                        : threat.type === "phishing"
                        ? "fish"
                        : threat.type === "network"
                        ? "wifi"
                        : "key"
                    }
                    size={18}
                    color={
                      threat.severity === "critical"
                        ? Colors.dark.danger
                        : threat.severity === "high"
                        ? Colors.dark.warning
                        : Colors.dark.accent
                    }
                  />
                </View>
                <View style={styles.threatInfo}>
                  <Text style={styles.threatTitle} numberOfLines={1}>{threat.title}</Text>
                  <Text style={styles.threatDesc} numberOfLines={1}>{threat.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.dark.textTertiary} />
              </View>
            ))}
          </View>
        )}

        {lastScan && (
          <View style={styles.lastScanCard}>
            <Ionicons name="time-outline" size={18} color={Colors.dark.textSecondary} />
            <Text style={styles.lastScanText}>
              Last scan: {new Date(lastScan.timestamp).toLocaleDateString()} at{" "}
              {new Date(lastScan.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </Text>
          </View>
        )}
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  greeting: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  profileButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  scoreSection: {
    alignItems: "center",
    paddingVertical: 28,
  },
  securityLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.textSecondary,
    marginTop: 12,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  securitySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  statValue: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  quickActionsSection: {
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 14,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  quickAction: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 16,
    alignItems: "center",
    gap: 10,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  quickActionLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  recentThreatsSection: {
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  seeAllText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.primary,
  },
  threatCard: {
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
  threatSeverity: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  threatInfo: {
    flex: 1,
    gap: 2,
  },
  threatTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  threatDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  lastScanCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 24,
    marginHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
  },
  lastScanText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
});
