// This file routes to the appropriate edit profile screen based on user type
import { useLocation } from "react-router";
import EditProfileScreen from "./EditProfileScreen";
import EditAdminProfile from "./EditAdminProfile";

export default function EditProfile() {
  const location = useLocation();
  const isBusinessRoute = location.pathname.startsWith('/business');

  return isBusinessRoute ? <EditProfileScreen /> : <EditAdminProfile />;
}
