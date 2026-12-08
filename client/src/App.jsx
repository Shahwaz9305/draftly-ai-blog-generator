import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Generate from "./pages/Generate";
import Posts from "./pages/Posts";
import PostView from "./pages/PostView";
import GuestRoute from "./components/GuestRoute";
import OfflineBanner from "./components/OfflineBanner";


export default function App() {
  return (
    <>
     <OfflineBanner />
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/generate" replace />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/generate" element={<ProtectedRoute><Generate /></ProtectedRoute>} />
        <Route path="/posts" element={<ProtectedRoute><Posts /></ProtectedRoute>} />
        <Route path="/posts/:id" element={<ProtectedRoute><PostView /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/generate" replace />} />
      </Routes>
    </>
  );
}