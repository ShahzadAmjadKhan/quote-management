import React, { useState, useEffect } from 'react';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface ProductOption {
  id: string;
  name: string;
  priceModifier: number;
  isActive?: boolean;
}

interface ProductCategory {
  id: string;
  name: string;
  basePrice: number;
  options: ProductOption[];
  isActive: boolean;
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

interface ProductSelectorProps {
  item: QuotationItem;
  onUpdate: (updates: Partial<QuotationItem>) => void;
}

export function ProductSelector({ item, onUpdate }: ProductSelectorProps) {
  const [categories, setCategories] = useState<Record<string, ProductCategory>>({});
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadError(null);
        const res = await fetch('http://localhost:4000/api/categories');
        if (!res.ok) throw new Error('Failed to load product categories');
        const list: ProductCategory[] = await res.json();
        const map: Record<string, ProductCategory> = {};
        for (const c of list) map[c.id] = c;
        setCategories(map);
      } catch (e: any) {
        setLoadError(e?.message || 'Error loading products');
      }
    };
    load();
  }, []);

  // Calculate price based on selections
  useEffect(() => {
    let newPrice = 0;
    
    const selectedPattern = categories['patterns']?.options.find(p => p.id === item.pattern);
    const selectedColor = categories['colors']?.options.find(c => c.id === item.color);
    const selectedSize = categories['sizes']?.options.find(s => s.id === item.size);
    const selectedMaterial = categories['materials']?.options.find(m => m.id === item.material);

    if (selectedPattern) {
      newPrice = selectedPattern.priceModifier;
      
      if (selectedColor) newPrice += selectedColor.priceModifier;
      if (selectedSize) newPrice += selectedSize.priceModifier;
      if (selectedMaterial) newPrice += selectedMaterial.priceModifier;
    }

    if (newPrice !== item.unitPrice) {
      onUpdate({ unitPrice: newPrice });
    }
  }, [item.pattern, item.color, item.size, item.material, item.unitPrice, onUpdate, categories]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Pattern Selection */}
      <div>
        <Label htmlFor="pattern">Pattern</Label>
        <Select value={item.pattern} onValueChange={(value) => onUpdate({ pattern: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select pattern" />
          </SelectTrigger>
          <SelectContent>
            {categories['patterns']?.options.map((pattern) => (
              <SelectItem key={pattern.id} value={pattern.id}>
                {pattern.name} (+${pattern.priceModifier.toFixed(2)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Color Selection */}
      <div>
        <Label htmlFor="color">Color</Label>
        <Select value={item.color} onValueChange={(value) => onUpdate({ color: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select color" />
          </SelectTrigger>
          <SelectContent>
            {categories['colors']?.options.map((color) => (
              <SelectItem key={color.id} value={color.id}>
                {color.name} 
                {color.priceModifier !== 0 && (
                  <span className="text-muted-foreground">
                    ({color.priceModifier > 0 ? '+' : ''}${color.priceModifier.toFixed(2)})
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Size Selection */}
      <div>
        <Label htmlFor="size">Size</Label>
        <Select value={item.size} onValueChange={(value) => onUpdate({ size: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select size" />
          </SelectTrigger>
          <SelectContent>
            {categories['sizes']?.options.map((size) => (
              <SelectItem key={size.id} value={size.id}>
                {size.name}
                {size.priceModifier !== 0 && (
                  <span className="text-muted-foreground">
                    ({size.priceModifier > 0 ? '+' : ''}${size.priceModifier.toFixed(2)})
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Material Selection */}
      <div>
        <Label htmlFor="material">Material</Label>
        <Select value={item.material} onValueChange={(value) => onUpdate({ material: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select material" />
          </SelectTrigger>
          <SelectContent>
            {categories['materials']?.options.map((material) => (
              <SelectItem key={material.id} value={material.id}>
                {material.name}
                {material.priceModifier !== 0 && (
                  <span className="text-muted-foreground">
                    ({material.priceModifier > 0 ? '+' : ''}${material.priceModifier.toFixed(2)})
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Quantity */}
      <div>
        <Label htmlFor="quantity">Quantity</Label>
        <Input
          id="quantity"
          type="number"
          min="1"
          value={item.quantity}
          onChange={(e) => onUpdate({ quantity: parseInt(e.target.value) || 1 })}
        />
      </div>

      {/* Unit Price (display only, calculated automatically) */}
      <div>
        <Label htmlFor="unitPrice">Unit Price</Label>
        <div className="flex items-center gap-2">
          <Input
            id="unitPrice"
            type="number"
            step="0.01"
            value={item.unitPrice}
            onChange={(e) => onUpdate({ unitPrice: parseFloat(e.target.value) || 0 })}
            className="flex-1"
          />
          <span className="text-sm text-muted-foreground">each</span>
        </div>
      </div>

      {/* Item Discount */}
      <div className="md:col-span-2 lg:col-span-1">
        <Label htmlFor="discount">Discount (%)</Label>
        <Input
          id="discount"
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={item.discount}
          onChange={(e) => onUpdate({ discount: parseFloat(e.target.value) || 0 })}
        />
      </div>

      {/* Price Breakdown */}
      <div className="md:col-span-2 lg:col-span-2">
        <Label>Price Breakdown</Label>
        <div className="text-sm text-muted-foreground space-y-1">
          {item.pattern && (
            <div>Base price: ${categories['patterns']?.options.find(p => p.id === item.pattern)?.priceModifier.toFixed(2)}</div>
          )}
          {item.color && categories['colors']?.options.find(c => c.id === item.color)?.priceModifier !== 0 && (
            <div>Color adjustment: ${categories['colors']?.options.find(c => c.id === item.color)?.priceModifier.toFixed(2)}</div>
          )}
          {item.size && categories['sizes']?.options.find(s => s.id === item.size)?.priceModifier !== 0 && (
            <div>Size adjustment: ${categories['sizes']?.options.find(s => s.id === item.size)?.priceModifier.toFixed(2)}</div>
          )}
          {item.material && categories['materials']?.options.find(m => m.id === item.material)?.priceModifier !== 0 && (
            <div>Material adjustment: ${categories['materials']?.options.find(m => m.id === item.material)?.priceModifier.toFixed(2)}</div>
          )}
          {item.discount > 0 && (
            <div>Discount ({item.discount}%): -${((item.unitPrice * item.discount) / 100).toFixed(2)}</div>
          )}
        </div>
      </div>
    </div>
  );
}