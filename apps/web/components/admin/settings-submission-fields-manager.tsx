'use client';

import React, { useState, useTransition } from 'react';
import {
  upsertSubmissionFieldAction,
  deleteSubmissionFieldAction,
} from '../../lib/actions/admin';
import {
  Button,
  Input,
  Card,
  Badge,
  Alert,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@competition/ui';
import { ListPlus, Plus, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { AdminHelp } from './admin-help';

export interface FieldItem {
  id: string;
  name: string;
  label: string;
  field_type: 'url' | 'text' | 'textarea' | 'file';
  required: boolean;
  display_order: number;
}

interface SettingsSubmissionFieldsManagerProps {
  initialFields: FieldItem[];
}

export function SettingsSubmissionFieldsManager({
  initialFields,
}: SettingsSubmissionFieldsManagerProps) {
  const [fields, setFields] = useState<FieldItem[]>(initialFields);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newField, setNewField] = useState<Omit<FieldItem, 'id'>>({
    name: '',
    label: '',
    field_type: 'url',
    required: false,
    display_order: fields.length + 1,
  });

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newField.name.trim() || !newField.label.trim()) return;

    startTransition(async () => {
      const res = await upsertSubmissionFieldAction(newField);
      if (res.success) {
        setFields((prev) => [
          ...prev,
          { ...newField, id: crypto.randomUUID() },
        ]);
        setIsDialogOpen(false);
        setNewField({
          name: '',
          label: '',
          field_type: 'url',
          required: false,
          display_order: fields.length + 2,
        });
        setNotification({ type: 'success', message: 'Custom deliverable field added.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to add field.' });
      }
    });
  };

  const handleDelete = (fieldId: string, label: string) => {
    if (!confirm(`Are you sure you want to delete deliverable field "${label}"?`)) return;

    startTransition(async () => {
      const res = await deleteSubmissionFieldAction(fieldId);
      if (res.success) {
        setFields((prev) => prev.filter((f) => f.id !== fieldId));
        setNotification({ type: 'success', message: 'Field deleted.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to delete field.' });
      }
    });
  };

  return (
    <div className="space-y-4">
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            {fields.length} Custom Deliverable Fields Configured
          </span>
          <AdminHelp id="custom_fields" />
        </div>
        <Button
          size="sm"
          onClick={() => setIsDialogOpen(true)}
          className="gap-1.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Custom Field</span>
        </Button>
      </div>

      <div className="space-y-2">
        {fields.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground italic border bg-card/60">
            No custom fields configured. Leaders will submit GitHub URL & Markdown documentation only.
          </Card>
        ) : (
          fields.map((f) => (
            <Card
              key={f.id}
              className="p-3.5 border bg-card/60 backdrop-blur flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded shrink-0">
                  #{f.display_order}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-foreground truncate">
                      {f.label}
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px] uppercase">
                      {f.field_type}
                    </Badge>
                    {f.required && (
                      <Badge variant="destructive" className="text-[9px] px-1 py-0">
                        Required
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground truncate">
                    key: custom_{f.name}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(f.id, f.label)}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </Card>
          ))
        )}
      </div>

      {/* New Field Dialog */}
      {isDialogOpen && (
        <Dialog open={true} onOpenChange={() => setIsDialogOpen(false)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Custom Submission Field</DialogTitle>
              <DialogDescription>
                Define an additional deliverable required from teams upon project submission.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Field Label (Visible to Leader) *</label>
                <Input
                  value={newField.label}
                  onChange={(e) => {
                    const lbl = e.target.value;
                    const autoKey = lbl.toLowerCase().replace(/[^a-z0-9]/g, '_');
                    setNewField({ ...newField, label: lbl, name: autoKey });
                  }}
                  placeholder="e.g. Demonstration Video URL"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Internal Field Key *</label>
                <Input
                  value={newField.name}
                  onChange={(e) =>
                    setNewField({
                      ...newField,
                      name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                    })
                  }
                  placeholder="e.g. demo_video_url"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Input Type</label>
                  <select
                    value={newField.field_type}
                    onChange={(e) =>
                      setNewField({
                        ...newField,
                        field_type: e.target.value as FieldItem['field_type'],
                      })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs"
                  >
                    <option value="url">URL Link</option>
                    <option value="text">Short Text</option>
                    <option value="textarea">Long Textarea</option>
                    <option value="file">File Path</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Display Order</label>
                  <Input
                    type="number"
                    value={newField.display_order}
                    onChange={(e) =>
                      setNewField({
                        ...newField,
                        display_order: parseInt(e.target.value || '1', 10),
                      })
                    }
                    min={1}
                  />
                </div>
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newField.required}
                    onChange={(e) =>
                      setNewField({ ...newField, required: e.target.checked })
                    }
                    className="rounded border-input text-primary"
                  />
                  <span>Mandatory Deliverable (Required)</span>
                </label>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? 'Saving...' : 'Add Field'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
