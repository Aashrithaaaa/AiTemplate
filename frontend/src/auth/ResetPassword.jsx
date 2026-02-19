import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import api from "../api/api";
import "./Auth.css";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!newPassword) {
      alert("Please enter new password");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/reset-password", {
        token: token,
        new_password: newPassword,
      });

      alert("Password reset successful. Please login.");
      navigate("/login");
    } catch (err) {
      alert("Reset link expired or invalid");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Reset Password</h2>

        <input
          type="password"
          className="auth-input"
          placeholder="Enter new password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <button className="auth-btn" onClick={handleSubmit} disabled={loading}>
          {loading ? "Resetting..." : "Reset Password"}
        </button>

        <div className="auth-footer">
          <a href="/login">Back to Login</a>
        </div>
      </div>
    </div>
  );
}
