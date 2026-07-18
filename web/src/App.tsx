import { Link, Route, Routes } from "react-router-dom";
import LeadDetailPage from "./pages/LeadDetailPage";
import LeadListPage from "./pages/LeadListPage";

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="app-title">
          AI社員 - 営業・マーケティング管理
        </Link>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LeadListPage />} />
          <Route path="/leads/:id" element={<LeadDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
