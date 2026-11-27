
import test, { before } from "node:test";
import assert from "node:assert/strict";

// Run against a local or isolated test database.
// Do not run the full workflow against production.
const BASE = (
  process.env.E2E_API_BASE ??
  "http://localhost:5000/api/v1"
).replace(/\/$/, "");

const credentials = {
  SHIPPER: [
    process.env.E2E_SHIPPER_EMAIL,
    process.env.E2E_SHIPPER_PASSWORD,
  ],
  CARRIER: [
    process.env.E2E_CARRIER_EMAIL,
    process.env.E2E_CARRIER_PASSWORD,
  ],
  ADMIN: [
    process.env.E2E_ADMIN_EMAIL,
    process.env.E2E_ADMIN_PASSWORD,
  ],
};

const sessions = new Map();

async function request(
  path,
  { token, method = "GET", body } = {}
) {
  const headers = {
    Accept: "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(
    `${BASE}${path}`,
    {
      method,
      headers,

      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),

      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    }
  );

  const payload = await response
    .json()
    .catch(() => null);

  return {
    status: response.status,
    headers: response.headers,
    payload,
  };
}

function token(role) {
  const accessToken =
    sessions.get(role)?.accessToken;

  assert.ok(
    accessToken,
    `Missing ${role} access token`
  );

  return accessToken;
}

function expectEnvelope(result, context) {
  assert.equal(
    result.status,
    200,
    `${context}: ${JSON.stringify(result.payload)}`
  );

  assert.equal(
    result.payload?.success,
    true,
    `${context}: expected success=true`
  );

  assert.ok(
    result.payload?.data !== undefined,
    `${context}: missing data`
  );

  return result.payload.data;
}

function expectForbidden(result, context) {
  assert.equal(
    result.status,
    403,
    `${context}: ${JSON.stringify(result.payload)}`
  );

  assert.equal(
    result.payload?.success,
    false,
    `${context}: expected success=false`
  );
}

// Log in once as each role.
before(async () => {
  for (
    const [role, [email, password]]
    of Object.entries(credentials)
  ) {
    assert.ok(
      email && password,
      `Set E2E_${role}_EMAIL and E2E_${role}_PASSWORD`
    );

    const result = await request(
      "/auth/login",
      {
        method: "POST",
        body: {
          email,
          password,
        },
      }
    );

    assert.equal(
      result.status,
      200,
      `${role} login failed: ${JSON.stringify(result.payload)}`
    );

    assert.equal(
      result.payload?.data?.user?.role,
      role,
      `${role} credentials have wrong role`
    );

    assert.equal(
      result.payload?.data?.user?.status,
      "ACTIVE",
      `${role} account is not active`
    );

    assert.ok(
      result.payload?.data?.accessToken,
      `${role} login returned no token`
    );

    sessions.set(
      role,
      result.payload.data
    );
  }
});

test("health endpoint is reachable", async () => {
  const result = await request("/health");

  assert.equal(
    result.status,
    200,
    JSON.stringify(result.payload)
  );
});

test(
  "private endpoints reject requests without JWT",
  async () => {
    const paths = [
      "/bookings/mine",
      "/notifications",
      "/analytics/overview",
      "/admin/users",
    ];

    for (const path of paths) {
      const result = await request(path);

      assert.equal(
        result.status,
        401,
        `Expected 401 for ${path}; got ${result.status}`
      );
    }
  }
);

test(
  "all three accounts can read their own identity",
  async () => {
    for (
      const role of [
        "SHIPPER",
        "CARRIER",
        "ADMIN",
      ]
    ) {
      const result = await request(
        "/auth/me",
        {
          token: token(role),
        }
      );

      const data = expectEnvelope(
        result,
        `${role} /auth/me`
      );

      assert.equal(
        data.user?.role,
        role
      );

      assert.equal(
        data.user?.id,
        sessions.get(role).user.id
      );
    }
  }
);

test(
  "shipper owns booking list and carrier cannot access it",
  async () => {
    const mine = await request(
      "/bookings/mine",
      {
        token: token("SHIPPER"),
      }
    );

    assert.ok(
      Array.isArray(
        expectEnvelope(mine, "shipper bookings")
      )
    );

    expectForbidden(
      await request(
        "/bookings/mine",
        {
          token: token("CARRIER"),
        }
      ),
      "carrier /bookings/mine"
    );
  }
);

test(
  "carrier owns incoming requests and shipper cannot access them",
  async () => {
    const incoming = await request(
      "/bookings/incoming",
      {
        token: token("CARRIER"),
      }
    );

    assert.ok(
      Array.isArray(
        expectEnvelope(
          incoming,
          "carrier bookings"
        )
      )
    );

    expectForbidden(
      await request(
        "/bookings/incoming",
        {
          token: token("SHIPPER"),
        }
      ),
      "shipper /bookings/incoming"
    );
  }
);

