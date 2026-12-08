import { Link,NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../store/authSlice";
import Logo from "./Logo";

const linkClass = ({ isActive }) =>
  `rounded-md px-2 py-1 transition ${
    isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:text-brand-600"
  }`;

export default function Navbar() {
  const { token, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to={token ? "/generate" : "/login"}>
        <Logo />
      </Link>

      <div className="nav-links">
        {token ? (
          <>
            <NavLink to="/generate" className={linkClass}>Generate</NavLink>
            <NavLink to="/posts" className={linkClass}>My Posts</NavLink>
            <span className="hidden text-slate-500 sm:inline">{user?.name}</span>
            <button className="btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">
              <span className="rounded-lg bg-brand-600 px-3 py-2 text-white hover:bg-brand-700">
                Sign up
              </span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}