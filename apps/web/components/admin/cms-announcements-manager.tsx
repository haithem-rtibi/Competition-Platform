'use client';

import React, { useState, useTransition } from 'react';
import {
  upsertAnnouncementAction,
  deleteAnnouncementAction,
} from '../../lib/actions/admin';
import { FormattedDate } from '../common/client-date';
import {
  Button,
  Input,
  Textarea,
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
import {
  Bell,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: 'normal' | 'urgent';
  published: boolean;
  publish_date: string;
}

interface CmsAnnouncementsManagerProps {
  initialAnnouncements: AnnouncementItem[];
}

export function CmsAnnouncementsManager({
  initialAnnouncements,
}: CmsAnnouncementsManagerProps) {
  const [announcements, setAnnouncements] =
    useState<AnnouncementItem[]>(initialAnnouncements);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleOpenNew = () => {
    setIsNew(true);
    setEditingAnn({
      id: '',
      title: '',
      content: '',
      priority: 'normal',
      published: true,
      publish_date: new Date().toISOString(),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn || !editingAnn.title.trim() || !editingAnn.content.trim()) {
      return;
    }

    startTransition(async () => {
      const res = await upsertAnnouncementAction({
        id: isNew ? undefined : editingAnn.id,
        title: editingAnn.title,
        content: editingAnn.content,
        priority: editingAnn.priority,
        published: editingAnn.published,
      });

      if (res.success) {
        if (isNew) {
          setAnnouncements((prev) => [
            { ...editingAnn, id: crypto.randomUUID() },
            ...prev,
          ]);
        } else {
          setAnnouncements((prev) =>
            prev.map((a) => (a.id === editingAnn.id ? editingAnn : a))
          );
        }
        setEditingAnn(null);
        setNotification({
          type: 'success',
          message: 'Announcement saved successfully.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to save announcement.',
        });
      }
    });
  };

  const handleDelete = (annId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete announcement "${title}"?`))
      return;

    startTransition(async () => {
      const res = await deleteAnnouncementAction(annId);
      if (res.success) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== annId));
        setNotification({ type: 'success', message: 'Announcement deleted.' });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to delete announcement.',
        });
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
        <span className="text-xs font-semibold text-muted-foreground">
          {announcements.length} Announcements Published
        </span>
        <Button size="sm" onClick={handleOpenNew} className="gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>Broadcast Announcement</span>
        </Button>
      </div>

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground italic border bg-card/60">
            No announcements created yet. Click &quot;Broadcast Announcement&quot; to notify participants.
          </Card>
        ) : (
          announcements.map((ann) => (
            <Card
              key={ann.id}
              className={`p-4 border bg-card/60 backdrop-blur space-y-2 hover:border-primary/30 transition-colors ${
                ann.priority === 'urgent'
                  ? 'border-destructive/40 bg-destructive/5'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm text-foreground">
                      {ann.title}
                    </h3>
                    {ann.priority === 'urgent' && (
                      <Badge
                        variant="destructive"
                        className="text-[10px] px-1.5 py-0 gap-1 font-bold"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                        <span>URGENT</span>
                      </Badge>
                    )}
                    <Badge
                      variant={ann.published ? 'default' : 'secondary'}
                      className="text-[10px] px-1.5 py-0"
                    >
                      {ann.published ? 'Published' : 'Draft'}
                    </Badge>
                    <span className="text-[10px] font-mono text-muted-foreground" suppressHydrationWarning>
                      <FormattedDate date={ann.publish_date} format="date" />
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {ann.content}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsNew(false);
                      setEditingAnn(ann);
                    }}
                    className="h-8 px-2 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(ann.id, ann.title)}
                    className="h-8 px-2 text-xs hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Edit/Create Dialog */}
      {editingAnn && (
        <Dialog open={true} onOpenChange={() => setEditingAnn(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {isNew ? 'New Announcement' : 'Edit Announcement'}
              </DialogTitle>
              <DialogDescription>
                Publish important updates and alerts directly to participants and team leaders.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Title *</label>
                <Input
                  value={editingAnn.title}
                  onChange={(e) =>
                    setEditingAnn({ ...editingAnn, title: e.target.value })
                  }
                  placeholder="e.g. Mentor Hours Schedule Released"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Message Content *</label>
                <Textarea
                  value={editingAnn.content}
                  onChange={(e) =>
                    setEditingAnn({ ...editingAnn, content: e.target.value })
                  }
                  placeholder="Announcement details..."
                  rows={4}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Priority</label>
                  <select
                    value={editingAnn.priority}
                    onChange={(e) =>
                      setEditingAnn({
                        ...editingAnn,
                        priority: e.target.value as 'normal' | 'urgent',
                      })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs"
                  >
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end pb-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingAnn.published}
                      onChange={(e) =>
                        setEditingAnn({
                          ...editingAnn,
                          published: e.target.checked,
                        })
                      }
                      className="rounded border-input text-primary"
                    />
                    <span>Publish to feed</span>
                  </label>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingAnn(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? 'Publishing...' : 'Save Announcement'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