test(
  "only shipper and carrier can access in-app notifications",
  async () => {
    for (
      const role of [
        "SHIPPER",
        "CARRIER",
      ]
    ) {
      const data = expectEnvelope(
        await request(
          "/notifications?page=1",
          {
            token: token(role),
          }
        ),
        `${role} notifications`
      );

      assert.ok(
        Array.isArray(data.items)
      );

      assert.ok(
        Number.isInteger(
          data.unreadCount
        )
      );
    }

    expectForbidden(
      await request(
        "/notifications?page=1",
        {
          token: token("ADMIN"),
        }
      ),
      "admin notifications"
    );
  }
);

test(
  "analytics uses the authenticated role and consistent totals",
  async () => {
    for (
      const role of [
        "SHIPPER",
        "CARRIER",
      ]
    ) {
      const result = await request(
        "/analytics/overview",
        {
          token: token(role),
        }
      );

      const data = expectEnvelope(
        result,
        `${role} analytics`
      );

      assert.equal(
        data.role,
        role
      );

      assert.ok(
        Array.isArray(
          data.monthlyRequests
        )
      );

      assert.equal(
        data.monthlyRequests.length,
        6
      );

      const statuses = [
        "PENDING_APPROVAL",
        "CONFIRMED",
        "IN_TRANSIT",
        "COMPLETED",
        "REJECTED",
        "CANCELLED",
        "EXPIRED",
      ];

      const sum = statuses.reduce(
        (total, status) =>
          total +
          data.bookings[status],
        0
      );

      assert.equal(
        sum,
        data.bookings.total,
        `${role} inconsistent booking totals`
      );
    }

    expectForbidden(
      await request(
        "/analytics/overview",
        {
          token: token("ADMIN"),
        }
      ),
      "admin analytics"
    );
  }
);

test(
  "admin oversight is inaccessible to shipper and carrier",
  async () => {
    const paths = [
      "/admin/overview",
      "/admin/users?page=1",
      "/admin/actions?page=1",
    ];

    for (const path of paths) {
      expectEnvelope(
        await request(path, {
          token: token("ADMIN"),
        }),
        `admin ${path}`
      );

      for (
        const role of [
          "SHIPPER",
          "CARRIER",
        ]
      ) {
        expectForbidden(
          await request(path, {
            token: token(role),
          }),
          `${role} ${path}`
        );
      }
    }
  }
);

test(
  "admin reports are protected and return bounded previews",
  async () => {
    const datasets = [
      "bookings",
      "loads",
      "journeys",
      "moderation",
    ];

    for (const dataset of datasets) {
      const path =
        `/admin/reports?dataset=${dataset}&days=30`;

      const data = expectEnvelope(
        await request(path, {
          token: token("ADMIN"),
        }),
        `admin ${dataset} report`
      );

      assert.equal(
        data.dataset,
        dataset
      );

      assert.ok(
        Array.isArray(data.headers)
      );

      assert.ok(
        Array.isArray(data.preview)
      );

      assert.ok(
        data.preview.length <= 10
      );

      assert.ok(
        data.exportedRows <= 500
      );

      assert.equal(
        typeof data.csv,
        "string"
      );
    }

    expectForbidden(
      await request(
        "/admin/reports?dataset=bookings&days=30",
        {
          token: token("SHIPPER"),
        }
      ),
      "shipper report access"
    );
  }
);

test(
  "admin report validation rejects unsupported periods",
  async () => {
    const result = await request(
      "/admin/reports?dataset=bookings&days=365",
      {
        token: token("ADMIN"),
      }
    );

    assert.equal(
      result.status,
      400,
      JSON.stringify(result.payload)
    );
  }
);

test(
  "authenticated responses include no-store caching",
  async () => {
    const result = await request(
      "/analytics/overview",
      {
        token: token("SHIPPER"),
      }
    );

    expectEnvelope(
      result,
      "analytics response headers"
    );

    assert.match(
      result.headers.get(
        "cache-control"
      ) ?? "",
      /no-store/i
    );
  }
);

test(
  "optional: verify a booking's stored event history",
  async (t) => {
    const bookingId =
      process.env.E2E_BOOKING_ID;

    if (!bookingId) {
      t.skip(
        "Set E2E_BOOKING_ID to test a specific booking"
      );
      return;
    }

    const result = await request(
      "/bookings/mine",
      {
        token: token("SHIPPER"),
      }
    );

    const bookings = expectEnvelope(
      result,
      "booking history"
    );

    const booking = bookings.find(
      (item) =>
        item.id === bookingId
    );

    assert.ok(
      booking,
      "E2E_BOOKING_ID not found in this shipper account"
    );

    assert.ok(
      Array.isArray(
        booking.events
      ),
      "Missing Step 22 event history"
    );

    for (
      let index = 1;
      index < booking.events.length;
      index++
    ) {
      assert.ok(
        new Date(
          booking.events[index - 1].occurredAt
        ) <=
        new Date(
          booking.events[index].occurredAt
        )
      );
    }

    if (
      booking.events.length > 0
    ) {
      assert.equal(
        booking.events.at(-1).toStatus,
        booking.status,
        "Latest event disagrees with booking status"
      );
    }
  }
);
