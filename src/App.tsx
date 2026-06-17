import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import CreatePostPage from "@/pages/CreatePostPage";
import PostDetailPage from "@/pages/PostDetailPage";
import TeamSpacePage from "@/pages/TeamSpacePage";
import ProfilePage from "@/pages/ProfilePage";
import EvaluatePage from "@/pages/EvaluatePage";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/create" element={<CreatePostPage />} />
        <Route path="/post/:id" element={<PostDetailPage />} />
        <Route path="/team/:id" element={<TeamSpacePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/evaluate/:teamId" element={<EvaluatePage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Router>
  );
}
