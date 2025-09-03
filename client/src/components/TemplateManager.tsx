import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { 
  FileText, 
  Plus, 
  Edit, 
  Trash2, 
  Copy,
  Download,
  Upload,
  Star,
  StarOff
} from 'lucide-react';

interface TemplateManagerProps {
  userRole: 'sales' | 'admin';
}

interface Template {
  id: string;
  name: string;
  description: string;
  companyLogo: string;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  terms: string;
  footerText: string;
  isDefault: boolean;
  createdBy: string;
  createdAt: string;
  usageCount: number;
}

export function TemplateManager({ userRole }: TemplateManagerProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadError(null);
        const res = await fetch('http://localhost:4000/api/templates');
        if (!res.ok) throw new Error('Failed to load templates');
        const data: Template[] = await res.json();
        setTemplates(data);
      } catch (e: any) {
        setLoadError(e?.message || 'Error loading templates');
      }
    };
    load();
  }, []);

  const createTemplate = async (payload: Template) => {
    const res = await fetch('http://localhost:4000/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to create template');
    return res.json();
  };

  const updateTemplate = async (id: string, payload: Partial<Template>) => {
    const res = await fetch(`http://localhost:4000/api/templates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to update template');
    return res.json();
  };

  const deleteTemplate = async (id: string) => {
    const res = await fetch(`http://localhost:4000/api/templates/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error('Failed to delete template');
  };

  const duplicateTemplate = async (id: string) => {
    const res = await fetch(`http://localhost:4000/api/templates/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to duplicate template');
    return res.json();
  };

  const setDefaultTemplate = async (id: string) => {
    const res = await fetch(`http://localhost:4000/api/templates/${encodeURIComponent(id)}/default`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to set default');
    return res.json();
  };

  const handleSetDefault = async (templateId: string) => {
    const updated = await setDefaultTemplate(templateId);
    setTemplates(prev => prev.map(t => ({ ...t, isDefault: t.id === updated.id })));
  };

  const handleDuplicate = async (template: Template) => {
    const created = await duplicateTemplate(template.id);
    setTemplates(prev => [...prev, created]);
  };

  const handleDelete = async (templateId: string) => {
    if (confirm('Are you sure you want to delete this template?')) {
      await deleteTemplate(templateId);
      setTemplates(prev => prev.filter(t => t.id !== templateId));
    }
  };

  const handleSave = async (template: Template) => {
    setIsSaving(true);
    try {
      if (selectedTemplate?.id) {
        const updated = await updateTemplate(template.id, template);
        setTemplates(prev => prev.map(t => t.id === template.id ? updated : t));
      } else {
        const payload = {
          ...template,
          createdAt: new Date().toISOString().split('T')[0],
          usageCount: 0,
          createdBy: userRole === 'admin' ? 'Admin' : 'Sales Team'
        } as Template;
        const created = await createTemplate(payload);
        setTemplates(prev => [...prev, created]);
      }
    } finally {
      setIsSaving(false);
      setSelectedTemplate(null);
      setIsEditing(false);
    }
  };

  const TemplateEditor = ({ template, onSave, onCancel }: {
    template: Template | null;
    onSave: (template: Template) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState<Template>(
      template || {
        id: '',
        name: '',
        description: '',
        companyLogo: '',
        companyName: '',
        companyAddress: '',
        companyPhone: '',
        companyEmail: '',
        terms: '',
        footerText: '',
        isDefault: false,
        createdBy: '',
        createdAt: '',
        usageCount: 0
      }
    );

    return (
      <div className="space-y-6 max-h-96 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="templateName">Template Name</Label>
            <Input
              id="templateName"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter template name"
            />
          </div>
          <div>
            <Label htmlFor="templateDescription">Description</Label>
            <Input
              id="templateDescription"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Template description"
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Company Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                placeholder="Your Company Name"
              />
            </div>
            <div>
              <Label htmlFor="companyLogo">Logo URL</Label>
              <Input
                id="companyLogo"
                value={formData.companyLogo}
                onChange={(e) => setFormData(prev => ({ ...prev, companyLogo: e.target.value }))}
                placeholder="https://example.com/logo.png"
              />
            </div>
            <div>
              <Label htmlFor="companyPhone">Phone</Label>
              <Input
                id="companyPhone"
                value={formData.companyPhone}
                onChange={(e) => setFormData(prev => ({ ...prev, companyPhone: e.target.value }))}
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div>
              <Label htmlFor="companyEmail">Email</Label>
              <Input
                id="companyEmail"
                value={formData.companyEmail}
                onChange={(e) => setFormData(prev => ({ ...prev, companyEmail: e.target.value }))}
                placeholder="contact@company.com"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="companyAddress">Address</Label>
            <Textarea
              id="companyAddress"
              value={formData.companyAddress}
              onChange={(e) => setFormData(prev => ({ ...prev, companyAddress: e.target.value }))}
              placeholder="Company address"
              className="min-h-16"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="terms">Terms and Conditions</Label>
          <Textarea
            id="terms"
            value={formData.terms}
            onChange={(e) => setFormData(prev => ({ ...prev, terms: e.target.value }))}
            placeholder="Payment terms, validity, conditions..."
            className="min-h-24"
          />
        </div>

        <div>
          <Label htmlFor="footerText">Footer Text</Label>
          <Input
            id="footerText"
            value={formData.footerText}
            onChange={(e) => setFormData(prev => ({ ...prev, footerText: e.target.value }))}
            placeholder="Thank you message or tagline"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={() => onSave(formData)}>
            Save Template
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Template Manager</h2>
        {loadError && (
          <span className="text-sm text-red-600">{loadError}</span>
        )}
        {userRole === 'admin' && (
          <Dialog open={isEditing} onOpenChange={setIsEditing}>
            <DialogTrigger asChild>
              <Button onClick={() => setSelectedTemplate(null)} disabled={isSaving}>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {selectedTemplate ? 'Edit Template' : 'Create New Template'}
                </DialogTitle>
              </DialogHeader>
              <TemplateEditor
                template={selectedTemplate}
                onSave={handleSave}
                onCancel={() => {
                  setIsEditing(false);
                  setSelectedTemplate(null);
                }}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((template) => (
          <Card key={template.id} className="relative">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="flex items-center gap-2">
                    {template.name}
                    {template.isDefault && (
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    )}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {template.description}
                  </p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Template Preview */}
              <div className="border rounded-md p-3 bg-muted/20">
                <div className="flex items-center gap-2 mb-2">
                  {template.companyLogo && (
                    <img 
                      src={template.companyLogo} 
                      alt="Logo" 
                      className="h-6 w-12 object-contain"
                    />
                  )}
                  <span className="font-medium text-sm">{template.companyName}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  <div>{template.companyPhone}</div>
                  <div>{template.companyEmail}</div>
                </div>
              </div>

              {/* Template Stats */}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Usage: {template.usageCount}</span>
                <span className="text-muted-foreground">By: {template.createdBy}</span>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="flex-1">
                  <Copy className="h-3 w-3 mr-1" />
                  Use
                </Button>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => handleDuplicate(template)}
                >
                  <Copy className="h-3 w-3" />
                </Button>

                {userRole === 'admin' && (
                  <>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        setSelectedTemplate(template);
                        setIsEditing(true);
                      }}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>

                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleSetDefault(template.id)}
                      disabled={template.isDefault}
                    >
                      {template.isDefault ? (
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      ) : (
                        <StarOff className="h-3 w-3" />
                      )}
                    </Button>

                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleDelete(template.id)}
                      disabled={template.isDefault}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {templates.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-medium mb-2">No templates found</h3>
            <p className="text-muted-foreground mb-4">
              Create your first template to get started with consistent quotations.
            </p>
            {userRole === 'admin' && (
              <Button onClick={() => setIsEditing(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}