import React from "react";
import { Navigate } from "react-router-dom";

const AuthRoute = ({ children }) => {
  const isAuth = localStorage.getItem("user");

  if (isAuth) return <Navigate to="/" replace />;

  return children;
};

export default AuthRoute;
