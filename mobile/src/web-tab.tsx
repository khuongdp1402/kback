import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  StyleSheet,
  View,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { WebView, WebViewNavigation } from "react-native-webview";
import { KBACK_URL, isInAppHost } from "./hosts";
import { COLORS, type Scheme } from "./theme";

function themeScript(theme: Scheme): string {
  return `try{localStorage.setItem("kback-theme","${theme}");document.documentElement.dataset.theme="${theme}"}catch(e){};true;`;
}

function buildUrl(path: string): string {
  return `${KBACK_URL}${path}${path.includes("?") ? "&" : "?"}app=1`;
}

export function WebTab({ path, theme }: { path: string; theme: Scheme }) {
  const ref = useRef<WebView>(null);
  const focused = useIsFocused();
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const bg = COLORS[theme].bg;

  // System theme changed while the page is already loaded.
  useEffect(() => {
    ref.current?.injectJavaScript(themeScript(theme));
  }, [theme]);

  const onNav = useCallback((nav: WebViewNavigation) => setCanGoBack(nav.canGoBack), []);

  const onShouldStart = useCallback((request: { url: string }) => {
    if (isInAppHost(request.url)) return true;
    void Linking.openURL(request.url);
    return false;
  }, []);

  // Android back: walk the focused tab's WebView history first.
  useEffect(() => {
    if (!focused) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack) {
        ref.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [focused, canGoBack]);

  return (
    <View style={[styles.fill, { backgroundColor: bg }]}>
      <WebView
        ref={ref}
        source={{ uri: buildUrl(path) }}
        style={[styles.fill, { backgroundColor: bg }]}
        injectedJavaScriptBeforeContentLoaded={themeScript(theme)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={onNav}
        onShouldStartLoadWithRequest={onShouldStart}
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        startInLoadingState={false}
        decelerationRate="normal"
      />
      {loading && (
        <View style={[StyleSheet.absoluteFillObject, styles.center, { backgroundColor: bg }]}>
          <ActivityIndicator size="large" color="#E9AE6A" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
});
