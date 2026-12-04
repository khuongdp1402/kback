import { Route } from "react-router-dom";
import { AnimationRoutes, App, BottomNavigation, Box, Button, SnackbarProvider, Spinner, Text, ZMPRouter } from "zmp-ui";
import { SessionProvider, useSession } from "../lib/session";
import HomePage from "../pages/home";
import WalletPage from "../pages/wallet";
import ChatPage from "../pages/chat";
import DealsPage from "../pages/deals";
import { useTheme } from "../lib/theme";
import StatsPage from "../pages/stats";
import { Icon } from "./icons";
import { ChatFab } from "./chat-fab";
import { Mascot } from "./mascot";

function Gate() {
  const { loading, error, retry } = useSession();

  if (loading) {
    return (
      <Box className="kb-fullscreen kb-center">
        <Mascot size={96} />
        <Spinner />
        <Text size="small" className="kb-muted kb-mt8">
          Đang đăng nhập bằng Zalo...
        </Text>
      </Box>
    );
  }

  if (error) {
    return (
      <Box className="kb-fullscreen kb-center kb-pad">
        <Mascot size={80} withCoin={false} />
        <Text className="kb-text-center kb-mt8">{error}</Text>
        <Button className="kb-mt8" onClick={retry}>
          Thử lại
        </Button>
      </Box>
    );
  }

  return (
    <>
      <AnimationRoutes>
        <Route path="/" element={<HomePage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/stats" element={<StatsPage />} />
      </AnimationRoutes>
      <ChatFab />
      <BottomNavigation fixed>
        <BottomNavigation.Item key="home" label="Trang chủ" icon={<Icon name="home" />} linkTo="/" />
        <BottomNavigation.Item key="deals" label="Ưu đãi" icon={<Icon name="deals" />} linkTo="/deals" />
        <BottomNavigation.Item key="stats" label="Thống kê" icon={<Icon name="stats" />} linkTo="/stats" />
        <BottomNavigation.Item key="wallet" label="Ví" icon={<Icon name="wallet" />} linkTo="/wallet" />
      </BottomNavigation>
    </>
  );
}

export default function Layout() {
  const theme = useTheme();
  return (
    <App theme={theme}>
      <SnackbarProvider>
        <SessionProvider>
          <ZMPRouter memoryRouter>
            <Gate />
          </ZMPRouter>
        </SessionProvider>
      </SnackbarProvider>
    </App>
  );
}
