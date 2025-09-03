import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save,
  Package,
  Palette,
  Ruler,
  Layers
} from 'lucide-react';

interface ProductOption {
  id: string;
  name: string;
  priceModifier: number;
  isActive: boolean;
}

interface ProductCategory {
  id: string;
  name: string;
  basePrice: number;
  options: ProductOption[];
  isActive: boolean;
}

export function ProductManager() {
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [patterns, setPatterns] = useState<ProductCategory[]>([
    {
      id: 'patterns',
      name: 'Patterns',
      basePrice: 0,
      isActive: true,
      options: []
    }
  ]);

  const [colors, setColors] = useState<ProductCategory[]>([
    {
      id: 'colors',
      name: 'Colors',
      basePrice: 0,
      isActive: true,
      options: []
    }
  ]);

  const [sizes, setSizes] = useState<ProductCategory[]>([
    {
      id: 'sizes',
      name: 'Sizes',
      basePrice: 0,
      isActive: true,
      options: []
    }
  ]);

  const [materials, setMaterials] = useState<ProductCategory[]>([
    {
      id: 'materials',
      name: 'Materials',
      basePrice: 0,
      isActive: true,
      options: []
    }
  ]);

  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);

  // Fetch categories from backend on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadError(null);
        const res = await fetch('http://localhost:4000/api/categories');
        if (!res.ok) throw new Error('Failed to load categories');
        const categories: ProductCategory[] = await res.json();
        const byId = Object.fromEntries(categories.map(c => [c.id, c]));
        if (byId['patterns']) setPatterns([byId['patterns']]);
        if (byId['colors']) setColors([byId['colors']]);
        if (byId['sizes']) setSizes([byId['sizes']]);
        if (byId['materials']) setMaterials([byId['materials']]);
      } catch (e: any) {
        setLoadError(e?.message || 'Error loading data');
      }
    };
    fetchCategories();
  }, []);

  const saveAllChanges = async () => {
    try {
      setSaveError(null);
      setIsSaving(true);
      const categories: ProductCategory[] = [patterns[0], colors[0], sizes[0], materials[0]];
      await Promise.all(
        categories.map(async (cat) => {
          const res = await fetch(`http://localhost:4000/api/categories/${encodeURIComponent(cat.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cat)
          });
          if (!res.ok) throw new Error(`Failed to save ${cat.name}`);
        })
      );
    } catch (e: any) {
      setSaveError(e?.message || 'Error saving data');
    } finally {
      setIsSaving(false);
    }
  };

  const getCategoryData = (categoryId: string) => {
    switch (categoryId) {
      case 'patterns': return { data: patterns, setter: setPatterns };
      case 'colors': return { data: colors, setter: setColors };
      case 'sizes': return { data: sizes, setter: setSizes };
      case 'materials': return { data: materials, setter: setMaterials };
      default: return { data: [], setter: () => {} };
    }
  };

  const handleSaveOption = (option: ProductOption) => {
    const { data, setter } = getCategoryData(selectedCategory);
    
    setter(prev => prev.map(category => ({
      ...category,
      options: selectedOption?.id 
        ? category.options.map(opt => opt.id === option.id ? option : opt)
        : [...category.options, { ...option, id: `${selectedCategory}-${Date.now()}` }]
    })));
    
    setSelectedOption(null);
    setIsEditing(false);
  };

  const handleDeleteOption = (categoryId: string, optionId: string) => {
    if (confirm('Are you sure you want to delete this option?')) {
      const { data, setter } = getCategoryData(categoryId);
      
      setter(prev => prev.map(category => ({
        ...category,
        options: category.options.filter(opt => opt.id !== optionId)
      })));
    }
  };

  const toggleOptionStatus = (categoryId: string, optionId: string) => {
    const { data, setter } = getCategoryData(categoryId);
    
    setter(prev => prev.map(category => ({
      ...category,
      options: category.options.map(opt => 
        opt.id === optionId ? { ...opt, isActive: !opt.isActive } : opt
      )
    })));
  };

  const OptionEditor = ({ option, onSave, onCancel }: {
    option: ProductOption | null;
    onSave: (option: ProductOption) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState<ProductOption>(
      option || {
        id: '',
        name: '',
        priceModifier: 0,
        isActive: true
      }
    );

    return (
      <div className="space-y-4">
        <div>
          <Label htmlFor="optionName">Option Name</Label>
          <Input
            id="optionName"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter option name"
          />
        </div>

        <div>
          <Label htmlFor="priceModifier">Price Modifier ($)</Label>
          <Input
            id="priceModifier"
            type="number"
            step="0.01"
            value={formData.priceModifier}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              priceModifier: parseFloat(e.target.value) || 0 
            }))}
            placeholder="0.00"
          />
          <p className="text-sm text-muted-foreground mt-1">
            Positive values add to base price, negative values subtract
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={() => onSave(formData)} disabled={!formData.name}>
            Save Option
          </Button>
        </div>
      </div>
    );
  };

  const CategoryTab = ({ categoryId, categoryData, icon }: {
    categoryId: string;
    categoryData: ProductCategory[];
    icon: React.ReactNode;
  }) => {
    const category = categoryData[0];
    
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              {icon}
              {category.name}
            </CardTitle>
            <Dialog open={isEditing && selectedCategory === categoryId} onOpenChange={setIsEditing}>
              <DialogTrigger asChild>
                <Button 
                  size="sm"
                  onClick={() => {
                    setSelectedCategory(categoryId);
                    setSelectedOption(null);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Option
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {selectedOption ? 'Edit Option' : `Add New ${category.name} Option`}
                  </DialogTitle>
                </DialogHeader>
                <OptionEditor
                  option={selectedOption}
                  onSave={handleSaveOption}
                  onCancel={() => {
                    setIsEditing(false);
                    setSelectedOption(null);
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-3">
            {category.options.map((option) => (
              <div key={option.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div>
                    <h4 className="font-medium">{option.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {option.priceModifier > 0 ? '+' : ''}${option.priceModifier.toFixed(2)}
                    </p>
                  </div>
                  <Badge variant={option.isActive ? 'default' : 'secondary'}>
                    {option.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleOptionStatus(categoryId, option.id)}
                  >
                    {option.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedCategory(categoryId);
                      setSelectedOption(option);
                      setIsEditing(true);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteOption(categoryId, option.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Product Catalog Management</h2>
        <Button onClick={saveAllChanges} disabled={isSaving}>
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save All Changes'}
        </Button>
      </div>
      {loadError && (
        <div className="text-sm text-red-600">{loadError}</div>
      )}
      {saveError && (
        <div className="text-sm text-red-600">{saveError}</div>
      )}

      <Tabs defaultValue="patterns" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="patterns" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Patterns
          </TabsTrigger>
          <TabsTrigger value="colors" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Colors
          </TabsTrigger>
          <TabsTrigger value="sizes" className="flex items-center gap-2">
            <Ruler className="h-4 w-4" />
            Sizes
          </TabsTrigger>
          <TabsTrigger value="materials" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Materials
          </TabsTrigger>
        </TabsList>

        <TabsContent value="patterns" className="mt-6">
          <CategoryTab 
            categoryId="patterns" 
            categoryData={patterns}
            icon={<Package className="h-5 w-5" />}
          />
        </TabsContent>

        <TabsContent value="colors" className="mt-6">
          <CategoryTab 
            categoryId="colors" 
            categoryData={colors}
            icon={<Palette className="h-5 w-5" />}
          />
        </TabsContent>

        <TabsContent value="sizes" className="mt-6">
          <CategoryTab 
            categoryId="sizes" 
            categoryData={sizes}
            icon={<Ruler className="h-5 w-5" />}
          />
        </TabsContent>

        <TabsContent value="materials" className="mt-6">
          <CategoryTab 
            categoryId="materials" 
            categoryData={materials}
            icon={<Layers className="h-5 w-5" />}
          />
        </TabsContent>
      </Tabs>

      {/* Pricing Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Pricing Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{patterns[0]?.options?.length ?? 0}</div>
              <div className="text-sm text-muted-foreground">Pattern Options</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{colors[0]?.options?.length ?? 0}</div>
              <div className="text-sm text-muted-foreground">Color Options</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{sizes[0]?.options?.length ?? 0}</div>
              <div className="text-sm text-muted-foreground">Size Options</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{materials[0]?.options?.length ?? 0}</div>
              <div className="text-sm text-muted-foreground">Material Options</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}