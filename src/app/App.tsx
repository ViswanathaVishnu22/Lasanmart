import { RouterProvider } from "react-router";
import { Toaster } from "sonner";
import { AuthProvider } from "../contexts/AuthContext";
import DevRoleSwitcher from "./components/DevRoleSwitcher";
import { router } from "./routes";

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <DevRoleSwitcher />
      <Toaster position="top-center" richColors />
    </AuthProvider>
  );
}
