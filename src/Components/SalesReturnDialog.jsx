import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Loader2,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  createSalesReturn,
  getInvoiceReturnContext,
} from '../services/medicineService.js';
import { formatCurrency, formatLedgerDate } from '../utils/ledgerFormat.js';
import { inputDateToIso, todayInputDate } from '../utils/invoiceDate.js';
import { useShopSettings } from '../context/SettingsContext.jsx';

const PACK_PATTERN = /^(PACK|PACKS|STRIP|STRIPS|BOX|BOXES|BOTTLE|BOTTLES|PIECE|PIECES|UNIT|UNITS)$/i;
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const isPackSale = (item) => PACK_PATTERN.test(String(item.saleUnit || 'PACK'));

const fieldClass =
  'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

const lineRefund = (item) => {
  const qty = Number(item.returnQty) || 0;
  if (qty <= 0) return { subtotal: 0, discount: 0, gst: 0, total: 0 };

  const unitsPerPack = Math.max(1, Number(item.unitsPerPack) || 1);
  const packQuantity = isPackSale(item) ? qty : qty / unitsPerPack;
  const subtotal = round2((Number(item.unitPrice) || 0) * packQuantity);
  const discount = round2(subtotal * ((Number(item.discount) || 0) / 100));
  const gst = round2((subtotal - discount) * ((Number(item.gstPercentage) || 0) / 100));

  return {
    subtotal,
    discount,
    gst,
    total: round2(subtotal - discount + gst),
  };
};

const displayUnitPrice = (item) => {
  const unitsPerPack = Math.max(1, Number(item.unitsPerPack) || 1);
  const packPrice = Number(item.unitPrice) || 0;
  return isPackSale(item) ? packPrice : packPrice / unitsPerPack;
};

