import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-950 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mr-2" />
        Loading workspace…
      </div>
    );
  }

  return token ? children : <Navigate to="/" replace />;
}
