import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Icon, type IconName } from "./icons";
import { BRAND, COLORS, ON_BRAND, type Scheme } from "./theme";

export const TABS: { name: string; label: string; icon: IconName; path: string }[] = [
  { name: "Home", label: "Trang chủ", icon: "home", path: "/dashboard" },
  { name: "Deals", label: "Ưu đãi", icon: "deals", path: "/deals" },
  { name: "Chat", label: "Chat", icon: "chat", path: "/dashboard?chat=1" },
  { name: "Stats", label: "Thống kê", icon: "stats", path: "/stats" },
  { name: "Wallet", label: "Ví", icon: "wallet", path: "/wallet" },
];

const CENTER = 56;
const RING = 4;

function ChatButton({ scheme }: { scheme: Scheme }) {
  const c = COLORS[scheme];
  const size = CENTER + RING * 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.surface,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -26,
      }}
    >
      <View style={{ width: CENTER, height: CENTER, borderRadius: CENTER / 2, overflow: "hidden" }}>
        <Svg width={CENTER} height={CENTER} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#F8C98A" />
              <Stop offset="1" stopColor="#D3C396" />
            </LinearGradient>
          </Defs>
          <Rect width={CENTER} height={CENTER} fill="url(#g)" />
        </Svg>
        <View style={styles.centerIcon}>
          <Icon name="chat" size={26} color={ON_BRAND} />
        </View>
      </View>
    </View>
  );
}

export function TabBar({
  state,
  navigation,
  scheme,
}: BottomTabBarProps & { scheme: Scheme }) {
  const insets = useSafeAreaInsets();
  const c = COLORS[scheme];

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const tab = TABS.find((t) => t.name === route.name)!;
        const active = state.index === index;
        const isChat = tab.name === "Chat";
        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!active && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={onPress}
            style={styles.item}
          >
            {isChat ? (
              <ChatButton scheme={scheme} />
            ) : (
              <Icon
                name={tab.icon}
                color={active ? BRAND : c.muted}
                fill={active ? BRAND : "none"}
              />
            )}
            <Text
              style={[
                styles.label,
                {
                  color: active ? c.foreground : c.muted,
                  fontWeight: active ? "700" : "500",
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: "center", gap: 3 },
  label: { fontSize: 11 },
  centerIcon: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
});
