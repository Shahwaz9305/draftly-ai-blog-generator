import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

export default function GuestRoute({ children }) {
  const token = useSelector((state) => state.auth.token);
  return token ? <Navigate to="/generate" replace /> : children;
}