const SalesReturnDialog = ({ invoice, open, onOpenChange, onSaved }) => {
  const { settings: shopSettings } = useShopSettings();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [context, setContext] = useState(null);
  const [items, setItems] = useState([]);
  const [date, setDate] = useState(todayInputDate);
  const [reason, setReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('cash');
  const [refundReference, setRefundReference] = useState('');

  useEffect(() => {
    if (!invoice || !open) return undefined;

    let cancelled = false;
    setLoading(true);
    setError('');
    setDate(todayInputDate());
    setReason('');
    setRefundMethod('cash');
    setRefundReference('');
    setContext(null);
    setItems([]);

    getInvoiceReturnContext(invoice.id)
      .then((response) => {
        if (cancelled) return;
        setContext(response);
        setItems((response.items || []).map((item) => ({
          ...item,
          returnQty: '',
          restock: true,
        })));
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(
            requestError?.response?.data?.message
            || requestError.message
            || 'Could not load the invoice return details.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [invoice, open]);

  const totals = useMemo(() => {
    const selected = items.filter((item) => Number(item.returnQty) > 0);
    const subtotal = round2(selected.reduce((sum, item) => sum + lineRefund(item).subtotal, 0));
    const discount = round2(selected.reduce((sum, item) => sum + lineRefund(item).discount, 0));
    const gst = round2(selected.reduce((sum, item) => sum + lineRefund(item).gst, 0));

    return {
      subtotal,
      discount,
      gst,
      total: round2(subtotal - discount + gst),
      count: selected.length,
    };
  }, [items]);

  const updateItem = (invoiceItemId, changes) => {
    setItems((prev) => prev.map((item) => (
      item.invoiceItemId === invoiceItemId ? { ...item, ...changes } : item
    )));
  };

  const setMaximum = (invoiceItemId) => {
    setItems((prev) => prev.map((item) => (
      item.invoiceItemId === invoiceItemId
        ? { ...item, returnQty: item.returnableQuantity }
        : item
    )));
  };

  const handleSave = async () => {
    if (saving) return;

    const selected = [];
    for (const item of items) {
      const qty = Number(item.returnQty) || 0;
      if (qty <= 0) continue;

      if (qty > item.returnableQuantity + 1e-9) {
        setError(`Only ${item.returnableQuantity} ${item.saleUnit} of ${item.name} remain returnable.`);
        return;
      }

      selected.push({
        invoiceItemId: item.invoiceItemId,
        qty,
        restock: item.restock !== false,
      });
    }

    if (selected.length === 0) {
      setError('Enter a return quantity for at least one medicine.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await createSalesReturn({
        invoiceId: invoice.id,
        date: inputDateToIso(date),
        reason: reason.trim(),
        refundMethod,
        refundReference: refundReference.trim(),
        items: selected,
      });

      const salesReturn = response?.return;
      if (salesReturn) {
        try {
          const { generateSalesReturnPdf } = await import('../utils/salesReturnPdf.js');
          generateSalesReturnPdf({
            ...salesReturn,
            shop: shopSettings,
          });
        } catch (pdfError) {
          console.error('Error generating sales return PDF:', pdfError);
        }
      }

      onSaved?.(salesReturn);
      onOpenChange(false);
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message
        || requestError.message
        || 'Could not save the sales return.',
      );
    } finally {
      setSaving(false);
    }
  };

  const canReturn = context?.canReturn ?? false;

  return (
    <Dialog open={open} onOpenChange={(next) => (!saving ? onOpenChange(next) : null)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[1060px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-rose-600" />
            Sales return / credit note
          </DialogTitle>
          <DialogDescription>
            Return full or partial quantities from invoice{' '}
            <span className="font-mono font-semibold">{invoice?.invoiceNumber || '—'}</span>.
            Restocked items go back to their original batch; damaged items are recorded without
            changing stock.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && context && !canReturn && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            This invoice cannot be returned because it was voided or never deducted stock.
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <Label htmlFor="return-date" className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <CalendarDays className="h-3.5 w-3.5" />
              Return date
            </Label>
            <Input
              id="return-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <Label htmlFor="return-refund-method" className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Refund method
            </Label>
            <select
              id="return-refund-method"
              value={refundMethod}
              onChange={(event) => setRefundMethod(event.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-[3px] focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="credit">Customer credit</option>
              <option value="none">No refund</option>
            </select>
          </div>

          <div>
            <Label htmlFor="return-refund-reference" className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Refund reference
            </Label>
            <Input
              id="return-refund-reference"
              value={refundReference}
              onChange={(event) => setRefundReference(event.target.value)}
              placeholder="UPI / card reference"
              className={fieldClass}
            />
          </div>

          <div>
            <Label htmlFor="return-reason" className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Reason
            </Label>
            <Input
              id="return-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Returned, damaged, expired…"
              className={fieldClass}
            />
          </div>
        </div>

        {context?.returns?.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/40">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Previous returns on this invoice
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {context.returns.map((entry) => (
                <span
                  key={entry.id}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <span className="font-mono font-semibold">{entry.returnNumber}</span>
                  <span className="text-slate-300">·</span>
                  {formatLedgerDate(entry.date)}
                  <span className="text-slate-300">·</span>
                  {formatCurrency(entry.refundAmount)}
                  <span className="text-slate-300">·</span>
                  {String(entry.refundMethod || 'cash').toUpperCase()}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead className="text-center">Sold</TableHead>
                <TableHead className="text-center">Already returned</TableHead>
                <TableHead className="text-center">Return qty</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead className="text-center">Restock</TableHead>
                <TableHead className="text-right">Refund</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
                    Loading invoice lines…
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No returnable lines found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => {
                  const refund = lineRefund(item);
                  const remaining = Number(item.returnableQuantity) || 0;

                  return (
                    <TableRow key={item.invoiceItemId}>
                      <TableCell>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Batch {item.batchNumber || '—'} · Exp {item.expiryDate || '—'}
                        </p>
                      </TableCell>
                      <TableCell className="text-center text-slate-600 dark:text-slate-300">
                        {item.saleQuantity} {item.saleUnit}
                      </TableCell>
                      <TableCell className="text-center text-slate-600 dark:text-slate-300">
                        {item.returnedQuantity} {item.saleUnit}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Input
                            type="number"
                            min="0"
                            max={remaining}
                            step="any"
                            value={item.returnQty}
                            onChange={(event) => updateItem(item.invoiceItemId, {
                              returnQty: event.target.value,
                            })}
                            disabled={remaining <= 0}
                            aria-label={`Return quantity for ${item.name}`}
                            className={`${fieldClass} h-8 w-20 text-center`}
                          />
                          <button
                            type="button"
                            onClick={() => setMaximum(item.invoiceItemId)}
                            disabled={remaining <= 0}
                            className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            All
                          </button>
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {remaining} available
                        </p>
                      </TableCell>
                      <TableCell className="text-right text-slate-600 dark:text-slate-300">
                        {formatCurrency(displayUnitPrice(item))}
                      </TableCell>
                      <TableCell className="text-center">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={item.restock !== false}
                            onChange={(event) => updateItem(item.invoiceItemId, {
                              restock: event.target.checked,
                            })}
                            className="h-3.5 w-3.5 rounded border-slate-300"
                          />
                          Restock
                        </label>
                        {item.restock === false && (
                          <p className="mt-0.5 text-[10px] font-medium text-amber-600">Damaged</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(refund.total)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="ml-auto w-full max-w-xs space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-950/50">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {formatCurrency(totals.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>Discount</span>
            <span className="font-medium text-rose-600">− {formatCurrency(totals.discount)}</span>
          </div>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span>GST</span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              + {formatCurrency(totals.gst)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900 dark:border-slate-700 dark:text-slate-100">
            <span>Refund total</span>
            <span>{formatCurrency(totals.total)}</span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving || loading || !canReturn || totals.count === 0}
            className="gap-2 bg-rose-700 text-white hover:bg-rose-800"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving return…' : 'Save return & PDF'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SalesReturnDialog;
