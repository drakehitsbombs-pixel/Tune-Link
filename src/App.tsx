import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Checkout from "./pages/Checkout";
import Intake from "./pages/Intake";
import OrderDashboard from "./pages/OrderDashboard";
import Admin from "./pages/Admin";
import AdminOrderDetail from "./pages/AdminOrderDetail";
import AdminAuth from "./pages/AdminAuth";
import FreeTasteTest from "./pages/FreeTasteTest";
import FreeTasteTestResults from "./pages/FreeTasteTestResults";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/free-taste-test" element={<FreeTasteTest />} />
          <Route path="/free-taste-test/results" element={<FreeTasteTestResults />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/intake" element={<Intake />} />
          <Route path="/order/:orderId" element={<OrderDashboard />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/auth" element={<AdminAuth />} />
          <Route path="/admin/order/:orderId" element={<AdminOrderDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
