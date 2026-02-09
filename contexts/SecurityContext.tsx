import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ThreatItem {
  id: string;
  type: 'malware' | 'privacy' | 'permission' | 'network' | 'phishing';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  app?: string;
  timestamp: number;
  resolved: boolean;
}

export interface AppPermission {
  id: string;
  appName: string;
  icon: string;
  permissions: string[];
  riskLevel: 'safe' | 'moderate' | 'dangerous';
  lastScanned: number;
}

export interface ScanResult {
  totalScanned: number;
  threatsFound: number;
  scanDuration: number;
  timestamp: number;
  threats: ThreatItem[];
}

interface SecurityContextValue {
  threats: ThreatItem[];
  apps: AppPermission[];
  lastScan: ScanResult | null;
  securityScore: number;
  isScanning: boolean;
  scanProgress: number;
  startScan: () => Promise<ScanResult>;
  resolveThreats: (ids: string[]) => void;
  dismissThreat: (id: string) => void;
}

const SecurityContext = createContext<SecurityContextValue | null>(null);

const MOCK_APPS: AppPermission[] = [
  { id: '1', appName: 'Social Media Pro', icon: 'people', permissions: ['Camera', 'Microphone', 'Location', 'Contacts', 'Storage'], riskLevel: 'dangerous', lastScanned: Date.now() },
  { id: '2', appName: 'Weather Plus', icon: 'cloud', permissions: ['Location'], riskLevel: 'safe', lastScanned: Date.now() },
  { id: '3', appName: 'File Manager X', icon: 'folder', permissions: ['Storage', 'Camera'], riskLevel: 'moderate', lastScanned: Date.now() },
  { id: '4', appName: 'Chat Messenger', icon: 'chatbubbles', permissions: ['Camera', 'Microphone', 'Contacts', 'Notifications'], riskLevel: 'moderate', lastScanned: Date.now() },
  { id: '5', appName: 'Flashlight Ultra', icon: 'flashlight', permissions: ['Camera', 'Location', 'Contacts', 'SMS'], riskLevel: 'dangerous', lastScanned: Date.now() },
  { id: '6', appName: 'Music Stream', icon: 'musical-notes', permissions: ['Storage', 'Notifications'], riskLevel: 'safe', lastScanned: Date.now() },
  { id: '7', appName: 'Calculator Plus', icon: 'calculator', permissions: ['Storage'], riskLevel: 'safe', lastScanned: Date.now() },
  { id: '8', appName: 'VPN Turbo', icon: 'shield-checkmark', permissions: ['Network', 'Location', 'Storage'], riskLevel: 'moderate', lastScanned: Date.now() },
];

const THREAT_TEMPLATES: Omit<ThreatItem, 'id' | 'timestamp' | 'resolved'>[] = [
  { type: 'malware', severity: 'critical', title: 'Suspicious Background Process', description: 'Flashlight Ultra is running background processes that attempt to access SMS messages without authorization.', app: 'Flashlight Ultra' },
  { type: 'privacy', severity: 'high', title: 'Unauthorized Location Tracking', description: 'Social Media Pro is tracking your location in the background every 5 minutes even when not in use.', app: 'Social Media Pro' },
  { type: 'permission', severity: 'medium', title: 'Excessive Permission Request', description: 'File Manager X requested camera access which is unnecessary for its core functionality.', app: 'File Manager X' },
  { type: 'network', severity: 'high', title: 'Unencrypted Data Transfer', description: 'Chat Messenger is sending data over unencrypted HTTP connections, exposing your messages.', app: 'Chat Messenger' },
  { type: 'phishing', severity: 'critical', title: 'Phishing Link Detected', description: 'A suspicious link was detected that mimics a banking login page. Do not enter any credentials.', app: undefined },
  { type: 'privacy', severity: 'medium', title: 'Microphone Access Detected', description: 'Social Media Pro accessed your microphone while the app was in the background.', app: 'Social Media Pro' },
  { type: 'malware', severity: 'low', title: 'Outdated Security Certificate', description: 'VPN Turbo is using an outdated SSL certificate that may be vulnerable to attacks.', app: 'VPN Turbo' },
  { type: 'permission', severity: 'medium', title: 'Contact List Accessed', description: 'Flashlight Ultra accessed your entire contact list without a clear reason.', app: 'Flashlight Ultra' },
];

export function SecurityProvider({ children }: { children: ReactNode }) {
  const [threats, setThreats] = useState<ThreatItem[]>([]);
  const [apps] = useState<AppPermission[]>(MOCK_APPS);
  const [lastScan, setLastScan] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const storedThreats = await AsyncStorage.getItem('plex_threats');
      if (storedThreats) setThreats(JSON.parse(storedThreats));
      const storedScan = await AsyncStorage.getItem('plex_last_scan');
      if (storedScan) setLastScan(JSON.parse(storedScan));
    } catch (e) {
      console.error('Failed to load security data', e);
    }
  };

  const saveThreats = async (newThreats: ThreatItem[]) => {
    await AsyncStorage.setItem('plex_threats', JSON.stringify(newThreats));
  };

  const startScan = async (): Promise<ScanResult> => {
    setIsScanning(true);
    setScanProgress(0);

    const totalSteps = 20;
    for (let i = 1; i <= totalSteps; i++) {
      await new Promise((r) => setTimeout(r, 150 + Math.random() * 200));
      setScanProgress(i / totalSteps);
    }

    const numThreats = 2 + Math.floor(Math.random() * 3);
    const shuffled = [...THREAT_TEMPLATES].sort(() => 0.5 - Math.random());
    const newThreats: ThreatItem[] = shuffled.slice(0, numThreats).map((t) => ({
      ...t,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      resolved: false,
    }));

    const result: ScanResult = {
      totalScanned: MOCK_APPS.length * 12 + Math.floor(Math.random() * 50),
      threatsFound: numThreats,
      scanDuration: 4 + Math.random() * 3,
      timestamp: Date.now(),
      threats: newThreats,
    };

    const allThreats = [...newThreats, ...threats];
    setThreats(allThreats);
    setLastScan(result);
    setIsScanning(false);
    setScanProgress(0);
    await saveThreats(allThreats);
    await AsyncStorage.setItem('plex_last_scan', JSON.stringify(result));
    return result;
  };

  const resolveThreats = (ids: string[]) => {
    const updated = threats.map((t) => (ids.includes(t.id) ? { ...t, resolved: true } : t));
    setThreats(updated);
    saveThreats(updated);
  };

  const dismissThreat = (id: string) => {
    const updated = threats.filter((t) => t.id !== id);
    setThreats(updated);
    saveThreats(updated);
  };

  const securityScore = useMemo(() => {
    const unresolvedThreats = threats.filter((t) => !t.resolved);
    let score = 100;
    unresolvedThreats.forEach((t) => {
      if (t.severity === 'critical') score -= 20;
      else if (t.severity === 'high') score -= 12;
      else if (t.severity === 'medium') score -= 6;
      else score -= 3;
    });
    return Math.max(0, Math.min(100, score));
  }, [threats]);

  const value = useMemo(
    () => ({
      threats,
      apps,
      lastScan,
      securityScore,
      isScanning,
      scanProgress,
      startScan,
      resolveThreats,
      dismissThreat,
    }),
    [threats, apps, lastScan, securityScore, isScanning, scanProgress],
  );

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
}

export function useSecurity() {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
}
