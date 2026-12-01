import { Navigate, Route, Routes } from "react-router";
import { ChatPage } from "./pages/chat/ChatPage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<ChatPage />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
