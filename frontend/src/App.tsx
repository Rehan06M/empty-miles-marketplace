
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./routes/ProtectedRoute";

import { LandingPage } from "./pages/public/LandingPage";
import { DesignSystemPreview } from "./pages/public/DesignSystemPreview";

import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";

import { ShipperDashboard } from "./pages/shipper/ShipperDashboard";
import { CarrierDashboard } from "./pages/carrier/CarrierDashboard";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminConsolePage } from "./pages/admin/AdminConsolePage";
import { AdminReportsPage } from "./pages/admin/AdminReportsPage";
import { MarketplaceScreen } from "./components/marketplace/MarketplaceScreen";
import { RouteMapPage } from "./pages/maps/RouteMapPage";
import { RoadAnalysisPage } from "./pages/maps/RoadAnalysisPage";
import { ShipperLoadsPage } from "./pages/shipper/ShipperLoadsPage";
import { ShipperMatchesPage } from "./pages/shipper/ShipperMatchesPage";
import { BookingManagementPage } from "./pages/bookings/BookingManagementPage";
import { NotificationCenterPage } from "./pages/notifications/NotificationCenterPage";
import { OperationsAnalyticsPage } from "./pages/analytics/OperationsAnalyticsPage";
import {
  LiveWorkspaceDashboard,
} from "./pages/dashboard/LiveWorkspaceDashboard";

import {
  LocationPrecisionPage,
} from "./pages/locations/LocationPrecisionPage";

function ShipperOnly({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["SHIPPER"]}>
      {children}
    </ProtectedRoute>
  );
}

function CarrierOnly({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["CARRIER"]}>
      {children}
    </ProtectedRoute>
  );
}

function AdminOnly({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      {children}
    </ProtectedRoute>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public landing page */}
          <Route path="/" element={<LandingPage />} />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated shipper workspace */}
          <Route
            path="/app/shipper"
            element={
              <ShipperOnly>
                <LiveWorkspaceDashboard role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/locations"
            element={
              <ShipperOnly>
                <LocationPrecisionPage role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/loads"
            element={
              <ShipperOnly>
                <ShipperLoadsPage />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/route-analysis"
            element={
              <ShipperOnly>
                <RoadAnalysisPage role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/map"
            element={
              <ShipperOnly>
                <RouteMapPage role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/matches"
            element={
              <ShipperOnly>
                <ShipperMatchesPage />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/bookings"
            element={
              <ShipperOnly>
                <BookingManagementPage role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/notifications"
            element={
              <ShipperOnly>
                <NotificationCenterPage role="shipper" />
              </ShipperOnly>
            }
          />
          <Route
            path="/app/shipper/analytics"
            element={
              <ShipperOnly>
                <OperationsAnalyticsPage role="shipper" />
              </ShipperOnly>
            }
          />
          {/* Authenticated carrier workspace */}
          <Route
            path="/app/carrier"
            element={
              <CarrierOnly>
                <LiveWorkspaceDashboard role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/locations"
            element={
              <CarrierOnly>
                <LocationPrecisionPage role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/trucks"
            element={
              <CarrierOnly>
                <MarketplaceScreen screen="trucks" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/route-analysis"
            element={
              <CarrierOnly>
                <RoadAnalysisPage role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/empty-legs"
            element={
              <CarrierOnly>
                <MarketplaceScreen screen="empty-legs" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/map"
            element={
              <CarrierOnly>
                <RouteMapPage role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/requests"
            element={
              <CarrierOnly>
                <BookingManagementPage role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/notifications"
            element={
              <CarrierOnly>
                <NotificationCenterPage role="carrier" />
              </CarrierOnly>
            }
          />
          <Route
            path="/app/carrier/analytics"
            element={
              <CarrierOnly>
                <OperationsAnalyticsPage role="carrier" />
              </CarrierOnly>
            }
          />

          {/* Authenticated admin workspace */}
          <Route
            path="/app/admin"
            element={
              <AdminOnly>
                <AdminConsolePage view="users" />
              </AdminOnly>
            }
          />
          <Route
            path="/app/admin/users"
            element={
              <AdminOnly>
                <AdminConsolePage view="users" />
              </AdminOnly>
            }
          />

          <Route
            path="/app/admin/marketplace"
            element={
              <AdminOnly>
                <AdminConsolePage view="marketplace" />
              </AdminOnly>
            }
          />

          <Route
            path="/app/admin/bookings"
            element={
              <AdminOnly>
                <AdminConsolePage view="bookings" />
              </AdminOnly>
            }
          />
          <Route
            path="/app/admin/reports"
            element={
              <AdminOnly>
                <AdminReportsPage />
              </AdminOnly>
            }
          />
          {/* Existing public development previews */}
          <Route
            path="/demo/shipper"
            element={<ShipperDashboard />}
          />
          <Route
            path="/demo/carrier"
            element={<CarrierDashboard />}
          />
          <Route
            path="/demo/admin"
            element={<AdminDashboard />}
          />

          <Route
            path="/demo/shipper/loads"
            element={<MarketplaceScreen screen="loads" />}
          />
          <Route
            path="/demo/shipper/matches"
            element={<MarketplaceScreen screen="matches" />}
          />
          <Route
            path="/demo/shipper/bookings"
            element={<MarketplaceScreen screen="bookings" />}
          />

          <Route
            path="/demo/carrier/trucks"
            element={<MarketplaceScreen screen="trucks" />}
          />
          <Route
            path="/demo/carrier/empty-legs"
            element={<MarketplaceScreen screen="empty-legs" />}
          />
          <Route
            path="/demo/carrier/requests"
            element={<MarketplaceScreen screen="requests" />}
          />

          <Route
            path="/design-preview"
            element={<DesignSystemPreview />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
