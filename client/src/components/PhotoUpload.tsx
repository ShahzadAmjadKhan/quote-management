import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Label } from './ui/label';
import { Upload, X, Image as ImageIcon, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';

interface PhotoUploadProps {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
}

export function PhotoUpload({ photos, onPhotosChange }: PhotoUploadProps) {
  const [dragOver, setDragOver] = useState(false);


  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    handleFiles(files);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    
    const files = Array.from(event.dataTransfer.files);
    handleFiles(files);
  };

  const handleFiles = async (files: File[]) => {
    const remaining = Math.max(0, 5 - photos.length);
    const toUpload = files.slice(0, remaining);
    const uploaded: string[] = [];
    for (const f of toUpload) {
      const form = new FormData();
      form.append('file', f);
      const res = await fetch('http://localhost:4000/api/uploads', {
        method: 'POST',
        body: form
      });
      if (res.ok) {
        const { url } = await res.json();
        // The server serves under /uploads; expose absolute URL for img tag
        const absolute = url.startsWith('http') ? url : `http://localhost:4000${url}`;
        uploaded.push(absolute);
      }
    }
    if (uploaded.length > 0) {
      onPhotosChange([...photos, ...uploaded]);
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    onPhotosChange(newPhotos);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
  };

  return (
    <div className="space-y-4">
      <Label>Product Photos</Label>
      
      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          id="photo-upload"
        />
        
        <div className="space-y-2">
          <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
          <div>
            <Label htmlFor="photo-upload" className="cursor-pointer text-primary hover:underline">
              Click to upload
            </Label>
            <span className="text-muted-foreground"> or drag and drop</span>
          </div>
          <p className="text-sm text-muted-foreground">
            PNG, JPG, GIF up to 10MB (Max {5 - photos.length} more files)
          </p>
        </div>
      </div>

      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {photos.map((photo, index) => (
            <Card key={index} className="relative group">
              <CardContent className="p-2">
                <div className="aspect-square bg-muted rounded-md overflow-hidden">
                  <img
                    src={photo}
                    alt={`Product photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Action buttons */}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="secondary" className="h-6 w-6 p-0">
                        <Eye className="h-3 w-3" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Product Photo {index + 1}</DialogTitle>
                      </DialogHeader>
                      <div className="aspect-video bg-muted rounded-md overflow-hidden">
                        <img
                          src={photo}
                          alt={`Product photo ${index + 1}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-6 w-6 p-0"
                    onClick={() => removePhoto(index)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Photo count indicator */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{photos.length} of 5 photos uploaded</span>
        {photos.length === 5 && (
          <span className="text-amber-600">Maximum photos reached</span>
        )}
      </div>
    </div>
  );
}