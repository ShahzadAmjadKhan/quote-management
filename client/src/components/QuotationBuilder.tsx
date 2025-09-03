import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { 
  Plus, 
  Trash2, 
  Upload, 
  Download, 
  Save,
  Calculator
} from 'lucide-react';
import { ProductSelector } from './ProductSelector';
import { PhotoUpload } from './PhotoUpload';

interface QuotationBuilderProps {
  userRole: 'sales' | 'admin';
}

interface QuotationItem {
  id: string;
  pattern: string;
  color: string;
  size: string;
  material: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  photos: string[];
}

interface QuotationData {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  date: string;
  validUntil: string;
  items: QuotationItem[];
  subtotal: number;
  generalDiscount: number;
  tax: number;
  total: number;
  notes: string;
}

export function QuotationBuilder({ userRole }: QuotationBuilderProps) {
  const [quotation, setQuotation] = useState<QuotationData>({
    id: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    date: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [],
    subtotal: 0,
    generalDiscount: 0,
    tax: 8.5,
    total: 0,
    notes: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load existing quote if quoteId is provided via URL
  useEffect(() => {
    const parseQuoteId = (): string | null => {
      const fromSearch = new URLSearchParams(window.location.search).get('quoteId');
      if (fromSearch) return fromSearch;
      if (window.location.hash) {
        const hashQuery = window.location.hash.split('?')[1] || '';
        const sp = new URLSearchParams(hashQuery);
        const fromHash = sp.get('quoteId');
        if (fromHash) return fromHash;
      }
      return null;
    };
    const id = parseQuoteId();
    if (!id) return;
    const load = async () => {
      try {
        setLoadError(null);
        const res = await fetch(`http://localhost:4000/api/quotes/${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error('Failed to load quotation');
        const data: QuotationData = await res.json();
        setQuotation(data);
      } catch (e: any) {
        setLoadError(e?.message || 'Error loading quotation');
      }
    };
    load();
  }, []);

  // Calculate totals whenever items or discounts change
  useEffect(() => {
    const subtotal = quotation.items.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = (subtotal * quotation.generalDiscount) / 100;
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = (taxableAmount * quotation.tax) / 100;
    const total = taxableAmount + taxAmount;

    setQuotation(prev => ({
      ...prev,
      subtotal,
      total
    }));
  }, [quotation.items, quotation.generalDiscount, quotation.tax]);

  const addItem = () => {
    const newItem: QuotationItem = {
      id: `item-${Date.now()}`,
      pattern: '',
      color: '',
      size: '',
      material: '',
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      total: 0,
      photos: []
    };

    setQuotation(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
  };

  const updateItem = (itemId: string, updates: Partial<QuotationItem>) => {
    setQuotation(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === itemId) {
          const updatedItem = { ...item, ...updates };
          const discountAmount = (updatedItem.unitPrice * updatedItem.discount) / 100;
          const discountedPrice = updatedItem.unitPrice - discountAmount;
          updatedItem.total = discountedPrice * updatedItem.quantity;
          return updatedItem;
        }
        return item;
      })
    }));
  };

  const removeItem = (itemId: string) => {
    setQuotation(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== itemId)
    }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setSaveError(null);
      const method = quotation.id ? 'PUT' : 'POST';
      const url = quotation.id 
        ? `http://localhost:4000/api/quotes/${encodeURIComponent(quotation.id)}`
        : 'http://localhost:4000/api/quotes';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quotation)
      });
      if (!res.ok) throw new Error('Failed to save quote');
      const saved = await res.json();
      setQuotation(saved);
      alert('Quotation saved successfully!');
    } catch (e: any) {
      setSaveError(e?.message || 'Error saving');
    } finally {
      setIsSaving(false);
    }
  };

  const handleGeneratePDF = async () => {
    try {
      setIsGeneratingPdf(true);
      // Ensure latest data is saved before generating
      const url = `http://localhost:4000/api/quotes/${encodeURIComponent(quotation.id)}`;
      let res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quotation)
      });
      if (res.status === 404) {
        res = await fetch('http://localhost:4000/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(quotation)
        });
      }
      if (!res.ok) throw new Error('Failed to save before PDF');
      const saved = await res.json();
      setQuotation(saved);
      window.open(`http://localhost:4000/api/quotes/${encodeURIComponent(saved.id)}/pdf`, '_blank');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Create New Quotation</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button onClick={handleGeneratePDF} disabled={isGeneratingPdf}>
            <Download className="h-4 w-4 mr-2" />
            {isGeneratingPdf ? 'Generating...' : 'Generate PDF'}
          </Button>
        </div>
      </div>
      {loadError && (
        <div className="text-sm text-red-600">{loadError}</div>
      )}
      {saveError && (
        <div className="text-sm text-red-600">{saveError}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Client Information */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientName">Client Name</Label>
                <Input
                  id="clientName"
                  value={quotation.clientName}
                  onChange={(e) => setQuotation(prev => ({ ...prev, clientName: e.target.value }))}
                  placeholder="Enter client name"
                />
              </div>
              <div>
                <Label htmlFor="clientEmail">Email</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  value={quotation.clientEmail}
                  onChange={(e) => setQuotation(prev => ({ ...prev, clientEmail: e.target.value }))}
                  placeholder="client@example.com"
                />
              </div>
              <div>
                <Label htmlFor="clientPhone">Phone</Label>
                <Input
                  id="clientPhone"
                  value={quotation.clientPhone}
                  onChange={(e) => setQuotation(prev => ({ ...prev, clientPhone: e.target.value }))}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <Label htmlFor="validUntil">Valid Until</Label>
                <Input
                  id="validUntil"
                  type="date"
                  value={quotation.validUntil}
                  onChange={(e) => setQuotation(prev => ({ ...prev, validUntil: e.target.value }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quotation Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${quotation.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <Label htmlFor="generalDiscount">Discount (%):</Label>
                <Input
                  id="generalDiscount"
                  type="number"
                  min="0"
                  max="100"
                  className="w-20"
                  value={quotation.generalDiscount}
                  onChange={(e) => setQuotation(prev => ({ 
                    ...prev, 
                    generalDiscount: parseFloat(e.target.value) || 0 
                  }))}
                />
              </div>
              <div className="flex justify-between">
                <span>Discount Amount:</span>
                <span>-${((quotation.subtotal * quotation.generalDiscount) / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax ({quotation.tax}%):</span>
                <span>${(((quotation.subtotal - (quotation.subtotal * quotation.generalDiscount) / 100) * quotation.tax) / 100).toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total:</span>
                <span>${quotation.total.toFixed(2)}</span>
              </div>
            </div>
            
            <div className="pt-4">
              <Badge variant="outline">
                {quotation.items.length} items
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Products Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Products & Services</CardTitle>
            <Button onClick={addItem}>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {quotation.items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No items added yet. Click "Add Item" to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {quotation.items.map((item) => (
                <div key={item.id} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Item #{item.id.split('-')[1]}</h4>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <ProductSelector
                    item={item}
                    onUpdate={(updates) => updateItem(item.id, updates)}
                  />

                  <PhotoUpload
                    photos={item.photos}
                    onPhotosChange={(photos) => updateItem(item.id, { photos })}
                  />

                  <div className="flex justify-between items-center pt-4 border-t">
                    <span className="font-medium">Item Total:</span>
                    <span className="text-lg font-semibold">${item.total.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes Section */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Add any additional notes, terms, or conditions..."
            value={quotation.notes}
            onChange={(e) => setQuotation(prev => ({ ...prev, notes: e.target.value }))}
            className="min-h-24"
          />
        </CardContent>
      </Card>
    </div>
  );
}