import React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const handleLogin = async () => {
    try {
        if (!username) return alert("Enter user name")
      const res = await axios.post("http://localhost:5000/api/user/login", {
        name: username,
      });
      console.log(res.data);

      const resData = res.data;

      if (resData?.status) {
        alert(resData?.message || "Login Success");
        const userData = JSON.stringify(resData?.data);
        localStorage.setItem("user", userData);
        navigate("/");
      } else {
        alert(resData?.message || "Login failed");
        return;
      }
    } catch (error) {
      console.error("Login failed:", error.response?.data || error.message);
      alert(error.response?.data?.message || "Login failed");
    }
  };
  const handleRegister = () => {
    navigate("/register");
  };
  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>Enter Your Name</h2>
        <div className="username-input">
          <input
            type="text"
            placeholder="Username..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <div>
            <button onClick={handleLogin}>Login</button>
            <button onClick={handleRegister}>Register</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
