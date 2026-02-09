import React, { useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  FadeIn,
  SlideInRight,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSecurity, ThreatItem } from "@/contexts/SecurityContext";

function ThreatCard({ threat, onResolve, onDismiss }: { threat: ThreatItem; onResolve: () => void; onDismiss: () => void }) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return Colors.dark.danger;
      case "high": return Colors.dark.warning;
      case "medium": return Colors.dark.accent;
      default: return Colors.dark.textSecondary;
    }
  };

  const getTypeIcon = (type: string): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case "malware": return "bug";
      case "privacy": return "eye-off";
      case "permission": return "key";
      case "network": return "wifi";
      case "phishing": return "fish";
      default: return "alert-circle";
    }
  };

  const color = getSeverityColor(threat.severity);

  return (
    <View style={cardStyles.container}>
      <View style={cardStyles.header}>
        <View style={[cardStyles.iconContainer, { backgroundColor: `${color}20` }]}>
          <Ionicons name={getTypeIcon(threat.type)} size={20} color={color} />
        </View>
        <View style={cardStyles.headerInfo}>
          <Text style={cardStyles.title}>{threat.title}</Text>
          <View style={cardStyles.metaRow}>
            <View style={[cardStyles.severityBadge, { backgroundColor: `${color}20` }]}>
              <Text style={[cardStyles.severityText, { color }]}>{threat.severity}</Text>
            </View>
            <Text style={cardStyles.typeText}>{threat.type}</Text>
            {threat.app && <Text style={cardStyles.appText}>{threat.app}</Text>}
          </View>
        </View>
      </View>
      <Text style={cardStyles.description}>{threat.description}</Text>
      <View style={cardStyles.actions}>
        {!threat.resolved ? (
          <>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onResolve();
              }}
              style={({ pressed }) => [cardStyles.resolveButton, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="checkmark-circle" size={18} color={Colors.dark.background} />
              <Text style={cardStyles.resolveText}>Resolve</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onDismiss();
              }}
              style={({ pressed }) => [cardStyles.dismissButton, pressed && { opacity: 0.7 }]}
            >
              <Ionicons name="close-circle-outline" size={18} color={Colors.dark.textSecondary} />
            </Pressable>
          </>
        ) : (
          <View style={cardStyles.resolvedBadge}>
            <Ionicons name="checkmark-circle" size={16} color={Colors.dark.primary} />
            <Text style={cardStyles.resolvedText}>Resolved</Text>
          </View>
        )}
      </View>
      <Text style={cardStyles.timestamp}>
        {new Date(threat.timestamp).toLocaleDateString()} at{" "}
        {new Date(threat.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </Text>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  headerInfo: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  typeText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    textTransform: "capitalize",
  },
  appText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
  },
  description: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  resolveButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.dark.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  resolveText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.background,
  },
  dismissButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  resolvedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.dark.primaryGlow,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  resolvedText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.primary,
  },
  timestamp: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    marginTop: 8,
  },
});

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const { threats, resolveThreats, dismissThreat } = useSecurity();

  const [filter, setFilter] = React.useState<"all" | "unresolved" | "resolved">("all");

  const filtered = threats.filter((t) => {
    if (filter === "unresolved") return !t.resolved;
    if (filter === "resolved") return t.resolved;
    return true;
  }).sort((a, b) => b.timestamp - a.timestamp);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const renderItem = useCallback(
    ({ item }: { item: ThreatItem }) => (
      <ThreatCard
        threat={item}
        onResolve={() => resolveThreats([item.id])}
        onDismiss={() => dismissThreat(item.id)}
      />
    ),
    [resolveThreats, dismissThreat],
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="shield-checkmark" size={56} color={Colors.dark.primary} />
      <Text style={styles.emptyTitle}>All Clear</Text>
      <Text style={styles.emptyText}>No threats detected. Run a scan to check your device security.</Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Security Alerts</Text>
        <Text style={styles.headerSub}>{threats.filter((t) => !t.resolved).length} unresolved</Text>
      </View>

      <View style={styles.filterRow}>
        {(["all", "unresolved", "resolved"] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => {
              Haptics.selectionAsync();
              setFilter(f);
            }}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 100 + webBottomInset }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      />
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.cardBorder,
  },
  filterButtonActive: {
    backgroundColor: Colors.dark.primaryGlow,
    borderColor: Colors.dark.primary,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  filterTextActive: {
    color: Colors.dark.primary,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
