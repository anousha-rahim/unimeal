// Register is now unified with Login on the same page
// This redirects to /login which handles both modes
import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
  useEffect(() => { navigate("/login?mode=signup", { replace: true }); }, [navigate]);
  return null;
}

export default Register;
