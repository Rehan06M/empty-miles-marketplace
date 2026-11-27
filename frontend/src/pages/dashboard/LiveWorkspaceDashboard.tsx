
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarCheck,
  Truck,
  Package,
  IndianRupee,
  MapPinned,
  RefreshCw,
} from "lucide-react";

import {
  DashboardLayout,
} from "../../components/layout/DashboardLayout";

import {
  DashboardStat,
} from "../../components/dashboard/DashboardStat";

import {
  DashboardPanel,
} from "../../components/dashboard/DashboardPanel";

import {
  Button,
} from "../../components/ui/Button";

import {
  getOperationalAnalytics,
} from "../../services/analyticsApi";

import type {
  AnalyticsOverview,
} from "../../types/analytics";

type Props = {
  role: "shipper" | "carrier";
};

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function LiveWorkspaceDashboard({
  role,
}: Props) {
  const [data, setData] =
    useState<AnalyticsOverview | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setData(null);

    getOperationalAnalytics()
      .then((result) => {
        if (!active) return;

        if (result.role !== role.toUpperCase()) {
          throw new Error(
            "The analytics account role does not match this dashboard"
          );
        }

        setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Could not load dashboard"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role, refresh]);

  const isShipper = role === "shipper";
  const base = `/app/${role}`;

  const cards = !data
    ? []
    : isShipper
      ? [
          {
            label: "My Loads",
            value: String(
              data.inventory.loads?.total ?? 0
            ),
            description: "Shipments registered by your account",
            icon: Package,
          },
          {
            label: "Active Loads",
            value: String(
              data.inventory.loads?.active ?? 0
            ),
            description: "Currently active load listings",
            icon: Package,
          },
          {
            label: "Active Reservations",
            value: String(
              data.bookings.activeReservations
            ),
            description:
              "Pending, confirmed and in-transit bookings",
            icon: CalendarCheck,
          },
          {
            label: "Completed Quote Value",
            value:
              data.financials.completedQuotedCount > 0
                ? rupees.format(
                    data.financials.completedQuotedValueInr
                  )
                : "—",
            description:
              "Modeled freight quotes, not payments",
            icon: IndianRupee,
          },
        ]
      : [
          {
            label: "My Trucks",
            value: String(
              data.inventory.trucks?.total ?? 0
            ),
            description: "Trucks registered to your account",
            icon: Truck,
          },
          {
            label: "Active Journeys",
            value: String(
              data.inventory.journeys?.active ?? 0
            ),
            description: "Active empty-leg listings",
            icon: Truck,
          },
          {
            label: "Pending Requests",
            value: String(
              data.bookings.PENDING_APPROVAL
            ),
            description:
              "Unexpired booking requests awaiting approval",
            icon: CalendarCheck,
          },
          {
            label: "Modeled Earnings",
            value:
              data.financials
                .completedCarrierEarningsCount > 0
                ? rupees.format(
                    data.financials
                      .completedCarrierEarningsInr
                  )
                : "—",
            description:
              "Estimated carrier amount, not paid revenue",
            icon: IndianRupee,
          },
        ];

  return (
    <DashboardLayout
      role={role}
      title={
        isShipper
          ? "SHIPPER DASHBOARD."
          : "CARRIER DASHBOARD."
      }
      description={
        isShipper
          ? "Manage your real shipments and booking activity."
          : "Manage your trucks, journeys and incoming bookings."
      }
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() =>
              setRefresh((value) => value + 1)
            }
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>

        {loading && (
          <p
            role="status"
            className="text-sm text-muted"
          >
            Loading dashboard...
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <DashboardStat
                  key={card.label}
                  {...card}
                />
              ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <DashboardPanel
                title="Booking Overview"
                subtitle="Current statuses from your saved bookings"
              >
                <div className="space-y-3 text-sm text-ink">
                  <p>
                    Pending approval:{" "}
                    <strong>
                      {data.bookings.PENDING_APPROVAL}
                    </strong>
                  </p>

                  <p>
                    Confirmed:{" "}
                    <strong>
                      {data.bookings.CONFIRMED}
                    </strong>
                  </p>

                  <p>
                    In transit:{" "}
                    <strong>
                      {data.bookings.IN_TRANSIT}
                    </strong>
                  </p>

                  <p>
                    Completed:{" "}
                    <strong>
                      {data.bookings.COMPLETED}
                    </strong>
                  </p>
                </div>

                <Link
                  to={
                    isShipper
                      ? `${base}/bookings`
                      : `${base}/requests`
                  }
                  className="mt-5 inline-block text-sm font-semibold text-brand"
                >
                  Review bookings →
                </Link>
              </DashboardPanel>

              <DashboardPanel
                title="Precise Locations"
                subtitle="Set actual pickup and destination points"
              >
                <p className="text-sm leading-6 text-muted">
                  Select an area or address and confirm
                  its position on the map before
                  relying on route and detour estimates.
                </p>

                <Link
                  to={`${base}/locations`}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand"
                >
                  <MapPinned size={17} />
                  Set locations →
                </Link>

                <p className="mt-4 text-xs leading-5 text-muted">
                  Quoted amounts and CO₂ figures are
                  model estimates, not verified payments
                  or measured emissions.
                </p>
              </DashboardPanel>
            </div>

            <Link
              to={`${base}/analytics`}
              className="inline-block text-sm font-semibold text-brand"
            >
              Open full operational analytics →
            </Link>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
