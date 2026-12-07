import { lazy, Suspense } from "react";
import CelebracaoVenda from "@/components/CelebracaoVenda";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Glebas from "./pages/Glebas";
import Cidades from "./pages/Cidades";
import Mapa from "./pages/Mapa";
import Atividades from "./pages/Atividades";
import Imobiliarias from "./pages/Imobiliarias";
import Propostas from "./pages/Propostas";
import Configuracoes from "./pages/Configuracoes";
import PesquisasMercado from "./pages/PesquisasMercado";
import PainelProprietario from "./pages/PainelProprietario";
import PainelPadrao from "./pages/PainelPadrao";
import Viabilidades from "./pages/Viabilidades";
import ViabilidadeDetalhe from "./pages/ViabilidadeDetalhe";

// Só em desenvolvimento: o painel do proprietário com dados fictícios, sem login (não entra no build de produção).
const PainelProprietarioDemo = import.meta.env.DEV ? lazy(() => import("./pages/dev/PainelProprietarioDemo")) : null;
const PainelPadraoDemo = import.meta.env.DEV ? lazy(() => import("./pages/dev/PainelPadraoDemo")) : null;
// Idem para a viabilidade: editor, detalhe da gleba e cópia para o painel com dados fictícios.
const ViabilidadeDemo = import.meta.env.DEV ? lazy(() => import("./pages/dev/ViabilidadeDemo")) : null;
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <CelebracaoVenda supabase={supabase} sistema="Perdigueiro" somUrl="/sons/venda-celebracao.mp3" />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            {PainelPadraoDemo && (
              <Route path="/dev/painel-padrao" element={<Suspense fallback={null}><PainelPadraoDemo /></Suspense>} />
            )}
            {ViabilidadeDemo && (
              <Route path="/dev/viabilidade" element={<Suspense fallback={null}><ViabilidadeDemo /></Suspense>} />
            )}
            {PainelProprietarioDemo && (
              <Route path="/dev/painel-proprietario" element={<Suspense fallback={null}><PainelProprietarioDemo /></Suspense>} />
            )}
            
            {/* Rotas protegidas com layout */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </ProtectedRoute>
              }
            />

            {/* Placeholder routes - serão implementadas depois */}
            <Route
              path="/glebas"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Glebas />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/mapa"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Mapa />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/propostas"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Propostas />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/propostas/painel-padrao"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <PainelPadrao />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/propostas/:id/painel"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <PainelProprietario />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/viabilidades"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Viabilidades />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/viabilidades/:id"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <ViabilidadeDetalhe />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/cidades"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Cidades />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/imobiliarias"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Imobiliarias />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/atividades"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Atividades />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/pesquisas-mercado"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <PesquisasMercado />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/configuracoes"
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout>
                    <Configuracoes />
                  </AppLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;