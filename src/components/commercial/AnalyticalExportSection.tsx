import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { analyticalRows, ORIGIN_LABEL, type OriginSale } from "@/lib/commercialOriginReport";

const brl = (v: number | null) => v == null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function AnalyticalExportSection({ year, sales, monthly, currentMonth }: {
  year: number; sales: OriginSale[]; monthly: Map<string, Map<string, number>>; currentMonth: string;
}) {
  const rows = useMemo(() => analyticalRows(sales, monthly, currentMonth), [sales, monthly, currentMonth]);
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter((r) => r.email.toLowerCase().includes(t) || r.plan.toLowerCase().includes(t)) : rows;
  }, [rows, q]);

  const exportXlsx = () => {
    const data = rows.map((r) => ({
      "E-mail": r.email, "Data da venda": r.saleDate, "Safra": r.safra, "Tipo de cliente": ORIGIN_LABEL[r.kind],
      "Plano": r.plan, "Família do plano": r.family, "MRR de entrada": r.entryMrr, "LT (meses)": r.lt,
      "LTV": Math.round(r.ltv * 100) / 100, "Ativo": r.active ? "Sim" : "Não",
      [`MRR em ${currentMonth}`]: r.currentMrr ?? "", "Base da origem": r.originSource,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "Base analítica");
    const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `base_analitica_relatorio_comercial_${year}.xlsx`);
  };

  return (
    <Card aria-label="Base analítica">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Base analítica dos clientes</CardTitle>
          <p className="text-xs text-muted-foreground">{rows.length.toLocaleString("pt-BR")} vendas de {year}, uma linha por venda, com LT, LTV e situação atual.</p>
        </div>
        <div className="flex gap-2">
          <Input placeholder="Buscar e-mail ou plano" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 w-56" />
          <Button size="sm" onClick={exportXlsx} disabled={!rows.length}><Download className="mr-1 h-4 w-4" />Exportar Excel</Button>
        </div>
      </CardHeader>
      <CardContent className="max-h-96 overflow-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>E-mail</TableHead><TableHead>Data</TableHead><TableHead>Tipo</TableHead><TableHead>Plano</TableHead>
            <TableHead className="text-right">MRR entrada</TableHead><TableHead className="text-right">LT</TableHead>
            <TableHead className="text-right">LTV</TableHead><TableHead>Ativo</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {shown.slice(0, 200).map((r, i) => (
              <TableRow key={`${r.email}-${r.saleDate}-${i}`}>
                <TableCell className="max-w-[220px] truncate">{r.email}</TableCell>
                <TableCell className="tabular-nums">{r.saleDate.split("-").reverse().join("/")}</TableCell>
                <TableCell>{ORIGIN_LABEL[r.kind]}</TableCell>
                <TableCell>{r.plan}</TableCell>
                <TableCell className="text-right tabular-nums">{brl(r.entryMrr)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.lt}</TableCell>
                <TableCell className="text-right tabular-nums">{brl(r.ltv)}</TableCell>
                <TableCell>{r.active ? "Sim" : "Não"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {shown.length > 200 && <p className="pt-2 text-xs text-muted-foreground">Mostrando 200 de {shown.length.toLocaleString("pt-BR")}; a exportação traz todas.</p>}
      </CardContent>
    </Card>
  );
}
