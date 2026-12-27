import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
    const navigate = useNavigate();
    const { login, loading } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter both email and password.");
            return;
        }

        try {
            await login(email.trim(), password);
            navigate("/", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please check your credentials."
            );
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10">

            <div className="w-full max-w-md">

                {/* Branding */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center
                        w-14 h-14 rounded-2xl bg-blue-600 mb-4">
                        <Activity size={30} className="text-white" />
                    </div>

                    <h1 className="text-3xl font-bold text-white">
                        SystemPulse
                    </h1>

                    <p className="text-slate-400 mt-2">
                        Distributed Application Monitoring
                    </p>
                </div>

                {/* Login Card */}
                <div className="bg-slate-900 border border-slate-800
                    rounded-2xl p-8 shadow-xl">

                    <h2 className="text-2xl font-semibold text-white">
                        Welcome back
                    </h2>

                    <p className="text-slate-400 text-sm mt-2 mb-7">
                        Sign in to monitor your services.
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Email */}
                        <div>
                            <label className="block text-sm font-medium
                                text-slate-300 mb-2">
                                Email address
                            </label>

                            <div className="relative">
                                <Mail
                                    size={18}
                                    className="absolute left-3 top-1/2
                                    -translate-y-1/2 text-slate-500"
                                />

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    required
                                    className="w-full bg-slate-800 border
                                    border-slate-700 rounded-lg py-3 pl-10
                                    pr-4 text-white placeholder-slate-500
                                    outline-none focus:ring-2
                                    focus:ring-blue-500"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-sm font-medium
                                text-slate-300 mb-2">
                                Password
                            </label>

                            <div className="relative">
                                <Lock
                                    size={18}
                                    className="absolute left-3 top-1/2
                                    -translate-y-1/2 text-slate-500"
                                />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                    className="w-full bg-slate-800 border
                                    border-slate-700 rounded-lg py-3 pl-10
                                    pr-12 text-white placeholder-slate-500
                                    outline-none focus:ring-2
                                    focus:ring-blue-500"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2
                                    -translate-y-1/2 text-slate-400
                                    hover:text-white"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="bg-red-500/10 border
                                border-red-500/30 text-red-400
                                rounded-lg p-3 text-sm">
                                {error}
                            </div>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700
                            disabled:opacity-60 disabled:cursor-not-allowed
                            text-white font-semibold rounded-lg py-3
                            transition-colors"
                        >
                            {loading ? "Signing in..." : "Sign In"}
                        </button>

                    </form>

                    <p className="text-center text-sm text-slate-400 mt-6">
                        Don't have an account?{" "}
                        <Link
                            to="/register"
                            className="text-blue-400 hover:text-blue-300
                            font-medium"
                        >
                            Create account
                        </Link>
                    </p>

                </div>

                <p className="text-center text-xs text-slate-500 mt-6">
                    SystemPulse · Application Reliability Platform
                </p>

            </div>
        </div>
    );
};

export default Login;