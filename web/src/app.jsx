import React from "react";
import { Routes, Route } from "react-router-dom";
import Landing from "./routes/Landing";
import CitizenDashboard from "./routes/CitizenDashboard";
import AnalystDashboard from "./routes/AnalystDashboard";
import AdminDashboard from "./routes/AdminDashboard";
import { ToastContainer } from "react-toastify";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/citizen" element={<CitizenDashboard />} />
        <Route path="/analyst" element={<AnalystDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
      <ToastContainer />
    </>
  );
}
