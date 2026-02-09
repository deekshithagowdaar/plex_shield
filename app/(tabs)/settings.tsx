import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Switch,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useSecurity } from "@/contexts/SecurityContext";

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  hasToggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (val: boolean) => void;
  onPress?: () => void;
  color?: string;
  delay: number;
}

function SettingRow({ icon, label, value, hasToggle, toggleValue, onToggle, onPress, color, delay }: SettingRowProps) {
  const fadeIn = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => {
          if (onPress) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
          }
        }}
        style={({ pressed }) => [settingStyles.row, pressed && onPress && { opacity: 0.7 }]}
      >
        <View style={[settingStyles.iconContainer, { backgroundColor: (color || Colors.dark.accent) + "20" }]}>
          <Ionicons name={icon} size={18} color={color || Colors.dark.accent} />
        </View>
        <Text style={settingStyles.label}>{label}</Text>
        {hasToggle && (
          <Switch
            value={toggleValue}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              onToggle?.(val);
            }}
            trackColor={{ false: Colors.dark.surfaceLight, true: Colors.dark.primaryDim }}
            thumbColor={toggleValue ? Colors.dark.primary : Colors.dark.textTertiary}
          />
        )}
        {value && <Text style={settingStyles.value}>{value}</Text>}
        {!hasToggle && !value && <Ionicons name="chevron-forward" size={16} color={Colors.dark.textTertiary} />}
      </Pressable>
    </Animated.View>
  );
}

const settingStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 14,
    gap: 12,
    marginBottom: 8,
  },
  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  label: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.text,
  },
  value: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
});

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { securityScore, threats } = useSecurity();

  const [realTimeProtection, setRealTimeProtection] = useState(true);
  const [autoScan, setAutoScan] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [vpnProtection, setVpnProtection] = useState(false);

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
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
          <Text style={styles.headerTitle}>Settings</Text>
        </View>

        <View style={styles.profileCard}>
          <LinearGradient
            colors={[Colors.dark.primary, Colors.dark.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profileAvatar}
          >
            <Text style={styles.profileInitial}>
              {(user?.username || "U").charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.username || "User"}</Text>
            <Text style={styles.profileEmail}>{user?.email || "user@email.com"}</Text>
          </View>
          <View style={styles.planBadge}>
            <Ionicons name="diamond" size={12} color={Colors.dark.accent} />
            <Text style={styles.planText}>Pro</Text>
          </View>
        </View>

        <View style={styles.securityOverview}>
          <View style={styles.overviewItem}>
            <Text style={styles.overviewValue}>{securityScore}</Text>
            <Text style={styles.overviewLabel}>Score</Text>
          </View>
          <View style={styles.overviewDivider} />
          <View style={styles.overviewItem}>
            <Text style={styles.overviewValue}>{threats.filter((t) => !t.resolved).length}</Text>
            <Text style={styles.overviewLabel}>Threats</Text>
          </View>
          <View style={styles.overviewDivider} />
          <View style={styles.overviewItem}>
            <Text style={styles.overviewValue}>{threats.filter((t) => t.resolved).length}</Text>
            <Text style={styles.overviewLabel}>Resolved</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Protection</Text>
          <SettingRow
            icon="shield"
            label="Real-Time Protection"
            hasToggle
            toggleValue={realTimeProtection}
            onToggle={setRealTimeProtection}
            color={Colors.dark.primary}
            delay={100}
          />
          <SettingRow
            icon="refresh-circle"
            label="Auto-Scan"
            hasToggle
            toggleValue={autoScan}
            onToggle={setAutoScan}
            color={Colors.dark.accent}
            delay={150}
          />
          <SettingRow
            icon="notifications"
            label="Push Notifications"
            hasToggle
            toggleValue={notifications}
            onToggle={setNotifications}
            color={Colors.dark.warning}
            delay={200}
          />
          <SettingRow
            icon="globe"
            label="VPN Protection"
            hasToggle
            toggleValue={vpnProtection}
            onToggle={setVpnProtection}
            color="#8B5CF6"
            delay={250}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <SettingRow icon="key" label="Change Password" color={Colors.dark.accent} delay={300} onPress={() => {}} />
          <SettingRow icon="finger-print" label="Biometric Lock" value="Enabled" color={Colors.dark.primary} delay={350} onPress={() => {}} />
          <SettingRow icon="document-text" label="Privacy Policy" color={Colors.dark.textSecondary} delay={400} onPress={() => {}} />
          <SettingRow icon="help-circle" label="Help & Support" color={Colors.dark.textSecondary} delay={450} onPress={() => {}} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <SettingRow icon="information-circle" label="Version" value="1.0.0" color={Colors.dark.textSecondary} delay={500} />
          <SettingRow icon="star" label="Rate Plex Shield" color={Colors.dark.warning} delay={550} onPress={() => {}} />
        </View>

        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [styles.logoutButton, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="log-out-outline" size={20} color={Colors.dark.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>

        <Text style={styles.footer}>Plex Shield v1.0.0</Text>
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
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 16,
    marginHorizontal: 24,
    marginTop: 16,
    gap: 14,
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  profileInitial: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  profileEmail: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  planBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.dark.accentGlow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  planText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.accent,
  },
  securityOverview: {
    flexDirection: "row",
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 18,
    marginHorizontal: 24,
    marginTop: 12,
  },
  overviewItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  overviewValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  overviewLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  overviewDivider: {
    width: 1,
    backgroundColor: Colors.dark.border,
    marginVertical: 4,
  },
  section: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 24,
    marginTop: 28,
    paddingVertical: 14,
    backgroundColor: Colors.dark.dangerGlow,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: `${Colors.dark.danger}30`,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.danger,
  },
  footer: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    textAlign: "center",
    marginTop: 20,
    marginBottom: 8,
  },
});
