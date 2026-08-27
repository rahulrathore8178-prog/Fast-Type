import React from 'react'
import { BrowserRouter, Routes, Route, useParams, useNavigate, Navigate, useLocation } from "react-router-dom";
import Login from './pages/loginPage';
import GamePage from './pages/gamePage';
import GamePage1 from './pages/gamePage1';
import Dashboard from './pages/dashboard';

const RequireAuth = ({ children }) => {
  const accessToken = localStorage.getItem("accessToken");
  const location = useLocation();

  if (!accessToken) {
    // Redirect to login page if not authenticated
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return children;
}

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/gamepage" element={<RequireAuth><GamePage /></RequireAuth>} />
        <Route path="/gamepage1" element={<RequireAuth><GamePage1 /></RequireAuth>} />
        <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
