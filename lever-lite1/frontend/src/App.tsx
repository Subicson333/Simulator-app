import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { CandidatesListPage } from "./pages/CandidatesListPage";
import { CandidateDetailPage } from "./pages/CandidateDetailPage";
import { CandidatesProvider } from "./context/CandidatesContext";
import "./index.css";

const PrivateRoute: React.FC<{ children: JSX.Element }> = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/" />;
};

function App() {
  return (
    <BrowserRouter>
      <CandidatesProvider>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/candidates"
            element={
              <PrivateRoute>
                <CandidatesListPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/candidates/:id"
            element={
              <PrivateRoute>
                <CandidateDetailPage />
              </PrivateRoute>
            }
          />
        </Routes>
      </CandidatesProvider>
    </BrowserRouter>
  );
}

export default App;
