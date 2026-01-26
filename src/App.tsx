import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import Home from "@/pages/Home";
import Viewer from "@/pages/Viewer";
import Auth from "@/pages/Auth";
import Profile from "@/pages/Profile";
import Following from "@/pages/Following";
import Library from "@/pages/Library";
import TuneDetail from "@/pages/TuneDetail";
import Explore from "@/pages/Explore";
import Catalog from "@/pages/Catalog";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/viewer" element={<Viewer />} />
                <Route path="/viewer/:id" element={<Viewer />} />
                <Route path="/tune/:id" element={<TuneDetail />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/u/:username" element={<Profile />} />
                <Route path="/u/:username/following" element={<Following />} />
                <Route path="/u/:username/followers" element={<Following />} />
                <Route path="/library" element={<Library />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;

