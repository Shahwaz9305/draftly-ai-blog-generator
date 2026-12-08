import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { registerUser, clearError } from "../store/authSlice";
import Logo from "../components/Logo";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, error } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return;
    }
    setLocalError("");
    const result = await dispatch(registerUser({ name, email, password }));
    if (registerUser.fulfilled.match(result)) navigate("/generate");
  };

  return (
    <div className="card auth">
      <div className="mb-2 flex flex-col items-center gap-1 text-center">
        <Logo size={40} />
        <h2 className="mt-2 text-xl font-semibold">Create your account</h2>
        <p className="hint">Start generating blog posts in minutes.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {(localError || error) && (
          <p className="error">{localError || error}</p>
        )}

        <button disabled={status === "loading"}>
          {status === "loading" ? "Creating account..." : "Register"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}