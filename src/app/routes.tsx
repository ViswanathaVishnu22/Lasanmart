import { createBrowserRouter } from "react-router";
import SplashScreen from "./screens/SplashScreen";
import RoleSelection from "./screens/RoleSelection";
import Login from "./screens/Login";
import Signup from "./screens/Signup";
import BusinessOwnerLayout from "./layouts/BusinessOwnerLayout";
import ServiceProviderLayout from "./layouts/ServiceProviderLayout";
import PageWrapper from "./components/PageWrapper";
import BusinessHome from "./screens/business/BusinessHome";
import ServiceMarketplace from "./screens/business/ServiceMarketplace";
import ServiceList from "./screens/business/ServiceList";
import ServiceDetail from "./screens/business/ServiceDetail";
import ProjectTracker from "./screens/shared/ProjectTracker";
import ChatScreen from "./screens/shared/ChatScreen";
import ReviewScreen from "./screens/business/ReviewScreen";
import ProviderDashboard from "./screens/provider/ProviderDashboard";
import ProfileSetup from "./screens/provider/ProfileSetup";
import LeadsManagement from "./screens/provider/LeadsManagement";
import ProposalSystem from "./screens/provider/ProposalSystem";
import ProviderProjects from "./screens/provider/ProviderProjects";
import ProjectDetail from "./screens/provider/ProjectDetail";
import AdsOffersManagement from "./screens/provider/AdsOffersManagement";
import ServicesManagement from "./screens/provider/ServicesManagement";
import TeamManagement from "./screens/provider/TeamManagement";
import NotificationsScreen from "./screens/shared/NotificationsScreen";
import NotificationDetailScreen from "./screens/shared/NotificationDetailScreen";
import ProfilePage from "./screens/shared/ProfilePage";
import ViewProfile from "./screens/shared/ViewProfile";
import SubscriptionPlans from "./screens/business/SubscriptionPlans";
import EditProfile from "./screens/shared/EditProfile";
import HelpCenter from "./screens/shared/HelpCenter";
import PrivacyPolicy from "./screens/shared/PrivacyPolicy";
import ChangeAdminPassword from "./screens/provider/ChangeAdminPassword";
import SettingsScreen from "./screens/shared/SettingsScreen";
import MyOrders from "./screens/business/MyOrders";
import BundlePlans from "./screens/business/BundlePlans";
import BundleDetail from "./screens/business/BundleDetail";
import ProtectedRoute from "../guards/ProtectedRoute";
import RoleProtectedRoute from "../guards/RoleProtectedRoute";
import PublicOnlyRoute from "../guards/PublicOnlyRoute";
import RoleSelectionRoute from "../guards/RoleSelectionRoute";
import BusinessProfileCompleteRoute from "../guards/BusinessProfileCompleteRoute";
import BusinessProfileSetup from "./screens/business/BusinessProfileSetup";
import StaffPermissionRoute from "../guards/StaffPermissionRoute";
import OurClients from "./screens/provider/OurClients";
import ClientDetail from "./screens/provider/ClientDetail";
import { BUSINESS_ROLES, PROVIDER_ROLES } from "../types/user";

export const router = createBrowserRouter([
  // Splash decides where to go based on the resolved auth state.
  {
    path: "/",
    element: <PageWrapper><SplashScreen /></PageWrapper>,
  },

  // Login is only useful while the user is *not* fully signed in.
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        path: "/login",
        element: <PageWrapper><Login /></PageWrapper>,
      },
      {
        path: "/signup",
        element: <PageWrapper><Signup /></PageWrapper>,
      },
    ],
  },

  // Role selection is only valid for an OTP-verified user without a Firestore profile.
  {
    element: <RoleSelectionRoute />,
    children: [
      {
        path: "/role-selection",
        element: <PageWrapper><RoleSelection /></PageWrapper>,
      },
    ],
  },

  // Business owner tree: signed in + has profile + role is business_owner.
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RoleProtectedRoute allowedRoles={BUSINESS_ROLES} />,
        children: [
          {
            path: "/business/profile/setup",
            element: <PageWrapper><BusinessProfileSetup /></PageWrapper>,
          },
          {
            element: <BusinessProfileCompleteRoute />,
            children: [
              {
                path: "/business",
                element: <BusinessOwnerLayout />,
                children: [
                  { index: true, element: <BusinessHome /> },
                  { path: "marketplace", element: <ServiceMarketplace /> },
                  { path: "bundle-plans", element: <BundlePlans /> },
                  { path: "bundle/:bundleId", element: <BundleDetail /> },
                  { path: "category/:categoryId", element: <ServiceList /> },
                  { path: "service/:serviceId", element: <ServiceDetail /> },
                  { path: "review/:projectId", element: <ReviewScreen /> },
                  { path: "subscriptions", element: <SubscriptionPlans /> },
                  { path: "projects", element: <ProjectTracker /> },
                  { path: "chat", element: <ChatScreen /> },
                  { path: "chat/:chatId", element: <ChatScreen /> },
                  { path: "notifications", element: <NotificationsScreen /> },
                  { path: "notifications/:notificationId", element: <NotificationDetailScreen /> },
                  { path: "profile", element: <ProfilePage /> },
                  { path: "profile/view", element: <ViewProfile /> },
                  { path: "profile/edit", element: <EditProfile /> },
                  { path: "orders", element: <MyOrders /> },
                  { path: "help", element: <HelpCenter /> },
                  { path: "privacy", element: <PrivacyPolicy /> },
                  { path: "settings", element: <SettingsScreen /> },
                ],
              },
            ],
          },
        ],
      },
      {
        element: <RoleProtectedRoute allowedRoles={PROVIDER_ROLES} />,
        children: [
          {
            path: "/provider",
            element: <ServiceProviderLayout />,
            children: [
              { path: "profile/change-password", element: <ChangeAdminPassword /> },
              {
                element: <StaffPermissionRoute />,
                children: [
                  { index: true, element: <ProviderDashboard /> },
                  { path: "profile-setup", element: <ProfileSetup /> },
                  { path: "leads", element: <LeadsManagement /> },
                  { path: "proposal/:leadId", element: <ProposalSystem /> },
                  { path: "projects", element: <ProviderProjects /> },
                  { path: "project/:projectId", element: <ProjectDetail /> },
                  { path: "ads-offers", element: <AdsOffersManagement /> },
                  { path: "services", element: <ServicesManagement /> },
                  { path: "my-team", element: <TeamManagement /> },
                  { path: "team", element: <TeamManagement /> },
                  { path: "our-clients", element: <OurClients /> },
                  { path: "our-clients/:clientUid", element: <ClientDetail /> },
                  { path: "chat", element: <ChatScreen /> },
                  { path: "chat/:chatId", element: <ChatScreen /> },
                  { path: "notifications", element: <NotificationsScreen /> },
                  { path: "notifications/:notificationId", element: <NotificationDetailScreen /> },
                  { path: "profile", element: <ProfilePage /> },
                  { path: "profile/view", element: <ViewProfile /> },
                  { path: "profile/edit", element: <EditProfile /> },
                  { path: "help", element: <HelpCenter /> },
                  { path: "privacy", element: <PrivacyPolicy /> },
                  { path: "settings", element: <SettingsScreen /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);
