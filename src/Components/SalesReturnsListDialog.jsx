import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  FileDown,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Badge } from './ui/badge.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.jsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.jsx';
import { getSalesReturn, listSalesReturns, voidSalesReturn } from '../services/medicineService.js';
import { formatCurrency, formatLedgerDate } from '../utils/ledgerFormat.js';
import { useShopSettings } from '../context/SettingsContext.jsx';

const refundLabel = (value) => {
  const method = String(value || 'cash').toLowerCase();
  if (method === 'upi') return 'UPI';
  if (method === 'card') return 'Card';
  if (method === 'credit') return 'Credit';
  if (method === 'none') return 'No refund';
  return 'Cash';
};

const SalesReturnsListDialog = ({ open, onOpenChange }) => {
  const { settings: shopSettings } = useShopSettings();
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [voidingId, setVoidingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState({ returns: [], total: 0, summary: { count: 0, amount: 0 } });

  useEffect(() => {
    if (open) {
      setNotice('');
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const response = await listSalesReturns({
          q: query.trim(),
          from,
          to,
          limit: 100,
        });

        if (!cancelled) {
          setData(response || { returns: [], total: 0, summary: { count: 0, amount: 0 } });
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError?.response?.data?.message
            || requestError.message
            || 'Could not load sales returns.',
          );
          setData({ returns: [], total: 0, summary: { count: 0, amount: 0 } });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, query.trim() ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, from, to, refreshKey]);

  const handlePdf = async (entry) => {
    if (downloadingId !== null) return;

    setDownloadingId(entry.id);
    setError('');

    try {
      const detail = await getSalesReturn(entry.id);
      const { generateSalesReturnPdf } = await import('../utils/salesReturnPdf.js');
      generateSalesReturnPdf({ ...detail, shop: shopSettings });
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message
        || requestError.message
        || 'Could not generate the return PDF.',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleVoid = async (entry) => {
    if (voidingId !== null) return;

    const confirmed = window.confirm(
      `Void return ${entry.returnNumber} and reverse its restocked quantity?\n\n` +
      'Damaged quantities are not affected. This cannot be undone.',
    );
    if (!confirmed) return;

    setVoidingId(entry.id);
    setError('');
    setNotice('');

    try {
      await voidSalesReturn(entry.id);
      setNotice(`Return ${entry.returnNumber} voided.`);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message
        || requestError.message
        || 'Could not void the sales return.',
      );
    } finally {
      setVoidingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[980px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-rose-600" />
            Sales returns
          </DialogTitle>
          <DialogDescription>
            Search customer returns and download their credit notes.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            {notice}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="returns-search" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="returns-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Return no., invoice or customer"
                className="border-slate-300 bg-white pl-9 text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="returns-from" className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <CalendarDays className="h-3 w-3" />
              From
            </label>
            <Input
              id="returns-from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="returns-to" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              To
            </label>
            <Input
              id="returns-to"
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
          <span>
            {loading ? 'Loading returns…' : `${data.total} return${data.total === 1 ? '' : 's'}`}
          </span>
          <span>
            Refunded: <span className="font-semibold text-slate-800 dark:text-slate-200">{formatCurrency(data.summary?.amount)}</span>
          </span>
        </div>

        <div className="overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Return</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Refund</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
                    Loading returns…
                  </TableCell>
                </TableRow>
              ) : data.returns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    No sales returns found.
                  </TableCell>
                </TableRow>
              ) : (
                data.returns.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {entry.returnNumber}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatLedgerDate(entry.date)}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-300">
                      {entry.invoiceNumber}
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {entry.customerName || 'Walk-in customer'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {entry.customerPhone || 'No phone'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge className="border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {refundLabel(entry.refundMethod)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(entry.refundAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Download return PDF"
                          onClick={() => handlePdf(entry)}
                          disabled={downloadingId === entry.id}
                          className="h-8 w-8 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-950/50"
                        >
                          {downloadingId === entry.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <FileDown className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Void return and reverse stock"
                          onClick={() => handleVoid(entry)}
                          disabled={voidingId === entry.id}
                          className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        >
                          {voidingId === entry.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SalesReturnsListDialog;
