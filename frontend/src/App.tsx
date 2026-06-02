import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import PageTransition from "./components/PageTransition";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Planning from "./pages/Planning";
import Notes from "./pages/Notes";
import Wishlist from "./pages/Wishlist";
import Studies from "./pages/Studies";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import "./index.css";

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <PageTransition><Login /></PageTransition>}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/" replace /> : <PageTransition><Register /></PageTransition>}
        />

        {/* Protected */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<PageTransition><Dashboard /></PageTransition>} />
          <Route path="/tasks" element={<PageTransition><Tasks /></PageTransition>} />
          <Route path="/planning" element={<PageTransition><Planning /></PageTransition>} />
          <Route path="/notes" element={<PageTransition><Notes /></PageTransition>} />
          <Route path="/wishlist" element={<PageTransition><Wishlist /></PageTransition>} />
          <Route path="/studies" element={<PageTransition><Studies /></PageTransition>} />
          <Route path="/analytics" element={<PageTransition><Analytics /></PageTransition>} />
          <Route path="/profile" element={<PageTransition><Profile /></PageTransition>} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
