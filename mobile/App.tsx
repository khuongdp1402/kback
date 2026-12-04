import { useCallback, useState } from "react";
import { useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { View } from "react-native";
import {
  NavigationContainer,
  createNavigationContainerRef,
  DefaultTheme,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { TABS, TabBar } from "./src/tabs";
import { WebTab } from "./src/web-tab";
import { ClipboardBanner } from "./src/clipboard-banner";
import { COLORS } from "./src/theme";

const Tab = createBottomTabNavigator();
const navRef = createNavigationContainerRef();

function Shell() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const insets = useSafeAreaInsets();
  const c = COLORS[scheme];
  // Home tab path; changes when the clipboard banner sends a pasted link to /dashboard.
  const [homePath, setHomePath] = useState("/dashboard");

  const openPasted = useCallback((url: string) => {
    setHomePath(`/dashboard?paste=${encodeURIComponent(url)}`);
    if (navRef.isReady()) navRef.navigate("Home" as never);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <NavigationContainer
        ref={navRef}
        theme={{
          ...DefaultTheme,
          dark: scheme === "dark",
          colors: { ...DefaultTheme.colors, background: c.bg, card: c.surface, border: c.border, text: c.foreground },
        }}
      >
        <Tab.Navigator
          screenOptions={{ headerShown: false, lazy: true }}
          tabBar={(props) => <TabBar {...props} scheme={scheme} />}
        >
          {TABS.map((t) => (
            <Tab.Screen key={t.name} name={t.name}>
              {() => <WebTab path={t.name === "Home" ? homePath : t.path} theme={scheme} />}
            </Tab.Screen>
          ))}
        </Tab.Navigator>
      </NavigationContainer>
      <ClipboardBanner scheme={scheme} bottomOffset={insets.bottom + 72} onOpen={openPasted} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}
