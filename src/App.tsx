import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import Home from "@/pages/Home";
import ModelViewer from "@/pages/ModelViewer";
import Learn from "@/pages/Learn";
import Auth from "@/pages/Auth";
import Profile from "@/pages/Profile";
import Following from "@/pages/Following";
import Library from "@/pages/Library";
import Feed from "@/pages/Feed";
import TuneDetail from "@/pages/TuneDetail";
import Explore from "@/pages/Explore";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/model/:id" element={<ModelViewer />} />
              <Route path="/tune/:id" element={<TuneDetail />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/learn" element={<Learn />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/u/:username" element={<Profile />} />
              <Route path="/u/:username/following" element={<Following />} />
              <Route path="/u/:username/followers" element={<Following />} />
              <Route path="/library" element={<Library />} />
              <Route path="/feed" element={<Feed />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
