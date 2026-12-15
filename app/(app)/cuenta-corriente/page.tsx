"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { formatARS, formatDate } from "@/lib/format";
import { motion } from "framer-motion";

type Movement = {
  id: string;
  clientId: string;
  fecha: string;
  tipo: string;
  referencia: string;
  debe: string | number;
  haber: string | number;
  saldo: string | number;
  client?: { razonSocial: string; codigoCliente: string } | null;
};
type ClientOption = { id: string; razonSocial: string };

const tipoLabel: Record<string, string> = { PRESUPUESTO: "Presupuesto", FACTURA: "Factura", NOTA_CREDITO: "Nota de crédito", NOTA_DEBITO: "Nota de débito", PAGO: "Cobro", RETENCION: "Retención", AJUSTE: "Ajuste" };

export default function CuentaCorrientePage() {
  const [clienteId, setClienteId] = useState("TODOS");
  const [movements, setMovements] = useState<Movement[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/account-movements").then((r) => (r.ok ? r.json() : Promise.reject(r))),
      fetch("/api/clients").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([movs, cls]) => { setMovements(movs?.data ?? []); setClients(cls?.data ?? []); })
      .catch(() => setError("No se pudo cargar la cuenta corriente."))
      .finally(() => setLoading(false));
  }, []);

  const visible = clienteId === "TODOS" ? movements : movements.filter((m) => m.clientId === clienteId);

  const totalDeuda = useMemo(() => {
    const balances = new Map<string, number>();
    for (const m of movements) balances.set(m.clientId, (balances.get(m.clientId) ?? 0) + Number(m.debe) - Number(m.haber));
    return [...balances.values()].reduce((acc, value) => acc + Math.max(value, 0), 0);
  }, [movements]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Cuenta corriente</h1>
          <p className="text-sm text-muted-foreground">Extracto cronológico por cliente</p>
        </div>
        <Select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="max-w-xs">
          <option value="TODOS">Todos los clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.razonSocial}</option>
          ))}
        </Select>
      </div>

      <Card className="p-4 border-vase-green/30 bg-vase-green-soft/30 max-w-sm">
        <p className="text-xs text-muted-foreground">Deuda total de clientes</p>
        <p className="mt-1 text-xl font-bold tabular-nums">{loading ? "—" : formatARS(totalDeuda)}</p>
      </Card>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-left text-xs font-medium text-muted-foreground">
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Referencia</th>
              <th className="px-4 py-3 text-right">Debe</th>
              <th className="px-4 py-3 text-right">Haber</th>
              <th className="px-4 py-3 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((m, i) => (
              <motion.tr
                key={m.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i, 20) * 0.02 }}
                className="border-b border-border last:border-0 hover:bg-secondary/40"
              >
                <td className="px-4 py-2.5 text-muted-foreground">{formatDate(m.fecha)}</td>
                <td className="px-4 py-2.5 font-medium">{m.client?.razonSocial ?? "—"}</td>
                <td className="px-4 py-2.5">{tipoLabel[m.tipo] ?? m.tipo}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{m.referencia}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{Number(m.debe) ? formatARS(Number(m.debe)) : "—"}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-vase-green">{Number(m.haber) ? formatARS(Number(m.haber)) : "—"}</td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatARS(Number(m.saldo))}</td>
              </motion.tr>
            ))}
            {!loading && !visible.length && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">Sin movimientos para este cliente.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
