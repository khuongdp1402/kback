import { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Icon } from "./icons";
import { detectMarketplace } from "./hosts";
import { BRAND, COLORS, ON_BRAND, type Scheme } from "./theme";

interface Detected {
  url: string;
  label: string;
}

export function ClipboardBanner({
  scheme,
  bottomOffset,
  onOpen,
}: {
  scheme: Scheme;
  bottomOffset: number;
  onOpen: (url: string) => void;
}) {
  const [detected, setDetected] = useState<Detected | null>(null);
  const lastSeen = useRef<string | null>(null);
  const c = COLORS[scheme];

  useEffect(() => {
    // iOS 16+ shows an "Allow Paste" prompt on each clipboard read. Read at most once per
    // foreground session; a failed/denied read is remembered until the app goes to background.
    let readThisSession = false;
    let prev: AppStateStatus = AppState.currentState;

    async function check() {
      if (readThisSession) return;
      readThisSession = true;
      try {
        if (!(await Clipboard.hasUrlAsync())) return;
        const url = (await Clipboard.getUrlAsync())?.trim();
        if (!url || url === lastSeen.current) return;
        lastSeen.current = url;
        const label = detectMarketplace(url);
        if (!label) return;
        setDetected({ url, label });
      } catch {
        // Clipboard unavailable or permission denied: stay silent until next foreground.
      }
    }
    void check();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background") readThisSession = false;
      // Only background -> active; inactive -> active also fires after system alerts.
      if (s === "active" && prev === "background") void check();
      prev = s;
    });
    return () => sub.remove();
  }, []);

  if (!detected) return null;

  return (
    <View
      style={[
        styles.card,
        { bottom: bottomOffset, backgroundColor: c.surface, borderColor: c.border },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: c.brandSoft }]}>
        <Icon name="link" size={20} color={c.brandText} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: c.foreground }]} numberOfLines={1}>
          Bạn vừa sao chép link {detected.label}
        </Text>
        <Text style={[styles.sub, { color: c.muted }]} numberOfLines={1}>
          Dán để xem số tiền hoàn
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          onOpen(detected.url);
          setDetected(null);
        }}
        style={styles.cta}
      >
        <Text style={styles.ctaText}>Xem</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng"
        hitSlop={8}
        onPress={() => setDetected(null)}
      >
        <Text style={[styles.close, { color: c.muted }]}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  title: { fontSize: 13, fontWeight: "700" },
  sub: { fontSize: 12, marginTop: 1 },
  cta: { backgroundColor: BRAND, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  ctaText: { color: ON_BRAND, fontWeight: "700", fontSize: 13 },
  close: { fontSize: 14, paddingHorizontal: 2 },
});
