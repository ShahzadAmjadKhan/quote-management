import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { 
  FileText, 
  DollarSign, 
  TrendingUp, 
  Calendar,
  Eye,
  Download,
  Edit
} from 'lucide-react';

interface DashboardProps {
  userRole: 'sales' | 'admin';
}

export function Dashboard({ userRole }: DashboardProps) {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);
  const [viewQuote, setViewQuote] = useState<any | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadError(null);
        const res = await fetch('http://localhost:4000/api/quotes');
        if (!res.ok) throw new Error('Failed to load quotes');
        const data = await res.json();
        const normalized = data.map((q: any) => ({
          id: q.id,
          client: q.clientName,
          total: q.total ?? 0,
          status: q.status ?? 'draft',
          date: q.date,
          items: q.items?.length ?? 0
        }));
        setQuotations(normalized);
      } catch (e: any) {
        setLoadError(e?.message || 'Error loading');
      }
    };
    load();
  }, []);

  const stats = useMemo(() => ({
    totalQuotes: quotations.length,
    totalValue: quotations.reduce((sum, q) => sum + (q.total || 0), 0),
    pendingQuotes: quotations.filter(q => q.status === 'pending').length,
    monthlyGrowth: 23.5
  }), [quotations]);

  const openView = async (id: string) => {
    try {
      setViewError(null);
      setViewLoading(true);
      setViewOpen(true);
      const res = await fetch(`http://localhost:4000/api/quotes/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Failed to load quotation');
      const data = await res.json();
      setViewQuote(data);
    } catch (e: any) {
      setViewError(e?.message || 'Error loading quotation');
    } finally {
      setViewLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Quotations</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalQuotes}</div>
            <p className="text-xs text-muted-foreground">Active quotations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total quoted amount</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingQuotes}</div>
            <p className="text-xs text-muted-foreground">Awaiting response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Growth</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{stats.monthlyGrowth}%</div>
            <p className="text-xs text-muted-foreground">vs last month</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Quotations */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Quotations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loadError && (
              <div className="text-sm text-red-600">{loadError}</div>
            )}
            {quotations.map((quote) => (
              <div key={quote.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div>
                    <h4 className="font-medium">{quote.id}</h4>
                    <p className="text-sm text-muted-foreground">{quote.client}</p>
                  </div>
                  <Badge className={getStatusColor(quote.status)}>
                    {quote.status}
                  </Badge>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="font-medium">${quote.total.toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground">{quote.items} items</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {quote.date}
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline" onClick={() => openView(quote.id)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => window.open(`http://localhost:4000/api/quotes/${encodeURIComponent(quote.id)}/pdf`, '_blank')}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => {
                      const hashQuery = `?quoteId=${encodeURIComponent(quote.id)}`;
                      window.location.hash = `tab=create${hashQuery}`;
                    }}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Quotation Details {viewQuote?.id ? `- ${viewQuote.id}` : ''}</DialogTitle>
          </DialogHeader>
          {viewLoading && (
            <div className="text-sm text-muted-foreground">Loading...</div>
          )}
          {viewError && (
            <div className="text-sm text-red-600">{viewError}</div>
          )}
          {!viewLoading && viewQuote && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Client</div>
                  <div className="font-medium">{viewQuote.clientName}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Email</div>
                  <div className="font-medium">{viewQuote.clientEmail}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Phone</div>
                  <div className="font-medium">{viewQuote.clientPhone}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Date</div>
                  <div className="font-medium">{viewQuote.date}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Valid Until</div>
                  <div className="font-medium">{viewQuote.validUntil}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="font-medium capitalize">{viewQuote.status || 'draft'}</div>
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-2">Items</div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(viewQuote.items || []).map((it: any, idx: number) => (
                    <div key={it.id || idx} className="flex items-center justify-between p-2 border rounded">
                      <div className="text-sm">
                        <div className="font-medium">{it.pattern} / {it.color} / {it.size} / {it.material}</div>
                        <div className="text-muted-foreground">Qty: {it.quantity}  Unit: ${Number(it.unitPrice).toFixed(2)}  Disc: {it.discount}%</div>
                      </div>
                      <div className="font-semibold">${Number(it.total).toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-1 text-right">
                <div>Subtotal: ${Number(viewQuote.subtotal || 0).toFixed(2)}</div>
                <div>Discount ({Number(viewQuote.generalDiscount || 0)}%): -${((Number(viewQuote.subtotal || 0) * Number(viewQuote.generalDiscount || 0)) / 100).toFixed(2)}</div>
                <div>Tax ({Number(viewQuote.tax || 0)}%): ${((((Number(viewQuote.subtotal || 0) - (Number(viewQuote.subtotal || 0) * Number(viewQuote.generalDiscount || 0)) / 100)) * Number(viewQuote.tax || 0)) / 100).toFixed(2)}</div>
                <div className="text-lg font-semibold">Total: ${Number(viewQuote.total || 0).toFixed(2)}</div>
              </div>
              {viewQuote.notes && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Notes</div>
                  <div className="whitespace-pre-wrap text-sm">{viewQuote.notes}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}