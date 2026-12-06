
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  dateTime,
  money,
  num,
  STATUS_COLOR,
  STATUS_LABEL,
  type OrderStatus,
} from "@/lib/format";

type Order = {
  order_no: number;
  status: OrderStatus;
  total: number;
  subtotal: number;
  delivery_fee: number;
  payment_method: string;
  created_at: string;
  address: string;
  order_items: {
    name: string;
    unit: string;
    quantity: number;
    unit_price: number;
  }[];
};

type LookupResult = Order | { error: string };

const KEY = "722-my-orders";

const STEPS: OrderStatus[] = [
  "new",
  "accepted",
  "preparing",
  "delivering",
  "delivered",
];

function Inner() {
  const sp = useSearchParams();
  const fresh = sp.get("yangi");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState({ no: "", phone: "+998" });
  const [err, setErr] = useState("");

  const fetchOne = useCallback(
    async (no: number | string, phone: string): Promise<LookupResult> => {
      try {
        const r = await fetch("/api/orders/lookup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ orderNo: no, phone }),
          cache: "no-store",
        });

        const j = await r.json().catch(() => ({}));

        return r.ok
          ? (j.order as Order)
          : { error: j.error ?? "Buyurtma topilmadi" };
      } catch {
        return { error: "Internet bilan bog‘lanishda xatolik" };
      }
    },
    []
  );

  const refreshOrders = useCallback(async () => {
    let saved: { no: number; phone: string }[] = [];

    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    } catch {
      saved = [];
    }

    if (!saved.length) return;

    const results = await Promise.all(
      saved.map((s) => fetchOne(s.no, s.phone))
    );

    const updated = results.filter(
      (r): r is Order => "order_no" in r
    );

    if (updated.length) {
      setOrders(updated);
    }
  }, [fetchOne]);

  useEffect(() => {
    let active = true;

    const initialLoad = async () => {
      await refreshOrders();

      if (active) {
        setLoading(false);
      }
    };

    initialLoad();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshOrders();
      }
    }, 5000);

    const handleVisible = () => {
      if (document.visibilityState === "visible") {
        refreshOrders();
      }
    };

    document.addEventListener("visibilitychange", handleVisible);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, [refreshOrders]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setErr("");

    const phone = q.phone.replace(/[\s()-]/g, "");
    const orderNo = q.no.replace(/\D/g, "");

    const r = await fetchOne(orderNo, phone);

    if ("order_no" in r) {
      setOrders((old) => {
        const filtered = old.filter(
          (x) => x.order_no !== r.order_no
        );

        return [r, ...filtered];
      });

      try {
        const prev = JSON.parse(localStorage.getItem(KEY) ?? "[]");

        const filtered = prev.filter(
          (x: { no: number }) => x.no !== r.order_no
        );

        localStorage.setItem(
          KEY,
          JSON.stringify([
            { no: r.order_no, phone },
            ...filtered,
          ].slice(0, 20))
        );
      } catch {
        // localStorage xatosi
      }
    } else {
      setErr(r.error ?? "Buyurtma topilmadi");
    }
  }

  return (
    <div className="container-x py-8">
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">
        Buyurtmalarim
      </h1>

      {fresh && (
        <div
          role="status"
          className="mb-6 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200"
        >
          <p className="text-lg font-extrabold text-emerald-800">
            Buyurtmangiz qabul qilindi! ✓
          </p>

          <p className="mt-1 text-sm text-emerald-700">
            Buyurtma raqami: <b>#{fresh}</b>. Tez orada operatorimiz siz
            bilan bog‘lanadi.
          </p>
        </div>
      )}

      <form
        onSubmit={search}
        className="card mb-6 flex flex-wrap items-end gap-3 p-4"
      >
        <div className="min-w-40 flex-1">
          <label className="label" htmlFor="no">
            Buyurtma raqami
          </label>

          <input
            id="no"
            className="input"
            inputMode="numeric"
            placeholder="722001"
            value={q.no}
            onChange={(e) =>
              setQ({ ...q, no: e.target.value })
            }
            required
          />
        </div>

        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="ph">
            Telefon raqami
          </label>

          <input
            id="ph"
            className="input"
            inputMode="tel"
            value={q.phone}
            onChange={(e) =>
              setQ({ ...q, phone: e.target.value })
            }
            required
          />
        </div>

        <button className="btn-primary">Kuzatish</button>

        {err && (
          <p className="w-full text-sm text-accent-600">
            {err}
          </p>
        )}
      </form>

      {loading ? (
        <div className="skeleton h-40 w-full" />
      ) : orders.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-500">
          Buyurtmani kuzatish uchun raqam va telefon kiriting.
        </p>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => {
            const idx = STEPS.indexOf(o.status);

            return (
              <li key={o.order_no} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-extrabold">
                      #{o.order_no}
                    </p>

                    <p className="text-xs text-slate-500">
                      {dateTime(o.created_at)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_COLOR[o.status]}`}
                  >
                    {STATUS_LABEL[o.status]}
                  </span>
                </div>

                {o.status !== "cancelled" && (
                  <ol className="my-5 grid grid-cols-5 gap-1 text-center text-[10px] font-medium sm:text-xs">
                    {STEPS.map((s, i) => (
                      <li key={s}>
                        <div
                          className={`mx-auto mb-1.5 h-1.5 rounded-full ${
                            i <= idx
                              ? "bg-brand-600"
                              : "bg-slate-200"
                          }`}
                        />

                        <span
                          className={
                            i <= idx
                              ? "text-brand-700"
                              : "text-slate-400"
                          }
                        >
                          {STATUS_LABEL[s]}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                <ul className="mt-3 space-y-1 text-sm">
                  {o.order_items.map((i, k) => (
                    <li
                      key={k}
                      className="flex justify-between gap-3"
                    >
                      <span>
                        {i.name}{" "}
                        <span className="text-slate-400">
                          × {num(i.quantity)} {i.unit}
                        </span>
                      </span>

                      <span className="font-semibold">
                        {money(i.unit_price * i.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t pt-3 text-sm">
                  <span className="text-slate-500">
                    {o.payment_method} · Yetkazib berish:{" "}
                    {money(o.delivery_fee)}
                  </span>

                  <b className="text-brand-700">
                    Jami: {money(o.total)}
                  </b>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-8">
          <div className="skeleton h-40 w-full" />
        </div>
      }
    >
      <Inner />
    </Suspense>
  );
}
